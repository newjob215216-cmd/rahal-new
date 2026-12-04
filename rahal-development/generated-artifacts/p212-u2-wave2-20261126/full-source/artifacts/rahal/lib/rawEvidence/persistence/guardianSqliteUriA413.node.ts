/** Backend-only URI encoding. A URI is a selector, NEVER storage authority.
 * The native Guardian must authorize/pin the object before SQLite opens it. */
import {isAbsolute,normalize} from 'node:path';
import {pathToFileURL} from 'node:url';

export const GUARDIAN_VFS413='rahal-guardian-a405' as const;
export type GuardianSqliteMode413='ro'|'rw'|'rwc';
export function guardianSqliteUri413(path:string,mode:GuardianSqliteMode413):string{
  if(typeof path!=='string'||!path||path.length>4095||!isAbsolute(path)||
    normalize(path)!==path||path==='/'||path.endsWith('/')||path.startsWith('//')||
    path.includes('\0')||path.includes('\\')||Buffer.byteLength(path,'utf8')>4095||
    Buffer.from(path,'utf8').toString('utf8')!==path||
    (mode!=='ro'&&mode!=='rw'&&mode!=='rwc'))
    throw new Error('A413_CANONICAL_GUARDIAN_PATH_REQUIRED');
  // URL conversion percent-encodes literal ?, #, %, & and Unicode path bytes.
  // No caller-provided URL, query, cache/nolock/immutable option or VFS name.
  const uri=pathToFileURL(path);
  uri.searchParams.set('vfs',GUARDIAN_VFS413);
  uri.searchParams.set('mode',mode);
  if(uri.host||uri.hash||uri.searchParams.getAll('vfs').length!==1||
    uri.searchParams.getAll('mode').length!==1)
    throw new Error('A413_GUARDIAN_URI_INVARIANT');
  return uri.href;
}
