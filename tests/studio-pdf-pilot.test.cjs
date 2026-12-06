require('../tools/aht-studio-core-pilot.js');require('../tools/aht-studio-pdf-pilot.js');const assert=require('node:assert/strict'),P=globalThis.StudioPDF;
const a=P.plan({lighting:{include:true,visible:false},devices:{include:false,visible:true}});
assert.deepEqual(a.included,['lighting']);assert.deepEqual(a.visibility,{studio_lighting:false});assert.equal(a.definitions.length,1);assert.throws(()=>P.plan({}));console.log('Studio export settings tests passed');
