#define _GNU_SOURCE
#include <node_api.h>
#include <errno.h>
#include <fcntl.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <sys/file.h>
#include <sys/stat.h>
#include <time.h>
#include <unistd.h>

typedef struct { int root, lock; char path[4096]; } lease;
static const char lock_name[] = "v2-store.lock";
static napi_value fail(napi_env env, const char *code) {
  napi_throw_error(env, code, code);
  return NULL;
}
static int same(struct stat a, struct stat b) { return a.st_dev == b.st_dev && a.st_ino == b.st_ino; }
static int valid(lease *l) {
  struct stat d, p, f, entry;
  return l->root >= 0 && l->lock >= 0 && !fstat(l->root, &d) && !lstat(l->path, &p)
    && S_ISDIR(d.st_mode) && same(d, p) && d.st_uid == geteuid() && (d.st_mode & 0777) == 0700
    && !fstat(l->lock, &f) && !fstatat(l->root, lock_name, &entry, AT_SYMLINK_NOFOLLOW)
    && S_ISREG(f.st_mode) && same(f, entry) && f.st_uid == geteuid() && f.st_nlink == 1
    && !f.st_size && (f.st_mode & 0777) == 0600;
}
static void destroy(napi_env env, void *data, void *hint) {
  (void)env; (void)hint;
  // A dropped live handle must not release ownership while SQLite may still
  // be active. The kernel closes leaked descriptors on process death.
  free(data);
}
static int64_t millis(void) {
  struct timespec t;
  if (clock_gettime(CLOCK_MONOTONIC, &t)) return -1;
  return (int64_t)t.tv_sec * 1000 + t.tv_nsec / 1000000;
}
static napi_value acquire(napi_env env, napi_callback_info info) {
  napi_value args[7], result;
  size_t argc = 7, length;
  uint64_t ids[4];
  bool lossless, exclusive;
  int32_t wait;
  if (napi_get_cb_info(env, info, &argc, args, NULL, NULL) != napi_ok || argc != 7
      || napi_get_value_bool(env, args[5], &exclusive) != napi_ok
      || napi_get_value_int32(env, args[6], &wait) != napi_ok || wait < 0)
    return fail(env, "LEASE_ARGUMENT");
  for (int i = 0; i < 4; i++)
    if (napi_get_value_bigint_uint64(env, args[i+1], &ids[i], &lossless) != napi_ok || !lossless)
      return fail(env, "LEASE_ARGUMENT");
  lease *l = calloc(1, sizeof(*l));
  if (!l) return fail(env, "LEASE_ALLOC");
  l->root = l->lock = -1;
  const char *error = "LEASE_IDENTITY";
  struct stat d, f;
  if (napi_get_value_string_utf8(env, args[0], NULL, 0, &length) != napi_ok || length >= sizeof(l->path)
      || napi_get_value_string_utf8(env, args[0], l->path, sizeof(l->path), &length) != napi_ok
      || strlen(l->path) != length || l->path[0] != '/') goto denied;
  l->root = open(l->path, O_RDONLY | O_DIRECTORY | O_NOFOLLOW | O_CLOEXEC);
  if (l->root < 0 || fstat(l->root, &d) || d.st_dev != ids[0] || d.st_ino != ids[1]) goto denied;
  l->lock = openat(l->root, lock_name, O_RDONLY | O_NOFOLLOW | O_CLOEXEC | O_NONBLOCK);
  if (l->lock < 0 || fstat(l->lock, &f) || f.st_dev != ids[2] || f.st_ino != ids[3] || !valid(l)) goto denied;
  int64_t start = millis();
  if (start < 0) goto denied;
  for (;;) {
    if (!flock(l->lock, (exclusive ? LOCK_EX : LOCK_SH) | LOCK_NB)) break;
    if (errno != EWOULDBLOCK && errno != EINTR) { error = "LEASE_LOCK_FAILURE"; goto denied; }
    if (!valid(l)) goto denied;
    int64_t now = millis();
    if (now < 0 || now - start >= wait) { error = "LEASE_TIMEOUT"; goto denied; }
    int64_t remaining = wait - (now - start);
    struct timespec pause = {0, (remaining < 5 ? remaining : 5) * 1000000};
    nanosleep(&pause, NULL);
    now = millis();
    if (now < 0 || now - start >= wait) { error = "LEASE_TIMEOUT"; goto denied; }
  }
  int64_t acquired = millis();
  if (acquired < 0 || (wait > 0 && acquired - start >= wait)) { error = "LEASE_TIMEOUT"; goto denied; }
  if (!valid(l)) goto denied;
  if (napi_create_external(env, l, destroy, NULL, &result) == napi_ok) return result;
  error = "LEASE_HANDLE_FAILURE";
denied:
  if (l->lock >= 0) close(l->lock);
  if (l->root >= 0) close(l->root);
  free(l);
  return fail(env, error);
}
static lease *handle(napi_env env, napi_callback_info info) {
  napi_value arg;
  size_t argc = 1;
  void *l = NULL;
  if (napi_get_cb_info(env, info, &argc, &arg, NULL, NULL) != napi_ok || argc != 1
      || napi_get_value_external(env, arg, &l) != napi_ok) return NULL;
  return l;
}
static napi_value verify(napi_env env, napi_callback_info info) {
  lease *l = handle(env, info);
  if (!l || !valid(l)) return fail(env, "LEASE_IDENTITY");
  napi_value result;
  napi_get_undefined(env, &result);
  return result;
}
static napi_value release(napi_env env, napi_callback_info info) {
  lease *l = handle(env, info);
  if (!l || !valid(l)) return fail(env, "LEASE_IDENTITY");
  // Close the directory first. Any uncertain cleanup retains the lock fd.
  int root = l->root;
  l->root = -1;
  if (close(root)) return fail(env, "LEASE_CLOSE_FAILURE");
  int lock = l->lock;
  l->lock = -1;
  if (close(lock)) return fail(env, "LEASE_CLOSE_FAILURE");
  napi_value result;
  napi_get_undefined(env, &result);
  return result;
}
#ifdef RAHAL_A24
/* The guardian receives the same open-file-description flock, not a new lock.
 * Closing the owner's descriptor cannot release the guardian's retained copy. */
static napi_value duplicate(napi_env env,napi_callback_info info){
  lease *l=handle(env,info);if(!l||!valid(l))return fail(env,"LEASE_IDENTITY");
  int fd=fcntl(l->lock,F_DUPFD_CLOEXEC,20);if(fd<0)return fail(env,"LEASE_DUPLICATE");
  napi_value result;
  if(napi_create_int32(env,fd,&result)!=napi_ok){close(fd);return fail(env,"LEASE_DUPLICATE");}
  return result;
}
#endif
NAPI_MODULE_INIT() {
  napi_property_descriptor fns[] = {
    {"acquire", NULL, acquire, NULL, NULL, NULL, napi_default, NULL},
    {"verify", NULL, verify, NULL, NULL, NULL, napi_default, NULL},
    {"release", NULL, release, NULL, NULL, NULL, napi_default, NULL},
#ifdef RAHAL_A24
    {"duplicate",NULL,duplicate,NULL,NULL,NULL,napi_default,NULL},
#endif
  };
  return napi_define_properties(env, exports, sizeof(fns)/sizeof(fns[0]), fns) == napi_ok ? exports : NULL;
}
