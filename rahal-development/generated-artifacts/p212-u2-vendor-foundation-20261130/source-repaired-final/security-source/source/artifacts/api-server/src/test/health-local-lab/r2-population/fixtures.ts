import type {Client} from "pg";
// Independent expectations are literal, not derived with the observer.
export const expected = {
  r00:"READY_FOR_PROBE",r01:"READY_FOR_PROBE",r02:"OWNER_STATE_MISSING",
  r03:"CONFIGURATION_MISSING",r04:"EPOCH_CONFLICT",r05:"EPOCH_MISSING",
  r06:"DELETED",r07:"ACCESS_DENIED",r08:"READY_FOR_PROBE",
  r09:"READY_FOR_PROBE",r10:"READY_FOR_PROBE",r11:"ACCESS_UNRESOLVED",r12:"READY_FOR_PROBE",
};
export async function seed(client:Client) {
  if(Number((await client.query("select count(*) n from motorcycles")).rows[0].n) !== 0)
    throw Error("R2 requires an empty newly migrated private database");
  await client.query("BEGIN");
  try {
    await client.query(`insert into motorcycle_configurations
      (id,manufacturer,model,model_year,engine_size,variant,market,language,normalized_key)
      values('r2-cfg','Synthetic','R2',2020,'100','STANDARD','TEST','en','r2-only')`);
    for(let i=1;i<=12;i++) {
      const owner=`r2-u${String(i).padStart(2,"0")}`;
      await client.query("insert into rahal_users(id,email) values($1,$2)",[owner,`${owner}@invalid.example`]);
      if(i !== 2) await client.query("insert into sync_owner_state(owner_id) values($1)",[owner]);
    }
    await client.query("insert into rahal_users(id,email) values('r2-other','r2-other@invalid.example')");
    for(let i=0;i<=12;i++) {
      const id=`r${String(i).padStart(2,"0")}`;
      const owner=`r2-u${String(i===0 ? 7 : i).padStart(2,"0")}`;
      await client.query(`insert into motorcycles(id,owner_id,configuration_id,manufacturer,model,
        model_year,current_mileage,garage_access_type,rahal_motorcycle_id,created_at,deleted_at)
        values($1,$2,$3,'Synthetic','R2',2020,1000,$4,$5,'2020-01-01Z',$6)`,
        [id,owner,i===3 ? null : "r2-cfg",i===11 ? null : i===7 ? "SUBSCRIPTION_ONLY" : "OWNED",
          `RAHAL-MC-${String(i).padStart(32,"0")}`,i===6 ? new Date("2026-10-01Z") : null]);
      if(i !== 5) await client.query(`insert into motorcycle_ownerships
        (id,motorcycle_id,owner_id,status,started_at) values($1,$2,$3,'CURRENT','2020-01-01Z')`,
        [`e-${id}`,id,i===4 ? "r2-other" : owner]);
    }
    // Native ledger A → B → A; do not mutate an already historical row.
    await client.query(`update motorcycle_ownerships set status='HISTORICAL',ended_at='2021-01-01Z'
      where id='e-r10'`);
    await client.query("update motorcycles set owner_id='r2-other' where id='r10'");
    await client.query(`insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status,started_at)
      values('e-r10-b','r10','r2-other','CURRENT','2021-01-01Z')`);
    await client.query(`update motorcycle_ownerships set status='HISTORICAL',ended_at='2022-01-01Z'
      where id='e-r10-b'`);
    await client.query("update motorcycles set owner_id='r2-u10' where id='r10'");
    await client.query(`insert into motorcycle_ownerships(id,motorcycle_id,owner_id,status,started_at)
      values('e-r10-a2','r10','r2-u10','CURRENT','2022-01-01Z')`);
    await client.query("COMMIT");
  } catch(error) {await client.query("ROLLBACK");throw error;}
}
