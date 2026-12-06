/* Isolated Studio pilot — genuine optional content groups via shared AHT PDF layers. */
(function(root){
'use strict';
const labels={lighting:'Lighting / Keypads / PIR',devices:'Device Locations',shades:'Shades & Drapery',access:'Access Control',cctv:'CCTV & Perimeter',wifi:'Wi-Fi Heat Map'};
function plan(options){
 const keys=Object.keys(labels);
 const included=keys.filter(k=>options?.[k]?.include===true);
 if(!included.length)throw Error('Include at least one discipline.');
 return {included,definitions:included.map(k=>({id:'studio_'+k,name:labels[k]})),visibility:Object.fromEntries(included.map(k=>['studio_'+k,options[k].visible===true]))};
}
function safeColor(value,lib){if(typeof value!=='string'||!/^#[0-9a-f]{6}$/i.test(value))return lib.rgb(0,0,0);return lib.rgb(...[1,3,5].map(i=>parseInt(value.slice(i,i+2),16)/255));}
function drawParts(page,vp,parts,font,lib){
 const conv=(x,y)=>vp.convertToPdfPoint(x,y);
 const o=conv(0,0), px=conv(1,0), theta=Math.atan2(px[1]-o[1],px[0]-o[0]);
 for(const p of parts.polys){
  if(!Array.isArray(p.pts)||p.pts.length<3||p.pts.some(q=>!q.every(Number.isFinite)))throw Error('Invalid symbol geometry.');
  const points=p.pts.map(q=>conv(q[0],q[1]));
  const path='M '+points.map(q=>q[0].toFixed(3)+' '+(-q[1]).toFixed(3)).join(' L ')+' Z';
  const opt={x:0,y:0,borderWidth:p.stroke?Math.max(0,Number(p.sw)||0):0};
  if(p.fill){opt.color=safeColor(p.fill,lib);opt.opacity=p.fo??1;}
  if(p.stroke){opt.borderColor=safeColor(p.stroke,lib);opt.borderOpacity=p.so??1;}
  if(p.fill||p.stroke)page.drawSvgPath(path,opt);
 }
 for(const t of parts.texts){
  const s=String(t.s??'');if(!s)continue;
  const fs=Number(t.size);if(!Number.isFinite(fs)||fs<=0)throw Error('Invalid symbol label size.');
  const w=font.widthOfTextAtSize(s,fs),p=conv(t.x,t.y);
  page.drawText(s,{x:p[0]-Math.cos(theta)*w/2,y:p[1]-Math.sin(theta)*w/2,size:fs,font,color:safeColor(t.color,lib),rotate:lib.degrees(theta*180/Math.PI)});
 }
}
async function build({bytes,sourceDoc,state,options,layered,allowed,partsFor,keyFor,coverageFor,includeCoverage=false,lib=root.PDFLib,layerEngine=root.AHTPdfLayers}){
 if(!bytes||!sourceDoc||!lib)throw Error('Open a PDF and ensure PDF export libraries are available.');
 root.StudioCore.identity(state.source);
 const selected=plan(options);
 for(const d of selected.included)root.StudioCore.exportDiscipline(state,d,allowed[d]);
 const doc=await lib.PDFDocument.load(bytes.slice());
 if(doc.getPageCount()!==sourceDoc.numPages)throw Error('Page count mismatch.');
 const font=await doc.embedFont(lib.StandardFonts.HelveticaBold);
 if(state.key?.enabled&&keyFor&&layered){selected.definitions.push({id:'studio_key',name:'Drawing Key - Combined'});selected.visibility.studio_key=true;}
 if(includeCoverage&&coverageFor&&layered)for(const d of selected.included){selected.definitions.push({id:'studio_'+d+'_coverage',name:labels[d]+' - Illustrative coverage'});selected.visibility['studio_'+d+'_coverage']=options[d].visible===true;}
 const groups=layered?layerEngine.create(doc,lib,{definitions:selected.definitions,visibility:selected.visibility}):null;
 for(let p=1;p<=doc.getPageCount();p++){
  const vp=(await sourceDoc.getPage(p)).getViewport({scale:1}),page=doc.getPages()[p-1];
  if(includeCoverage&&coverageFor)for(const d of selected.included){const draw=()=>{for(const m of state.disciplines[d].markers.filter(m=>(m.page||1)===p))drawParts(page,vp,coverageFor(d,m,state),font,lib);};if(groups)groups.withLayer(page,'studio_'+d+'_coverage',draw);else draw();}
  for(const d of selected.included){
   const markers=state.disciplines[d].markers.filter(m=>(m.page||1)===p);
   if(!markers.length)continue;
   const draw=()=>{for(const m of markers)drawParts(page,vp,partsFor(d,m,state),font,lib);};
   if(groups)groups.withLayer(page,'studio_'+d,draw);else draw();
  }
  if(state.key?.enabled&&keyFor){const draw=()=>drawParts(page,vp,keyFor(state,p,selected.included,vp),font,lib);if(groups)groups.withLayer(page,'studio_key',draw);else draw();}
 }
 return doc.save();
}
root.StudioPDF={plan,build,drawParts};
})(typeof window!=='undefined'?window:globalThis);
