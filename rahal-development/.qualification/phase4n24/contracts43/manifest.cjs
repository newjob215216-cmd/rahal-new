'use strict';
const {scope,c}=require('./common.cjs');
const ride=require('./ride-manifest.cjs');
const motorcycle=require('./motorcycle-manifest.cjs');
function validate(input,candidate){
 scope(input,candidate);
 c.assert(['ride','motorcycle'].includes(input.command.entityType),'ENTITY_TYPE');
 return input.command.entityType==='ride'?ride.validate(input,candidate):motorcycle.validate(input,candidate);
}
module.exports={validate};
