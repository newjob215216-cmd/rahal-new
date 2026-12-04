/* Deterministic source specialization of the retained WORKER, never the copier.
 * Builds a separate sealed bundle. Does not overwrite the A24/A27 products. */
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
export function rowWorkerSource28(root){
  let source=readFileSync(join(root,'inspectionProcessA24.node.ts'),'utf8');
  const replace=(before,after)=>{
    if(source.split(before).length!==2)throw new Error('A28_RETAINED_WORKER_SOURCE_DRIFT');
    source=source.replace(before,after);
  };
  replace("db.loadExtension('/proc/self/fd/6','sqlite3_catalogcapture_init');",
    "db.loadExtension('/proc/self/fd/6','sqlite3_catalog28_init');");
  const before=`    const measured=scalar(db,'SELECT a22_preflight() AS n')!.n as Uint8Array;
    const length=new DataView(measured.buffer,measured.byteOffset,measured.byteLength).getBigUint64(0);
    insist(length<=A24_U2_ENVELOPE.maximumPayload,'A24_CAPTURE_MAXIMUM');
    captured=scalar(db,'SELECT a22_capture() AS n')!.n as Uint8Array;
    insist(BigInt(captured.byteLength)===length,'A24_CAPTURE_COMPLETE');`;
  replace(before,`    captured=acquirePrivateRowWire28(db);
    insist(BigInt(captured.byteLength)<=A24_U2_ENVELOPE.maximumPayload,'A28_CAPTURE_MAXIMUM');`);
  return "import {acquirePrivateRowWire28} from './catalogAcquireA28.node.ts';\n"+source;
}
