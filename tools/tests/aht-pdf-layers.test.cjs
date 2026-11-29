const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'..','aht-pdf-layers-v1.js'),'utf8');
const cctv=fs.readFileSync(path.join(__dirname,'..','AHT_cctv_workflow_pilot_v3.html'),'utf8');
const window={};vm.runInNewContext(source,{window});
class D {
 constructor(obj={}){this.m=new Map(Object.entries(obj));this.counter=0;}
 set(k,v){this.m.set(k,v);}
 get(k){return this.m.get(k);}
 has(k){return this.m.has(k);}
 lookupMaybe(k){return this.get(k);}
 uniqueKey(prefix){let value;do{value=prefix+'_'+(++this.counter);}while(this.has(value));return value;}
}
class A {
 constructor(items=[]){this.v=items.slice();}
 push(x){this.v.push(x);}
 size(){return this.v.length;}
}
function fixture(existing=false){
 let n=0;const context={
   obj:v=>Array.isArray(v)?new A(v):new D(v),
   register:dict=>({ref:++n,dict})
 };
 const catalog=new D();
 if(existing){const oldGroup=context.register(context.obj({Type:'OCG',Name:'Original layer'}));
   const oldOrder=new A([oldGroup]),oldGroups=new A([oldGroup]);
   catalog.set('OCProperties',new D({OCGs:oldGroups,D:new D({Order:oldOrder})}));
 }
 const doc={context,catalog}, PDFLib={
   PDFName:{of:x=>x},PDFString:{of:x=>x},
   PDFDict:D,PDFArray:A,PDFOperator:{of:(op,args)=>({op,args})}
 };
 const pages=Array.from({length:2},()=>({
   node:{resources:new D(),normalizedEntries(){return {Resources:this.resources};}},
   operators:[],pushOperators(...ops){this.operators.push(...ops);}
 }));
 return {doc,PDFLib,pages};
}
test('nine optional content groups registered with human-readable names',()=>{
 const {doc,PDFLib,pages}=fixture();
 const layer=window.AHTPdfLayers.create(doc,PDFLib);
 const o=doc.catalog.get('OCProperties');
 assert.equal(o.get('OCGs').size(),9);
 assert.equal(o.get('D').get('Order').size(),9);
 assert.equal(o.get('D').get('ON').size(),9);
 assert.equal(doc.catalog.get('PageMode'),'UseOC');
 assert.equal(layer.definitions.find(d=>d.id==='omni').name,'Senstar OmniTrax');
 assert.equal(layer.definitions.find(d=>d.id==='lidar').name,'LiDAR Detection');
});
test('a layer wraps drawn content in balanced BDC and EMC operators',()=>{
 const {doc,PDFLib,pages}=fixture();
 const layer=window.AHTPdfLayers.create(doc,PDFLib);
 let draws=0;
 layer.withLayer(pages[0],'omni',()=>{draws++;pages[0].operators.push({op:'stroke'});});
 assert.equal(draws,1);
 assert.deepEqual(pages[0].operators.map(o=>o.op),['BDC','stroke','EMC']);
 assert.equal(pages[0].operators[0].args[0],'OC');
 const props=pages[0].node.resources.get('Properties');
 assert.ok(props instanceof D);
 assert.equal(props.get(pages[0].operators[0].args[1]),layer.refs.get('omni'));
});
test('layer names are isolated per page and a failed drawing still closes its layer',()=>{
 const {doc,PDFLib,pages}=fixture();
 const layer=window.AHTPdfLayers.create(doc,PDFLib);
 layer.withLayer(pages[0],'cameras',()=>{});
 layer.withLayer(pages[1],'cameras',()=>{});
 assert.equal(pages[0].node.resources.get('Properties').m.size,1);
 assert.equal(pages[1].node.resources.get('Properties').m.size,1);
 assert.throws(()=>layer.withLayer(pages[0],'lidar',()=>{throw Error('draw failure');}),/draw failure/);
 assert.equal(pages[0].operators.at(-1).op,'EMC');
});
test('source PDF layer settings and groups are preserved on export',()=>{
 const {doc,PDFLib}=fixture(true);
 const layer=window.AHTPdfLayers.create(doc,PDFLib);
 assert.equal(doc.catalog.get('OCProperties').get('OCGs').size(),10);
 assert.equal(doc.catalog.get('OCProperties').get('D').get('Order').size(),10);
});
test('standard export stays available and layered PDF has explicit export control',()=>{
 assert.match(cctv,/id="pdfLayerBtn"/);
 assert.match(cctv,/pdfBtn'\)\.onclick=\(\)=>exportMarkedPdf\(false\)/);
 assert.match(cctv,/pdfLayerBtn'\)\.onclick=\(\)=>exportMarkedPdf\(true\)/);
 assert.match(cctv,/doc\.save\(\{ useObjectStreams: false \}\)/);
 assert.match(cctv,/layered\?' \(interactive layers\)'/);
});
test('shared poles and attached LiDAR are assigned independent groups',()=>{
 assert.match(cctv,/dev\.kind==='pole'\?null/);
 assert.match(cctv,/inLayer\('poles',\(\)=>drawIconPdf\(DEV\.pole3/);
 assert.match(cctv,/inLayer\('lidar',\(\)=>\{/);
 assert.match(cctv,/inLayer\('cameras',\(\)=>\{/);
 assert.match(cctv,/drawCameraCoverage\(previewPoly/);
 assert.match(cctv,/dev\.kind==='route'\?'omni'/);
});
test('all existing tool inline scripts compile after layered integration',()=>{
 const scripts=[...cctv.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(Boolean);
 assert.ok(scripts.length>0);
 scripts.forEach(s=>assert.doesNotThrow(()=>new Function(s)));
});

test('default optional-content list includes independent outlines and viewing borders',()=>{
 const {doc,PDFLib}=fixture();
 const layers=window.AHTPdfLayers.create(doc,PDFLib,{
   visibility:{coverage_borders:false,lidar_outlines:false}
 });
 assert.equal(layers.definitions.length,9);
 assert.equal(layers.definitions.find(d=>d.id==='coverage_borders').name,'Camera Viewing Angle Borders');
 assert.equal(layers.definitions.find(d=>d.id==='lidar_outlines').name,'LiDAR 360 Dotted Outlines');
 const config=doc.catalog.get('OCProperties').get('D');
 assert.equal(config.get('OFF').size(),2);
 assert.equal(config.get('ON').size(),7);
 assert.equal(layers.refs.get('lidar_outlines'),config.get('OFF').v[1]);
});
test('camera and LiDAR drawing paths use independent PDF layer scopes',()=>{
 assert.match(cctv,/inLayer\('coverage_borders'/);
 assert.match(cctv,/inLayer\('lidar_outlines'/);
 assert.match(cctv,/visibility:\{coverage_borders:cameraOutlinesOn\(\),lidar_outlines:showLidar360Outlines\(\)\}/);
 assert.match(cctv,/function exportMarkedPdf\(layered=false\)/);
});
