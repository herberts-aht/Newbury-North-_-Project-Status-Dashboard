const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('../aht-pdf-annotation-cleanup-v1.js');
const cleanup = globalThis.AHTPdfAnnotationCleanup;
const root = path.join(__dirname, '..');
let PDFLib;
try { PDFLib = require('pdf-lib'); } catch (e) { if(e.code!=='MODULE_NOT_FOUND') throw e; }
const libRequired = {skip: !PDFLib && 'Install pdf-lib@1.17.1 or set NODE_PATH to run real PDF tests'};
const name = s=>PDFLib.PDFName.of(s);
const annotations = (doc,page)=>doc.context.lookup(page.node.get(name('Annots')));
const title = (doc,entry)=>doc.context.lookup(doc.context.lookup(entry).get(name('T')))?.decodeText();

test('removes SHX squares and orphaned popups; keeps valid comments, popups, and layers',libRequired,async()=>{
  const {PDFDocument,PDFString,PDFHexString,rgb}=PDFLib;
  const doc=await PDFDocument.create(), c=doc.context;
  const page=doc.addPage([500,400]),p2=doc.addPage([300,700]),p3=doc.addPage([250,250]);
  page.drawText('Architectural plan and lighting markup',{x:25,y:40,color:rgb(0,0,0)});
  page.setRotation(PDFLib.degrees(90));page.setCropBox(4,5,480,380);
  const make=(sub,t)=>c.obj({Type:name('Annot'),Subtype:name(sub),Rect:[10,10,30,30],...(t?{T:t}:{}),Contents:PDFString.of('Comment')});
  const shx=c.register(make('Square',PDFString.of('AutoCAD SHX Text')));
  const shx2=make('Square',PDFHexString.fromText('AutoCAD SHX Text'));
  const realSquare=c.register(make('Square',PDFString.of('Builder')));
  const realNote=c.register(make('Text',PDFString.of('Reviewer')));
  const namedNote=c.register(make('Text',PDFString.of('AutoCAD SHX Text')));
  const link=c.register(make('Link'));
  const nearMatch=c.register(make('Square',PDFString.of('AutoCAD SHX Text review')));
  // A valid popup must be preserved; an SHX popup, a leftover popup
  // for a removed Circle, and a popup without a parent must be removed.
  const popup=parent=>c.register(c.obj({Type:name('Annot'),Subtype:name('Popup'),Rect:[10,10,40,40],...(parent?{Parent:parent}:{})}));
  const validPopup=popup(realSquare);
  c.lookup(realSquare).set(name('Popup'),validPopup);
  const shxPopup=popup(shx);
  c.lookup(shx).set(name('Popup'),shxPopup);
  const oldCircle=c.register(make('Circle',PDFString.of('Reviewer')));
  const orphanPopup=popup(oldCircle);
  c.lookup(oldCircle).set(name('Popup'),orphanPopup);
  const noParent=popup();
  page.node.set(name('Annots'),c.register(c.obj([shx,realSquare,shx2,realNote,namedNote,link,nearMatch,validPopup,shxPopup,orphanPopup,noParent])));
  p2.node.set(name('Annots'),c.obj([c.register(make('Square',PDFString.of('AutoCAD SHX Text')))]));
  const group=c.register(c.obj({Type:name('OCG'),Name:PDFString.of('Existing layer')}));
  doc.catalog.set(name('OCProperties'),c.obj({OCGs:[group],D:{ON:[group]}}));
  const original=await doc.save({useObjectStreams:false});
  const exportDoc=await PDFDocument.load(original);
  const before=exportDoc.getPage(0).node.get(name('Contents')).toString();
  const layers=exportDoc.catalog.get(name('OCProperties')).toString();
  assert.equal(cleanup.removeAutoCADSHX(exportDoc,PDFLib),6);
  assert.equal(cleanup.removeAutoCADSHX(exportDoc,PDFLib),0);
  assert.equal(exportDoc.getPage(0).node.get(name('Contents')).toString(),before);
  assert.equal(exportDoc.catalog.get(name('OCProperties')).toString(),layers);
  const exported=await PDFDocument.load(await exportDoc.save({useObjectStreams:false}));
  assert.equal(exported.getPageCount(),3);
  assert.deepEqual(exported.getPage(0).getCropBox(),{x:4,y:5,width:480,height:380});
  assert.equal(exported.getPage(0).getRotation().angle,90);
  const a=annotations(exported,exported.getPage(0));
  assert.deepEqual(a.asArray().map(x=>title(exported,x)),['Builder','Reviewer','AutoCAD SHX Text',undefined,'AutoCAD SHX Text review',undefined]);
  const popupDict=exported.context.lookup(a.get(5));
  assert.equal(popupDict.get(name('Subtype')),name('Popup'));
  assert.equal(exported.context.lookup(popupDict.get(name('Parent'))),exported.context.lookup(a.get(0)));
  assert.equal(annotations(exported,exported.getPage(1)),undefined);
  assert.equal(annotations(exported,exported.getPage(2))?.size()||0,0);
  const unchanged=await PDFDocument.load(original);
  assert.equal(annotations(unchanged,unchanged.getPage(0))?.size(),11);
});

