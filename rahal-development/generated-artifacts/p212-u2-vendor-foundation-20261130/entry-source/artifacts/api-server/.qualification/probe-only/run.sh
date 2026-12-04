#!/bin/bash
set +x
set -euo pipefail
# Nothing here issues authority. The operator must first obtain separate approval
# and confirm runner availability/private routing. Never invoke during packaging.
if [[ "$#" != 1 || "$1" != "--execute-separately-authorized-probe" ]]; then
  printf 'PROBE_NOT_AUTHORIZED\n'
  exit 2
fi
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
for tool in /usr/bin/timeout /usr/bin/sha256sum; do
  if [[ ! -x "$tool" ]]; then
    printf 'PROBE_RUNNER_PREREQUISITE_MISSING\n'
    exit 2
  fi
done
if ! /usr/bin/sha256sum --check --strict SHA256SUMS >/dev/null 2>&1; then
  printf 'PROBE_PACKAGE_REFUSED\n'
  exit 2
fi
# Only private, invocation-specific inputs cross this boundary. No PG*, HOME,
# DATABASE_URL, NODE_OPTIONS, native-driver override or credential file fallback.
if result="$(
  # Clear inherited exports inside this subshell without placing any credential
  # values in argv (including env(1) assignments). Preserve only private inputs.
  while IFS= read -r name; do
    case "$name" in
      RAHAL_PROBE_EXECUTION_APPROVAL_REF|RAHAL_QUALIFICATION_DATABASE_URL|RAHAL_QUALIFICATION_RDS_CA_PEM) ;;
      *)
        if ! unset -v "$name" 2>/dev/null; then
          printf 'PROBE_RUNNER_PREREQUISITE_MISSING\n'
          exit 2
        fi ;;
    esac
  done < <(compgen -e)
  /usr/bin/timeout --signal=TERM --kill-after=2s 10s \
    ./node --no-addons ./launch.mjs "$1" 2>/dev/null
)"; then
  status=0
else
  status=$?
fi
if [[ "$status" == 124 || "$status" == 137 ]]; then
  printf 'PROBE_PROCESS_TIMEOUT\n'
  exit 1
fi
case "$result" in
  PROBE_CONNECTED)
    if [[ "$status" == 0 ]]; then printf '%s\n' "$result"; exit 0; fi ;;
  PROBE_NOT_AUTHORIZED|PROBE_BINDING_REFUSED|PROBE_RUNNER_PREREQUISITE_MISSING)
    if [[ "$status" == 2 ]]; then printf '%s\n' "$result"; exit 2; fi ;;
  PROBE_CONFIG_INVALID|PROBE_CLIENT_SETUP_FAILED|PROBE_CONNECT_FAILED|PROBE_CONNECT_TIMEOUT|PROBE_CLEANUP_FAILED|PROBE_CLEANUP_TIMEOUT|PROBE_PROCESS_TIMEOUT|PROBE_FAILED)
    if [[ "$status" == 1 ]]; then printf '%s\n' "$result"; exit 1; fi ;;
esac
printf 'PROBE_FAILED\n'
exit 1
