const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const modal=fs.readFileSync(path.join(__dirname,'..','aht-layered-pdf-setup-v1.js'),'utf8');
const layerSource=fs.readFileSync(path.join(__dirname,'..','aht-pdf-layers-v1.js'),'utf8');
const cctv=fs.readFileSync(path.join(__dirname,'..','AHT_cctv_workflow_pilot_v3.html'),'utf8');
const styles=fs.readFileSync(path.join(__dirname,'..','aht-layered-pdf-setup-v1.css'),'utf8');
const window={};
vm.runInNewContext(layerSource,{window});
vm.runInNewContext(modal,{window});
const ui=window.AHTLayerExportSetup;
const layers=window.AHTPdfLayers.DEFAULT_LAYERS;
function row(rows,id){return rows.find(x=>x.id===id);}
test('setup defaults include all nine layers and open with optional borders hidden',()=>{
 const rows=ui.defaults(layers);
 assert.equal(rows.length,9);
 assert.equal(rows.filter(x=>x.include).length,9);
 assert.equal(row(rows,'coverage_borders').visible,false);
 assert.equal(row(rows,'lidar_outlines').visible,false);
 assert.equal(row(rows,'omni').visible,true);
});
test('client simplified includes only the five core presentation layers',()=>{
 const rows=ui.preset('simple',ui.defaults(layers),layers);
 assert.deepEqual([...rows.filter(r=>r.include).map(r=>r.id)].sort(),
   ['poles','cameras','coverage','lidar','omni'].sort());
 assert.equal(row(rows,'lidar_outlines').include,false);
});
test('without OmniTrax and without LiDAR presets retain togglable layers',()=>{
 const omni=ui.preset('no_omni',ui.defaults(layers),layers);
 assert.equal(row(omni,'omni').include,true);
 assert.equal(row(omni,'omni').visible,false);
 const lidar=ui.preset('no_lidar',ui.defaults(layers),layers);
 assert.equal(row(lidar,'lidar').include,true);
 assert.equal(row(lidar,'lidar').visible,false);
 assert.equal(row(lidar,'lidar_outlines').visible,false);
});
test('camera review and everything-on presets select expected layers',()=>{
 const cameras=ui.preset('camera_review',ui.defaults(layers),layers);
 assert.equal(row(cameras,'omni').include,false);
 assert.equal(row(cameras,'poles').include,true);
 const all=ui.preset('all',cameras,layers);
 assert.equal(all.filter(x=>x.include&&x.visible).length,9);
});
test('selected PDF layers are the only groups sent to the layer engine',()=>{
 const rows=ui.defaults(layers).map(r=>
   r.id==='omni'?{...r,include:false}:
   r.id==='coverage_borders'?{...r,visible:true,name:'Viewing Borders'}:r
 );
 const result=ui.exportOptions(rows,layers);
 assert.equal(result.definitions.length,8);
 assert.equal(result.definitions.some(x=>x.id==='omni'),false);
 assert.equal(result.definitions.find(x=>x.id==='coverage_borders').name,'Viewing Borders');
 assert.equal(result.visibility.coverage_borders,true);
 assert.equal(result.visibility.lidar_outlines,false);
});
test('malformed saved settings cannot create unknown layer IDs or reorder layers',()=>{
 const x=ui.normalize([{id:'new_unsupported',include:true,name:'X'},
   {id:'omni',include:false,name:'Custom OmniTrax'},
   {id:'cameras',include:true,visible:false}],layers);
 assert.equal(x.length,9);
 assert.equal(x.some(r=>r.id==='new_unsupported'),false);
 assert.equal(x[0].id,layers[0].id);
 assert.equal(row(x,'omni').include,false);
 assert.equal(row(x,'omni').name,'Custom OmniTrax');
 assert.equal(row(x,'cameras').visible,false);
});
test('empty and duplicate layers cannot be exported',()=>{
 assert.throws(()=>ui.exportOptions(ui.defaults(layers).map(r=>({...r,include:false})),layers),/at least one/);
 const dup=ui.defaults(layers).map(r=>({...r,name:'Same Name'}));
 assert.throws(()=>ui.exportOptions(dup,layers),/different names/);
});
test('modal is private and existing standard export remains unchanged',()=>{
 assert.match(cctv,/btn\.onclick=\(\)=>openPrivateLayeredExportSetup\(\)/);
 assert.match(cctv,/onExport:settings=>exportMarkedPdf\(true,settings\)/);
 assert.match(cctv,/id="pdfLayerBtn"[^>]*hidden disabled/);
 assert.match(cctv,/\$\('pdfBtn'\)\.onclick=\(\)=>exportMarkedPdf\(false\)/);
 assert.match(cctv,/if\(layered&&!layeredPdfAuthorized\)/);
 assert.match(cctv,/aht-layered-pdf-setup-v1\.js/);
 assert.match(cctv,/aht-layered-pdf-setup-v1\.css/);
 assert.match(styles,/\.aht-layer-export-dialog/);
});
test('layered PDF and editor visibility are independent',()=>{
 assert.match(cctv,/definitions:layerSettings\.definitions/);
 assert.match(cctv,/visibility:layerSettings\.visibility/);
 assert.match(cctv,/pdfLayers\.refs\.has\(id\)/);
 assert.match(cctv,/pdfLayers&&group&&!pdfLayers\.refs\.has\(group\)/);
 assert.match(cctv,/layered\?paint:cameraAreaPaint\(paint\)/);
 assert.match(cctv,/layered\?st:cameraAreaPaint\(st\)/);
 assert.match(cctv,/layered\|\|\$\('notesChk'\)\.checked/);
 assert.match(cctv,/doc\.save\(\{ useObjectStreams: false \}\)/);
});
test('layer setup code and CCTV inline scripts compile',()=>{
 assert.doesNotThrow(()=>new Function('window',modal));
 const scripts=[...cctv.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(x=>x[1]).filter(Boolean);
 assert.ok(scripts.length);
 scripts.forEach(source=>assert.doesNotThrow(()=>new Function(source)));
});
