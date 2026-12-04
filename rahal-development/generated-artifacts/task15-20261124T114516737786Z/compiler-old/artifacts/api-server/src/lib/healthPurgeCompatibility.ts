import {sql} from "drizzle-orm";
import {localHealthBoundary,type PrototypeQueries} from "./healthPrototypeBoundary";
/** Only the Health-output deletion block is delegated. Root/attachment/component
 * teardown, B1/B2 accounting and existing authorization remain with the caller. */
export async function purgeHealthOutput(
 tx:PrototypeQueries,tables:any,motorcycleId:string,ownerId:string,
 reason:"EXPLICIT"|"EXPIRED",asOf=new Date(),
) {
 const local=localHealthBoundary(tables.db);
 if(local){await local.purge(tx,{motorcycleId,ownerId,reason,asOf});return;}
 await tx.execute(sql`select set_config('rahal.allow_health_snapshot_purge', 'on', true)`);
 await tx.execute(sql`delete from health_category_results where snapshot_id in (select id from health_snapshots where motorcycle_id=${motorcycleId})`);
 await tx.execute(sql`delete from health_snapshots where motorcycle_id=${motorcycleId}`);
}
