/** U2 expected data ONLY. No database opener, issuer, admission or U3 DDL.
 * Full frozen SQL is authoritative for generated expressions/CHECKs/FK timing;
 * PRAGMA summaries alone cannot express those properties. */
import {createHash} from 'node:crypto';
import {CATALOG_DECLARATIONS34} from './boundedComparator.node.ts';
import {catalogSqlTokens} from './sqlite.node.ts';
import {freezeData} from '../serialization.ts';
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function expectedCatalog36(){
  const c=CATALOG_DECLARATIONS34;
  const tables=c.tableOrder.map((name,ordinal)=>{
    const sql=c.tableSql[name],tokens=catalogSqlTokens(sql);
    const definition={kind:'table',name,ordinal,sql,tokens,
      columns:c.columns[name],columnDeclarations:c.declarations[name],
      constraintsAuthority:'complete CREATE TABLE tokens; includes all CHECK/generated/FK timing text',
      strict:tokens.includes('STRICT'),withoutRowid:tokens.some((t,i)=>t==='WITHOUT'&&tokens[i+1]==='ROWID')};
    return {...definition,definitionSHA256:hash(definition)};
  });
  const explicitIndexes=c.explicitIndexes.map((index,ordinal)=>{
    const sql=c.indexSql[ordinal],definition={kind:'explicit-index',ordinal,...index,sql,tokens:catalogSqlTokens(sql)};
    return {...definition,definitionSHA256:hash(definition)};
  });
  const autoindexes=c.primaryKeyAutoindexes.map((index,ordinal)=>{
    const definition={kind:'primary-key-autoindex',ordinal,...index,sql:null};
    return {...definition,definitionSHA256:hash(definition)};
  });
  const foreignKeys=c.foreignKeys.map((fk,ordinal)=>{
    const definition={ordinal,...fk,sqlAuthoritySHA256:tables.find(t=>t.name===fk.table)!.definitionSHA256};
    return {...definition,definitionSHA256:hash(definition)};
  });
  const definition={phase:'U2_PRE_ENFORCEMENT_CATALOG',tables,explicitIndexes,autoindexes,foreignKeys,
    physicalTriggers:[],logicalImageWidths:c.acceptedLogicalImageWidths,schemaLimit:c.schemaLimit,
    counts:c.counts,U3Enforced:false,observedPhysical:false};
  return freezeData({...definition,catalogSHA256:hash(definition)});
}
