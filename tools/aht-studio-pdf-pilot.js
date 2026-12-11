/* Isolated Studio pilot — genuine optional content groups via shared AHT PDF layers. */
(function(root){
'use strict';
const labels={lighting:'Lighting / Keypads / PIR',devices:'Device Locations',shades:'Shades & Drapery',access:'Access Control',cctv:'CCTV & Perimeter',wifi:'Wi-Fi Heat Map'};
const detailGroups={
 lighting:[['keypads','Keypads and controls'],['pir','Occupancy / PIR'],['gateways','RF gateways / repeaters'],['fans','Fan controls'],['other','Other lighting devices'],['coverage','PIR coverage']],
 devices:[['video','Displays and video'],['audio','Speakers and audio'],['subs','Subwoofers'],['landscape','Landscape audio'],['touch','Touch panels'],['network','Indoor wireless APs'],['network_outdoor','Outdoor wireless APs'],['other','Other devices'],['coverage','Speaker coverage'],['ap_coverage','Wireless AP coverage']],
 shades:[['runs','Roller shade runs'],['drapery','Drapery runs'],['other','Head-ends and outlets']],
 access:[['openings','Door openings'],['readers','Readers and keypads'],['locks','Locks and door hardware'],['sensors','Door contacts and sensors'],['egress','Egress / emergency devices'],['controllers','Controllers and power'],['other','Other access devices']],
 cctv:[['cameras','Cameras and intercoms'],['poles','Camera poles and heads'],['lidar','LiDAR symbols / directional arrows'],['omni','OmniTrax'],['other','Other CCTV'],['camera_fill','Camera viewing fills'],['camera_border','Camera viewing borders'],['lidar_fill','LiDAR 360 fills'],['lidar_border','LiDAR 360 outlines']],
 wifi:[['ap','Access points'],['walls','Obstructions'],['poles','Reference camera poles'],['coverage','Wi-Fi coverage']]
};
for(const d of Object.keys(detailGroups))detailGroups[d].push(['revisions','Revision markings'],['notes','Notes and arrows'],['areas','Areas and callouts']);
const coverageIds=new Set(['coverage','ap_coverage','camera_fill','camera_border','lidar_fill','lidar_border']);
function groupFor(d,m){const t=m.type;if(['addmark','rmmark','relocate'].includes(t))return 'revisions';if(t==='arrow_note')return 'notes';if(t==='area')return 'areas';if(d==='lighting')return ['os','oswall','oslos'].includes(t)?'pir':t.startsWith('kp')?'keypads':['rep','kgw','lgw'].includes(t)?'gateways':t==='fan'?'fans':'other';if(d==='devices')return ['tv','monitor','projector','screenfixed','screenmotor'].includes(t)?'video':t==='touchpanel'?'touch':t==='apind'?'network':t==='apout'?'network_outdoor':t==='sub'?'subs':['landspk','landsub'].includes(t)?'landscape':['speaker','invspk','soundbar'].includes(t)?'audio':'other';if(d==='shades')return /^r_/.test(t)?'runs':/^d_/.test(t)?'drapery':'other';if(d==='access')return t==='opening'?'openings':['reader','readerkp','keypad','biometric','videointercom'].includes(t)?'readers':['strike','maglock','eleclock','panic','dooroperator'].includes(t)?'locks':t==='dc'?'sensors':['rex','rexbtn','emrelease','fireinterface','pushplate'].includes(t)?'egress':['controller','power','ac','cb'].includes(t)?'controllers':'other';if(d==='cctv')return t==='pole3'?'poles':t==='omnitrax'?'omni':['lidar','lidar360'].includes(t)?'lidar':['cam','fish','ptz','videointercom','cam_ex','fish_ex'].includes(t)?'cameras':'other';if(d==='wifi')return t==='ap'?'ap':t==='wall'?'walls':'poles';return 'other';}
function detailPlan(options,includeCoverage){const included=Object.keys(labels).filter(d=>options?.[d]?.include===true),definitions=[],visibility={},enabled={};for(const d of included){enabled[d]=[];for(const [g,label] of detailGroups[d]){if(coverageIds.has(g)&&!includeCoverage)continue;const cfg=options[d].details?.[g];if(cfg?.include===false)continue;const id='studio_'+d+'_'+g;enabled[d].push(g);definitions.push({id,name:labels[d]+' - '+label});visibility[id]=options[d].visible===true&&cfg?.visible!==false;}}if(!definitions.length)throw Error('Include at least one export layer.');return {included,definitions,visibility,enabled};}
function splitCoverage(d,m,p,g){if(d!=='cctv'){const expected=d==='devices'&&['apind','apout'].includes(m.type)?'ap_coverage':'coverage';return g===expected?p:{polys:[],texts:[]};}const isLidar=m.type==='lidar360',prefix=isLidar?'lidar_':'camera_';if(!g.startsWith(prefix))return {polys:[],texts:[]};const fill=g.endsWith('fill');return {polys:p.polys.filter(q=>fill?!!q.fill:!!q.stroke).map(q=>fill?{...q,stroke:null,sw:0}:{...q,fill:null}),texts:[]};}
const screenGroups=Object.fromEntries(Object.entries(detailGroups).map(([d,v])=>[d,[...v,['attached_notes','Attached object notes']]]));
const subVisible=(state,d,g)=>state.sublayers?.[d]?.[g]!==false;
const markerVisible=(state,d,m)=>state.layers[d]?.visible===true&&subVisible(state,d,groupFor(d,m));
const groupVisible=(state,d,g)=>state.layers[d]?.visible===true&&subVisible(state,d,g)&&(!coverageIds.has(g)||state.showCoverage!==false)&&(g!=='attached_notes'||state.showAttachedNotes!==false);
function setSub(state,d,g,on){if(!screenGroups[d]?.some(([k])=>k===g))throw Error('Unknown sublayer.');const part=(state.sublayers||={})[d]||((state.sublayers)[d]={});part[g]=!!on;}
function visibleCoverage(state,d,m,p){const empty={polys:[],texts:[]};if(!markerVisible(state,d,m)||state.showCoverage===false)return empty;const result={polys:[],texts:[]};for(const [g] of detailGroups[d])if(coverageIds.has(g)&&groupVisible(state,d,g)){const part=splitCoverage(d,m,p,g);result.polys.push(...part.polys);result.texts.push(...part.texts);}return result;}
const presets=[['all','Everything on'],['active','Active discipline only'],['clean','Client simplified (symbols only)'],['cameras','Cameras only'],['no_omni','Without OmniTrax'],['no_lidar','Without LiDAR'],['av_network','AV + network coordination']];
function applyPreset(state,id){if(!presets.some(([k])=>k===id))throw Error('Unknown visibility preset.');state.sublayers={};state.showCoverage=!['clean','cameras'].includes(id);state.showAttachedNotes=!['clean','cameras'].includes(id);
 for(const d of Object.keys(labels)){state.layers[d].visible=id==='active'?d===state.active:id==='cameras'?d==='cctv':id==='av_network'?['devices','wifi'].includes(d):true;
 for(const [g] of screenGroups[d]){let on=true;if(id==='clean')on=!coverageIds.has(g)&&!['notes','revisions','areas','attached_notes'].includes(g);if(id==='cameras'&&d==='cctv')on=['cameras','poles'].includes(g);if(id==='no_omni'&&d==='cctv'&&g==='omni')on=false;if(id==='no_lidar'&&d==='cctv'&&['lidar','lidar_fill','lidar_border'].includes(g))on=false;setSub(state,d,g,on);}}return state;}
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
  if(p.stroke){opt.borderColor=safeColor(p.stroke,lib);opt.borderOpacity=p.so??1;if(p.dash)opt.borderDashArray=[2,5];}
  if(p.fill||p.stroke)page.drawSvgPath(path,opt);
 }
 for(const t of parts.texts){
  const s=String(t.s??'').replace(/[^\x20-\x7e\xa0-\xff]/g,'?');if(!s)continue;
  const fs=Number(t.size);if(!Number.isFinite(fs)||fs<=0)throw Error('Invalid symbol label size.');
  const w=font.widthOfTextAtSize(s,fs),p=conv(t.x,t.y);
  page.drawText(s,{x:p[0]-Math.cos(theta)*w/2,y:p[1]-Math.sin(theta)*w/2,size:fs,font,color:safeColor(t.color,lib),rotate:lib.degrees(theta*180/Math.PI)});
 }
}
async function build({bytes,sourceDoc,state,options,layered,allowed,partsFor,keyFor,coverageFor,includeCoverage=false,includeAttachedNotes=true,attachedNotesVisible=true,lib=root.PDFLib,layerEngine=root.AHTPdfLayers}){
 if(!bytes||!sourceDoc||!lib)throw Error('Open a PDF and ensure PDF export libraries are available.');
 root.StudioCore.identity(state.source);
 const detailed=Object.values(options).some(o=>o?.details);const selected=detailed?detailPlan(options,includeCoverage):plan(options);
 for(const d of selected.included)root.StudioCore.exportDiscipline(state,d,allowed[d]);
 const doc=await lib.PDFDocument.load(bytes.slice());
 if(doc.getPageCount()!==sourceDoc.numPages)throw Error('Page count mismatch.');
 const font=await doc.embedFont(lib.StandardFonts.HelveticaBold);
 if(state.key?.enabled&&keyFor&&layered){selected.definitions.push({id:'studio_key',name:'Drawing Key - Combined'});selected.visibility.studio_key=true;}
 if(!detailed&&includeCoverage&&coverageFor&&layered)for(const d of selected.included){selected.definitions.push({id:'studio_'+d+'_coverage',name:labels[d]+' - Illustrative coverage'});selected.visibility['studio_'+d+'_coverage']=options[d].visible===true;}
 const noteDisciplines=includeAttachedNotes?selected.included.filter(d=>options[d].details?.attached_notes?.include!==false&&state.disciplines[d].markers.some(m=>m.studioNote&&m.studioNote.visible!==false&&(!detailed||selected.enabled[d].includes(groupFor(d,m))))):[];
 if(layered)for(const d of noteDisciplines){const id='studio_'+d+'_attached_notes';selected.definitions.push({id,name:labels[d]+' - Attached object notes'});selected.visibility[id]=options[d].visible===true&&attachedNotesVisible&&options[d].details?.attached_notes?.visible!==false;}
 const groups=layered?layerEngine.create(doc,lib,{definitions:selected.definitions,visibility:selected.visibility}):null;
 const pageIndex=root.StudioPerformance.index(state,selected.included),keyState=detailed&&state.key?.enabled?root.StudioCore.clone(state):state;if(detailed&&state.key?.enabled)for(const d of selected.included)keyState.disciplines[d].markers=keyState.disciplines[d].markers.filter(m=>selected.enabled[d].includes(groupFor(d,m)));
 for(let p=1;p<=doc.getPageCount();p++){const items=pageIndex.get(p)||{},cov=new Map();const getCoverage=(d,m)=>{const k=d+':'+m.id;if(!cov.has(k))cov.set(k,coverageFor(d,m,state));return cov.get(k);};
  const vp=(await sourceDoc.getPage(p)).getViewport({scale:1}),page=doc.getPages()[p-1];
  if(detailed){for(const d of selected.included)for(const g of selected.enabled[d].filter(g=>coverageIds.has(g))){if(!coverageFor)continue;const draw=()=>{for(const m of (items[d]||[]).filter(m=>selected.enabled[d].includes(groupFor(d,m))))drawParts(page,vp,splitCoverage(d,m,getCoverage(d,m),g),font,lib);};if(groups)groups.withLayer(page,'studio_'+d+'_'+g,draw);else draw();}for(const d of selected.included)for(const g of selected.enabled[d].filter(g=>!coverageIds.has(g))){const draw=()=>{for(const m of (items[d]||[]).filter(m=>groupFor(d,m)===g))drawParts(page,vp,partsFor(d,m,state),font,lib);};if(groups)groups.withLayer(page,'studio_'+d+'_'+g,draw);else draw();}}else{
  if(includeCoverage&&coverageFor)for(const d of selected.included){const draw=()=>{for(const m of (items[d]||[]))drawParts(page,vp,coverageFor(d,m,state),font,lib);};if(groups)groups.withLayer(page,'studio_'+d+'_coverage',draw);else draw();}
  for(const d of selected.included){
   const markers=(items[d]||[]);
   if(!markers.length)continue;
   const draw=()=>{for(const m of markers)drawParts(page,vp,partsFor(d,m,state),font,lib);};
   if(groups)groups.withLayer(page,'studio_'+d,draw);else draw();
  }
  }
  for(const d of noteDisciplines){const markers=(items[d]||[]).filter(m=>m.studioNote&&m.studioNote.visible!==false&&(!detailed||selected.enabled[d].includes(groupFor(d,m))));if(!markers.length)continue;const draw=()=>{for(const m of markers)drawParts(page,vp,root.StudioMarkup.attachedGeometry(m,vp),font,lib);};if(groups)groups.withLayer(page,'studio_'+d+'_attached_notes',draw);else draw();}
  if(state.key?.enabled&&keyFor){const draw=()=>drawParts(page,vp,keyFor(keyState,p,selected.included,vp,false,(d,m)=>!detailed||selected.enabled[d].includes(groupFor(d,m))),font,lib);if(groups)groups.withLayer(page,'studio_key',draw);else draw();}
 }
 return doc.save();
}
root.StudioPDF={plan,build,drawParts,detailGroups,detailPlan,groupFor,splitCoverage,labels,screenGroups,coverageIds,subVisible,markerVisible,groupVisible,setSub,visibleCoverage,presets,applyPreset};
})(typeof window!=='undefined'?window:globalThis);