test('every current drawing editor cleans its export copy before serialization; revision package captures that PDF',()=>{
  const names=['AHT_pir_tool_flow_v9_9.html','AHT_shades_tool_pilot_v3.html','AHT_access_workflow_pilot_v3.html','AHT_device_locations_pilot_v1.html','AHT_cctv_workflow_pilot_v3.html','AHT_speakers_workflow_pilot_v5.html','AHT_wifi_heatmap_pilot_v1.html'];
  for(const file of names){
    const source=fs.readFileSync(path.join(root,file),'utf8');
    assert.match(source,/src="aht-pdf-annotation-cleanup-v1\.js\?v=/,file);
    const code=file.includes('wifi')?fs.readFileSync(path.join(root,'aht-wifi-heatmap-ui-v1.js'),'utf8'):source;
    const clean=code.indexOf('AHTPdfAnnotationCleanup.removeAutoCADSHX(doc,');
    assert.ok(clean>code.indexOf('PDFDocument.load(pdfBytes.slice(')&&clean<code.indexOf('doc.save({ useObjectStreams: false })'),file);
  }
  const named=fs.readFileSync(path.join(root,'aht-drawing-export-ui-v1.js'),'utf8');
  assert.match(named,/await standard\.onclick\.call\(standard\)/);
  assert.match(named,/blob:f\.blob,kind:/);
  assert.match(named,/saveForEditor\(window,\{stem:n,tool:discipline,sourceName:original\.name,files\}\)/);
  assert.match(named,/blob:original\.blob,kind:'source'/);
});

test('real project PDF cleanup handles SHX and orphaned popups, including the Wi-Fi rebuild route',{skip:!PDFLib||!process.env.AHT_SHX_TEST_PDF},async()=>{
 const source=fs.readFileSync(process.env.AHT_SHX_TEST_PDF);
 const direct=await PDFLib.PDFDocument.load(source);
 const count=cleanup.removeAutoCADSHX(direct,PDFLib);
 const expected=Number(process.env.AHT_SHX_TEST_COUNT);
 assert.ok(Number.isInteger(expected)&&expected>0);
 assert.equal(count,expected);
 const copySource=await PDFLib.PDFDocument.load(source),copy=await PDFLib.PDFDocument.create();
 for(const page of await copy.copyPages(copySource,copySource.getPageIndices()))copy.addPage(page);
 assert.equal(cleanup.removeAutoCADSHX(copy,PDFLib),expected);
 for(const [label,doc] of [['direct',direct],['wifi',copy]]){
   const bytes=await doc.save({useObjectStreams:false});
   const roundtrip=await PDFLib.PDFDocument.load(bytes);
   assert.equal(roundtrip.getPageCount(),3);
   assert.equal(cleanup.removeAutoCADSHX(roundtrip,PDFLib),0);
   for(const page of roundtrip.getPages())assert.equal(annotations(roundtrip,page)?.size()||0,0);
   if(process.env.AHT_SHX_TEST_OUT)fs.writeFileSync(path.join(process.env.AHT_SHX_TEST_OUT,label+'.pdf'),bytes);
 }
});
