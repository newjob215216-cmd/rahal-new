// Catalog-only collector. JSONB deliberately avoids name[]/OID driver guessing.
// No protected row data, role passwords, authority rows or pg_stat_activity SQL.
export const queries:Record<string,string>={
 relations:`select c.oid,c.relname,n.nspname schema,c.relkind::text kind,c.relpersistence::text persistence,
  pg_get_userbyid(c.relowner) owner,c.relrowsecurity,c.relforcerowsecurity,c.relacl::text acl,
  c.reltoastrelid from pg_class c join target_schemas n on n.oid=c.relnamespace`,
 columns:`select table_name,column_name,data_type,udt_name,is_nullable,column_default
  from information_schema.columns where table_schema='public'`,
 columnDetails:`select c.oid relation_oid,n.nspname schema,c.relname,a.attnum,a.attname,
  format_type(a.atttypid,a.atttypmod) type,a.atttypmod,a.attnotnull,a.attidentity::text identity,
  a.attgenerated::text generated,a.attacl::text acl,pg_get_expr(d.adbin,d.adrelid) default_value
  from pg_attribute a join pg_class c on c.oid=a.attrelid join target_schemas n on n.oid=c.relnamespace
  left join pg_attrdef d on d.adrelid=c.oid and d.adnum=a.attnum
  where a.attnum>0 and not a.attisdropped and c.relkind in('r','p')`,
 constraints:`select c.conname,c.conrelid::regclass::text relation,c.contype::text,
  pg_get_constraintdef(c.oid,true) definition from pg_constraint c where c.connamespace='public'::regnamespace`,
 constraintDetails:`select c.oid,c.conname,c.conrelid::regclass::text relation,c.contype::text,
  c.conrelid relation_oid,c.confrelid referenced_oid,c.conindid index_oid,c.confdeltype::text delete_action,
  c.confupdtype::text update_action,c.confmatchtype::text match,c.condeferrable,c.condeferred,c.convalidated,
  c.connoinherit,pg_get_constraintdef(c.oid,true) definition,
  array(select a.attname::text from unnest(c.conkey) with ordinality k(num,ord)
   join pg_attribute a on a.attrelid=c.conrelid and a.attnum=k.num order by k.ord) keys,
  array(select a.attname::text from unnest(c.confkey) with ordinality k(num,ord)
   join pg_attribute a on a.attrelid=c.confrelid and a.attnum=k.num order by k.ord) referenced_keys
  from pg_constraint c join target_schemas n on n.oid=c.connamespace`,
 indexes:`select tablename,indexname,indexdef from pg_indexes where schemaname='public'`,
 indexDetails:`select i.indexrelid oid,n.nspname schema,c.relname table_name,ix.relname name,
  i.indisunique,i.indisprimary,i.indisexclusion,i.indisvalid,i.indisready,i.indislive,i.indimmediate,
  i.indnullsnotdistinct,i.indnkeyatts,i.indnatts,i.indrelid relation_oid,am.amname method,
  i.indkey::text keys,i.indclass::text opclasses,i.indcollation::text collations,
  i.indoption::text options,pg_get_expr(i.indpred,i.indrelid) predicate,
  pg_get_expr(i.indexprs,i.indrelid) expressions,pg_get_indexdef(i.indexrelid) definition
  from pg_index i join pg_class c on c.oid=i.indrelid join pg_class ix on ix.oid=i.indexrelid
  join target_schemas n on n.oid=c.relnamespace join pg_am am on am.oid=ix.relam`,
 triggers:`select t.tgrelid::regclass::text relation,t.tgisinternal,pg_get_triggerdef(t.oid,true) definition
  from pg_trigger t join pg_class c on c.oid=t.tgrelid where c.relnamespace='public'::regnamespace`,
 triggerDetails:`select t.oid,n.nspname schema,c.relname table_name,t.tgname,t.tgenabled::text enabled,
  t.tgisinternal,t.tgconstraint,t.tgfoid,t.tgdeferrable,t.tginitdeferred,t.tgtype,
  fn.nspname function_schema,p.proname function_name,pg_get_userbyid(p.proowner) function_owner,
  pg_get_triggerdef(t.oid,true) definition from pg_trigger t join pg_class c on c.oid=t.tgrelid
  join target_schemas n on n.oid=c.relnamespace join pg_proc p on p.oid=t.tgfoid
  join pg_namespace fn on fn.oid=p.pronamespace`,
 functions:`select p.oid::regprocedure::text identity,pg_get_functiondef(p.oid) definition from pg_proc p
  where p.pronamespace='public'::regnamespace and p.prokind='f'`,
 privateFunctions:`select p.proname name,pg_get_userbyid(p.proowner) owner,p.prosecdef "securityDefiner",
  p.proconfig settings,pg_get_functiondef(p.oid) definition from pg_proc p where pronamespace='health_private'::regnamespace`,
 functionDetails:`select p.oid,n.nspname schema,p.oid::regprocedure::text identity,p.proname,
  pg_get_userbyid(p.proowner) owner,p.prosecdef,p.proleakproof,p.proisstrict,p.provolatile::text volatility,
  p.proparallel::text parallel,p.proconfig,p.proacl::text acl,l.lanname language,
  p.prosrc body,p.probin binary,pg_get_functiondef(p.oid) definition,
  e.extname extension from pg_proc p join target_schemas n on n.oid=p.pronamespace
  join pg_language l on l.oid=p.prolang left join pg_depend d on d.classid='pg_proc'::regclass
   and d.objid=p.oid and d.deptype='e'
  left join pg_extension e on e.oid=d.refobjid where p.prokind='f'`,
 roles:`select rolname,rolsuper,rolinherit,rolcreaterole,rolcreatedb,rolcanlogin,
  rolreplication,rolbypassrls,rolconnlimit from pg_roles`,
 memberships:`select parent.rolname parent,member.rolname member,m.admin_option,m.inherit_option,m.set_option
  from pg_auth_members m join pg_roles parent on parent.oid=m.roleid join pg_roles member on member.oid=m.member`,
 tablePrivileges:`select r.rolname role,n.nspname schema,c.relname name,p.privilege,
  has_table_privilege(r.oid,c.oid,p.privilege) allowed from pg_roles r cross join pg_class c
  join target_schemas n on n.oid=c.relnamespace
  cross join unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) p(privilege)
  where c.relkind in('r','p') and r.rolname in('lab_admin','qual_app','health_boundary_owner','health_parent_lock_owner')`,
 columnPrivileges:`select r.rolname role,n.nspname schema,c.relname name,a.attname column_name,p.privilege,
  has_column_privilege(r.oid,c.oid,a.attnum,p.privilege) allowed from pg_roles r cross join pg_class c
  join target_schemas n on n.oid=c.relnamespace join pg_attribute a on a.attrelid=c.oid
  cross join unnest(array['SELECT','INSERT','UPDATE','REFERENCES']) p(privilege)
  where c.relkind in('r','p') and a.attnum>0 and not a.attisdropped
  and r.rolname in('lab_admin','qual_app','health_boundary_owner','health_parent_lock_owner')`,
 functionPrivileges:`select r.rolname role,n.nspname schema,p.proname,p.oid,
  has_function_privilege(r.oid,p.oid,'EXECUTE') allowed from pg_roles r cross join pg_proc p
  join target_schemas n on n.oid=p.pronamespace
  where p.prokind='f' and r.rolname in('lab_admin','qual_app','health_boundary_owner','health_parent_lock_owner')`,
 grantOptions:`select r.rolname role,'table' kind,n.nspname||'.'||c.relname identity,
  pg_get_userbyid(c.relowner) owner,p.privilege,
  has_table_privilege(r.oid,c.oid,p.privilege||' WITH GRANT OPTION') allowed from pg_roles r cross join pg_class c
  join target_schemas n on n.oid=c.relnamespace cross join unnest(array['SELECT','INSERT','UPDATE','DELETE',
   'TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) p(privilege)
  where c.relkind in('r','p') and r.rolname in('lab_admin','qual_app','health_boundary_owner','health_parent_lock_owner')
  union all select r.rolname,'function',p.oid::regprocedure::text,pg_get_userbyid(p.proowner),'EXECUTE',
   has_function_privilege(r.oid,p.oid,'EXECUTE WITH GRANT OPTION') from pg_roles r cross join pg_proc p
   join target_schemas n on n.oid=p.pronamespace where p.prokind='f'
   and r.rolname in('lab_admin','qual_app','health_boundary_owner','health_parent_lock_owner')
  union all select r.rolname,'column',n.nspname||'.'||c.relname||'.'||a.attname,
   pg_get_userbyid(c.relowner),p.privilege,has_column_privilege(r.oid,c.oid,a.attnum,p.privilege||' WITH GRANT OPTION')
   from pg_roles r cross join pg_class c join target_schemas n on n.oid=c.relnamespace
   join pg_attribute a on a.attrelid=c.oid cross join unnest(array['SELECT','INSERT','UPDATE','REFERENCES']) p(privilege)
   where c.relkind in('r','p') and a.attnum>0 and not a.attisdropped
   and r.rolname in('lab_admin','qual_app','health_boundary_owner','health_parent_lock_owner')`,
 aclEntries:`select 'relation' kind,n.nspname||'.'||c.relname identity,pg_get_userbyid(c.relowner) owner,
  case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end grantee,
  pg_get_userbyid(a.grantor) grantor,a.privilege_type,a.is_grantable
  from pg_class c join target_schemas n on n.oid=c.relnamespace
  cross join lateral aclexplode(coalesce(c.relacl,acldefault(case when c.relkind='S' then 'S'::"char"
   else 'r'::"char" end,c.relowner))) a where c.relkind in('r','p','S')
  union all select 'function',p.oid::regprocedure::text,pg_get_userbyid(p.proowner),
   case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,
   pg_get_userbyid(a.grantor),a.privilege_type,a.is_grantable from pg_proc p
   join target_schemas n on n.oid=p.pronamespace
   cross join lateral aclexplode(coalesce(p.proacl,acldefault('f'::"char",p.proowner))) a where p.prokind='f'
  union all select 'column',n.nspname||'.'||c.relname||'.'||x.attname,pg_get_userbyid(c.relowner),
   case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,
   pg_get_userbyid(a.grantor),a.privilege_type,a.is_grantable from pg_attribute x
   join pg_class c on c.oid=x.attrelid join target_schemas n on n.oid=c.relnamespace
   cross join lateral aclexplode(x.attacl) a where x.attnum>0 and not x.attisdropped`,
 schemas:`select n.oid,n.nspname,pg_get_userbyid(n.nspowner) owner,n.nspacl::text acl from target_schemas n`,
 schemaPrivileges:`select r.rolname role,n.nspname,p.privilege,
  has_schema_privilege(r.oid,n.oid,p.privilege) allowed from pg_roles r cross join target_schemas n
  cross join unnest(array['USAGE','CREATE']) p(privilege)
  where r.rolname in('lab_admin','qual_app','health_boundary_owner','health_parent_lock_owner')`,
 database:`select d.oid,d.datname,pg_get_userbyid(d.datdba) owner,d.datacl::text acl,r.rolname role,
  has_database_privilege(r.oid,d.oid,'CONNECT') connect,has_database_privilege(r.oid,d.oid,'TEMP') temp,
  has_database_privilege(r.oid,d.oid,'CREATE') "create" from pg_database d cross join pg_roles r
  where d.datname=current_database() and r.rolname in('lab_admin','qual_app','health_boundary_owner','health_parent_lock_owner')`,
 sequences:`select n.nspname schema,c.relname,pg_get_userbyid(c.relowner) owner,
  s.seqtypid::regtype::text type,s.seqstart::text,s.seqincrement::text,s.seqmin::text,s.seqmax::text,
  s.seqcache::text,s.seqcycle from pg_sequence s join pg_class c on c.oid=s.seqrelid
  join target_schemas n on n.oid=c.relnamespace`,
 sequencePrivileges:`select r.rolname role,n.nspname schema,c.relname,p.privilege,
  has_sequence_privilege(r.oid,c.oid,p.privilege) allowed from pg_roles r cross join pg_class c
  join target_schemas n on n.oid=c.relnamespace cross join unnest(array['SELECT','USAGE','UPDATE']) p(privilege)
  where c.relkind='S' and r.rolname in('lab_admin','qual_app','health_boundary_owner','health_parent_lock_owner')`,
 defaults:`select pg_get_userbyid(defaclrole) role,defaclnamespace,defaclobjtype::text type,defaclacl::text acl
  from pg_default_acl`,
 policies:`select n.nspname schema,c.relname,p.polname,pg_get_expr(p.polqual,p.polrelid) using_expression,
  pg_get_expr(p.polwithcheck,p.polrelid) check_expression from pg_policy p join pg_class c on c.oid=p.polrelid
  join target_schemas n on n.oid=c.relnamespace`,
 views:`select n.nspname schema,c.relname,pg_get_viewdef(c.oid,true) definition from pg_class c
  join target_schemas n on n.oid=c.relnamespace where c.relkind in('v','m')`,
 extensions:`select e.oid,e.extname,e.extversion,n.nspname schema,pg_get_userbyid(e.extowner) owner
  from pg_extension e join pg_namespace n on n.oid=e.extnamespace`,
 types:`select t.oid,n.nspname schema,t.typname,t.typtype::text kind,t.typrelid,t.typelem,
  t.typbasetype,pg_get_userbyid(t.typowner) owner,e.extname extension
  from pg_type t join target_schemas n on n.oid=t.typnamespace left join pg_depend d
   on d.classid='pg_type'::regclass and d.objid=t.oid and d.deptype='e'
  left join pg_extension e on e.oid=d.refobjid`,
 extensionObjects:`select e.extname,d.classid::regclass::text class,d.objid,i.type,i.schema,i.identity
  from pg_depend d join pg_extension e on e.oid=d.refobjid and d.refclassid='pg_extension'::regclass
  cross join lateral pg_identify_object(d.classid,d.objid,d.objsubid) i where d.deptype='e'`,
 ledger:`select id,hash,created_at::text from drizzle.__drizzle_migrations`,
 settings:`select name,setting,unit,source from pg_settings where name in('transaction_isolation',
  'default_transaction_isolation','transaction_read_only','default_transaction_read_only','search_path',
  'lock_timeout','statement_timeout','idle_in_transaction_session_timeout','deadlock_timeout','TimeZone','DateStyle',
  'session_replication_role')`,
 dependencyEdges:`select d.classid::regclass::text class,d.objid,d.objsubid,
  a.type object_type,a.schema object_schema,a.identity object_identity,
  d.refclassid::regclass::text referenced_class,d.refobjid,
  b.type referenced_type,b.schema referenced_schema,b.identity referenced_identity,d.deptype::text
  from pg_depend d cross join lateral pg_identify_object(d.classid,d.objid,d.objsubid) a
  cross join lateral pg_identify_object(d.refclassid,d.refobjid,d.refobjsubid) b
  where a.schema in(select nspname from target_schemas)`,
};
export async function collect(client:any,tempNamespace:number){
 const facts:Record<string,any[]>={};
 for(const [name,query] of Object.entries(queries)){
  const sql=`with target_schemas as(select * from pg_namespace where nspname in
   ('public','health_private','lease_crypto','drizzle') or oid=$1::oid)
   select coalesce(jsonb_agg(to_jsonb(t) order by to_jsonb(t)::text),'[]'::jsonb) facts from(${query}) t`;
  const result=await client.query(sql,[tempNamespace]);
  if(result.fields[0].dataTypeID!==3802||!Array.isArray(result.rows[0]?.facts))
   throw Error("Catalog JSONB decoding failed: "+name);
  facts[name]=result.rows[0].facts;
  console.log("R1_CATALOG",JSON.stringify({group:name,resultOid:3802,rows:facts[name]}));
 }
 return facts;
}
