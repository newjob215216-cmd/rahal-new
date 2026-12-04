const c=require('../rows/core.cjs');
function validateCatalogCreate(request,catalog,physical){
  c.exact(request,['configurationId','manufacturer','model','modelYear','variant','market','language']);
  c.assert(request.configurationId!==null,'CONFIGURATION_REQUIRED');
  c.assert(Array.isArray(catalog));c.json(catalog);
  const ids=new Set();
  for(const r of catalog){
    c.exact(r,['id','supported','manufacturer','model','modelYear','engineSize','variant','market','language']);
    c.text(r.id);c.assert(!ids.has(r.id),'CATALOG_DUPLICATE');ids.add(r.id);
    c.assert(typeof r.supported==='boolean');c.text(r.manufacturer);c.text(r.model);c.integer(r.modelYear);
    c.assert(r.engineSize===null||typeof r.engineSize==='string','CATALOG_ENGINE_SIZE');
    for(const k of ['variant','market','language'])c.assert(r[k]===null||typeof r[k]==='string','CATALOG_TEXT');
  }
  const row=catalog.find(r=>r.id===String(request.configurationId)&&r.supported);
  c.assert(row,'UNSUPPORTED_CONFIGURATION');
  for(const field of ['manufacturer','model','modelYear','variant','market','language']){
    if(request[field]===null)continue;
    c.assert.equal(String(request[field]).trim().toLowerCase(),String(row[field]??'').trim().toLowerCase(),'CATALOG_RELATIONSHIP');
  }
  c.exact(physical,['configurationId','identityType','manufacturer','model','modelYear','engineSize']);
  c.assert.deepEqual(physical,{configurationId:row.id,identityType:'CATALOG',manufacturer:row.manufacturer,model:row.model,modelYear:row.modelYear,engineSize:row.engineSize},'CATALOG_PHYSICAL');
  return {dataClass:'EXPECTED',nativeProofVerified:false};
}
module.exports={validateCatalogCreate};
