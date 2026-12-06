/* Independent local pilot. Deliberately not wired into dashboard permissions or production. */
(function(){
'use strict';
const $=id=>document.getElementById(id),C=StudioCore,S=StudioSymbols;
const keys=Object.keys(C.TAGS),allowed=Object.fromEntries(keys.map(d=>[d,S[d].config.devices.filter(x=>!x.overlay).map(x=>x.key)]));
let pendingRun=null;let state=C.fresh(),doc=null,sourceBytes=null,view=null,zoom=1,tx=0,ty=0,placement=null,selected=null,undo=[],redo=[],drag=null,rendering=false;
const say=s=>$('status').textContent=s,ns='http://www.w3.org/2000/svg';
function el(tag,attrs,parent){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e;}
const dev=(d,t)=>S[d].config.devices.find(x=>x.key===t);
function appearance(d,m,session=state){const a={...dev(d,m.type)};if(d==='shades'||d==='access')return a;if(d==='lighting'){if(m.vcolor&&['pir','occupancy'].includes(a.style))a.color=m.vcolor;return a;}
 if(['tv','touchpanel','monitor','projector','screenfixed','screenmotor','apind','apout'].includes(m.type)){Object.assign(a,{direction:m.rot||0,mount:m.mount||(['tv','touchpanel','screenfixed'].includes(m.type)?'wall':'ceiling'),deviceWidth:m.deviceWidth??({tv:3.2,touchpanel:1.4,monitor:2.4,projector:1.55}[m.type]||4.5),deviceHeight:m.deviceHeight??({tv:1.5,touchpanel:.8,monitor:1.1,projector:1}[m.type]||.35)});if(['tv','monitor'].includes(m.type)){const st=m.tvStatus||'confirmed';Object.assign(a,{color:m.tvColorOverride||session.disciplines[d].settings.tvTypeColors?.[st]||({future:'#8963b5',prewire:'#8995a4'}[st]||a.color),tvLabelText:m.tvLabelText||a.glyph,tvLabelSub:st==='future'?'FUTURE':st==='prewire'?'ROUGH-IN ONLY':'',tvLabelVisible:m.tvLabelVisible!==false,tvLabelScale:m.tvLabelScale,tvLabelDx:m.tvLabelDx,tvLabelDy:m.tvLabelDy});}}
 else if(m.type==='soundbar')Object.assign(a,{style:'soundbarSymbol',direction:m.rot||0,barLength:m.barLength,barThickness:m.barThickness});
 else Object.assign(a,{style:'speakerSymbol',symbolShape:m.mount==='wall'?'wall':m.symbolShape||'square'});return a;
}
function parts(svg,d,a,x,y,size){const p=S[d].iconParts(a,x,y,size);for(const q of p.polys)el('polygon',{points:q.pts.map(v=>v.join(',')).join(' '),fill:q.fill||'none',stroke:q.stroke||'none','stroke-width':q.sw||0,'fill-opacity':q.fo??1,'stroke-opacity':q.so??1},svg);for(const t of p.texts){const e=el('text',{x:t.x,y:t.y,fill:t.color,'font-size':t.size,'font-weight':800,'text-anchor':'middle'},svg);e.textContent=t.s;}}
function geometryFor(d,m,session=state){const s=session.disciplines[d].settings;const scale=S[d].config.iconScale||1;const base=scale*Math.max(8,Math.min(26,.85*(s.calPtsPerFt||s.inchesPerFt*72||18)));const a=appearance(d,m,session),size=base*(m.size||1);return a.kind==='line'?StudioShades.runParts(a,m.x,m.y,m.x2,m.y2,size):S[d].iconParts(a,m.x,m.y,size);}
function coverageFor(d,m,session=state){return StudioCoverage.geometry(d,m,dev(d,m.type),session.disciplines[d].settings,S[d].config.iconScale||1);}
const accessPart=()=>state.disciplines.access;
function doorOptions(select,value){const doors=accessPart().markers.filter(m=>m.type==='opening').sort((a,b)=>StudioAccess.tag(a).localeCompare(StudioAccess.tag(b),undefined,{numeric:true}));select.replaceChildren(new Option('Unassigned / standalone',''),...doors.map(m=>new Option(StudioAccess.tag(m)+(m.roomName?' · '+m.roomName:''),String(m.id))));select.value=value==null?'':String(value);}
function syncAccess(m){$('accessActiveRow').hidden=state.active!=='access';doorOptions($('activeOpening'),accessPart().settings.activeDoorId);const on=selected?.d==='access'&&!!m;$('accessDetails').hidden=!on;if(!on)return;const door=m.type==='opening';$('openingDetails').hidden=!door;$('attachedDetails').hidden=door;for(const k of ['roomName','roomNumber','systemTags','changeComment','doorCode','openingType','side','hardware'])$(k).value=m[k]||(k==='openingType'?'Single door':'');doorOptions($('doorRef'),m.doorRef);}
function keyLabel(d,m){const a=dev(d,m.type);if(m.type==='tv'||m.type==='monitor')return a.label+' - '+({confirmed:'Confirmed',future:'Future',prewire:'Rough-in'}[m.tvStatus]||'Confirmed');if(m.type==='touchpanel')return a.label+' - '+(m.mount==='table'?'Tabletop':'Wall');return a.label;}
function keyGeometry(session,p,disciplines,vp){return StudioKey.layout(StudioKey.rows(session,p,disciplines,keyLabel),vp,session.key,(d,m,x,y,size)=>{const a=appearance(d,m,session);a.tvLabelVisible=false;a.deviceWidth=Math.min(3,a.deviceWidth||1.4);a.deviceHeight=Math.min(1.5,a.deviceHeight||.8);return a.kind==='line'?StudioShades.runParts(a,x-size*1.5,y,x+size*1.5,y,size):S[d].iconParts(a,x,y,size);});}
function appendGeometry(svg,p){for(const q of p.polys)el('polygon',{points:q.pts.map(v=>v.join(',')).join(' '),fill:q.fill||'none',stroke:q.stroke||'none','stroke-width':q.sw||0,'fill-opacity':q.fo??1,'stroke-opacity':q.so??1},svg);for(const t of p.texts){const e=el('text',{x:t.x,y:t.y,fill:t.color,'font-size':t.size,'font-weight':800,'text-anchor':'middle'},svg);e.textContent=t.s;}}
function record(){undo.push(C.clone(state));if(undo.length>60)undo.shift();redo=[];}
function history(from,to){if(!from.length||rendering||opening||exporting)return;to.push(C.clone(state));const oldPage=state.page;state=from.pop();selected=null;placement=null;pendingRun=null;if(state.page!==oldPage)void openPage(false);else refresh();}
const current=()=>selected&&state.disciplines[selected.d].markers.find(m=>m.id===selected.id);
function transform(){$('stage').style.transform='translate('+tx+'px,'+ty+'px) scale('+zoom+')';}
function fit(){if(!view)return;const v=$('viewport');zoom=Math.min(v.clientWidth/view.width,v.clientHeight/view.height)*.96;tx=(v.clientWidth-view.width*zoom)/2;ty=(v.clientHeight-view.height*zoom)/2;transform();}
function zoomAt(f,x,y){if(!view)return;const n=Math.min(12,Math.max(.03,zoom*f));tx=x-(x-tx)*n/zoom;ty=y-(y-ty)*n/zoom;zoom=n;transform();}
function point(e){const r=$('viewport').getBoundingClientRect();return [(e.clientX-r.left-tx)/zoom,(e.clientY-r.top-ty)/zoom];}
async function openPage(reset=true){if(!doc||rendering)return;rendering=true;$('page').disabled=true;try{const page=await doc.getPage(state.page);view=page.getViewport({scale:1});const c=$('canvas'),resolution=Math.min(2,Math.sqrt(16000000/(view.width*view.height)));c.width=Math.ceil(view.width*resolution);c.height=Math.ceil(view.height*resolution);$('stage').style.width=view.width+'px';$('stage').style.height=view.height+'px';$('overlay').setAttribute('viewBox','0 0 '+view.width+' '+view.height);await page.render({canvasContext:c.getContext('2d'),viewport:page.getViewport({scale:resolution})}).promise;if(reset)fit();refresh();}finally{rendering=false;$('page').disabled=false;}}
function refresh(){const o=$('overlay');o.replaceChildren();if($('showCoverage').checked){const g=el('g',{'pointer-events':'none'},o);for(const d of keys.filter(d=>state.layers[d].visible))for(const m of state.disciplines[d].markers.filter(m=>(m.page||1)===state.page))appendGeometry(g,coverageFor(d,m));}for(const d of keys){if(!state.layers[d].visible)continue;const settings=state.disciplines[d].settings,base=(S[d].config.iconScale||1)*Math.max(8,Math.min(26,.85*(settings.calPtsPerFt||settings.inchesPerFt*72||18)));for(const m of state.disciplines[d].markers.filter(m=>(m.page||1)===state.page)){const g=el('g',{'data-d':d,'data-id':m.id},o);if(state.layers[d].locked)g.style.pointerEvents='none';const size=base*(m.size||1);if(selected?.d===d&&selected.id===m.id)el('circle',{cx:m.x,cy:m.y,r:size*1.8,fill:'none',stroke:'#2879b5','stroke-width':1.3,'stroke-dasharray':'3 2'},g);appendGeometry(g,geometryFor(d,m));if(selected?.d===d&&selected.id===m.id&&dev(d,m.type).kind==='line'){for(const [end,x,y] of [['start',m.x,m.y],['end',m.x2,m.y2]])el('circle',{cx:x,cy:y,r:Math.max(3,size*.3),fill:'#fff',stroke:'#2879b5','stroke-width':1.5,'data-end':end},g);}}}
 if(pendingRun&&state.active==='shades'&&state.layers.shades.visible){el('circle',{cx:pendingRun.x,cy:pendingRun.y,r:4,fill:'#2879b5','pointer-events':'none'},o);}
 if(view&&state.key?.enabled){try{const g=el('g',{'pointer-events':'none'},o);appendGeometry(g,keyGeometry(state,state.page,keys.filter(d=>state.layers[d].visible),view));}catch(e){say(e.message);}}
 syncAccess(current());$('shadeSnapRow').hidden=state.active!=='shades';$('keyEnabled').checked=state.key?.enabled===true;$('keyScale').value=state.key?.scale||1;$('keyCorner').value=state.key?.corner||'bottom-right';
 for(const d of keys)$(d).classList.toggle('active',state.active===d);$('page').value=state.page;$('scale').value=String(state.disciplines[state.active].settings.inchesPerFt||.25);
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;const m=current();$('selected').hidden=!m;if(m){$('type').textContent=dev(selected.d,m.type).label;for(const k of ['note','make','model'])$(k).value=m[k]||'';$('size').value=m.size||1;$('rot').value=m.rot||0;$('statusRow').hidden=m.type!=='tv';$('tvStatus').value=m.tvStatus||'confirmed';const a=appearance(selected.d,m);const wide=['tv','touchpanel','monitor','projector','screenfixed','screenmotor'].includes(m.type);$('dimensions').hidden=!wide;$('deviceWidth').value=a.deviceWidth||1.4;$('deviceHeight').value=a.deviceHeight||.8;$('mountRow').hidden=selected.d!=='devices';const mounts={tv:['wall'],touchpanel:['wall','table'],monitor:['wall','table'],speaker:['ceiling','wall'],invspk:['ceiling','wall'],sub:['ceiling','wall'],landspk:['in-ground','on-ground','wall'],landsub:['in-ground','on-ground','wall'],soundbar:['wall'],apind:['ceiling','wall'],apout:['wall','pole','ceiling'],projector:['ceiling','wall','table'],screenfixed:['wall','ceiling'],screenmotor:['ceiling','wall']};$('mount').replaceChildren(...(mounts[m.type]||['wall']).map(v=>new Option(v,v)));$('mount').value=m.mount||$('mount').options[0].value;$('tvLabelRow').hidden=!['tv','monitor'].includes(m.type);$('tvLabelText').value=m.tvLabelText||a.glyph;$('tvLabelVisible').checked=m.tvLabelVisible!==false;const c=StudioCoverage.spec(selected.d,m,dev(selected.d,m.type),state.disciplines[selected.d].settings,S[selected.d].config.iconScale||1);$('coverageControls').hidden=!c;if(c){$('showRange').checked=m.showRange===true;$('coverageSize').max=c.max;$('coverageSize').value=c.size;$('fovRow').hidden=!c.directional;$('fov').min=selected.d==='lighting'?10:0;$('fov').value=c.angle;}}
 const pal=$('palette');pal.replaceChildren();let lastGroup=null;for(const t of allowed[state.active]){const group=dev(state.active,t).group;if(state.active==='access'&&group&&group!==lastGroup){const h=document.createElement('b');h.textContent=group;h.style.gridColumn='1 / -1';h.style.fontSize='11px';pal.append(h);lastGroup=group;}const b=document.createElement('button');b.classList.toggle('active',placement===t);const svg=el('svg',{viewBox:'-35 -35 100 70'},b);if(dev(state.active,t).kind==='line')appendGeometry(svg,StudioShades.runParts(dev(state.active,t),-18,0,32,0,23));else parts(svg,state.active,dev(state.active,t),0,0,['tv','touchpanel','monitor','projector','screenfixed','screenmotor'].includes(t)?12:23);const txt=document.createElement('span');txt.textContent=dev(state.active,t).label;b.append(txt);b.onclick=()=>{if(state.layers[state.active].locked)return say('Unlock active discipline first.');pendingRun=null;placement=t;selected=null;state.layers[state.active].visible=true;refresh();say('Placing '+txt.textContent);};pal.append(b);}
 const layers=$('layers');layers.replaceChildren();for(const d of keys){const row=document.createElement('div');row.className='grid';for(const k of ['visible','locked']){const l=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=state.layers[d][k];input.onchange=()=>{record();state.layers[d][k]=input.checked;if(selected?.d===d&&(!state.layers[d].visible||state.layers[d].locked))selected=null;if(d===state.active&&(!state.layers[d].visible||state.layers[d].locked))placement=null;refresh();};l.append(input,(k==='visible'?(({lighting:' Lighting',devices:' Devices',shades:' Shades',access:' Access'})[d]):' Lock'));row.append(l);}layers.append(row);}
}
function download(name,data){const blob=data instanceof Blob?data:new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function guard(fn){return async(...args)=>{try{await fn(...args);}catch(e){say(e.message||String(e));}};}
$('start').onclick=()=>{if(!['localhost','127.0.0.1'].includes(location.hostname)&&!location.hostname.endsWith('.app.github.dev')){$('gateStatus').textContent='This pilot is limited to local or Codespaces testing.';return;}document.body.classList.add('ready');refresh();};
pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
// Verify the source and master before replacing the current session.
let opening=false;
async function loadSource(file,work=null){
 if(rendering||exporting||opening)throw Error('Finish the current operation first.');
 opening=true;let candidate=null;
 try{
  const bytes=new Uint8Array(await file.arrayBuffer());
  candidate=await pdfjsLib.getDocument({data:bytes.slice()}).promise;
  const identity=C.identity({pdfName:file.name,...await AHTDrawingCompatibility.describe(candidate,bytes)});
  let next=C.fresh();next.source=identity;
  if(work){if(work.schema!=='aht-studio-pilot-v1')throw Error('This is not a Studio master revision.');next=C.importMaster(next,work,allowed);}
  await candidate.getPage(next.page);
  const prior=doc;doc=candidate;candidate=null;sourceBytes=bytes.slice();clearPackageLinks();$('packageName').value=file.name.replace(/\.pdf$/i,'');state=next;undo=[];redo=[];selected=null;placement=null;pendingRun=null;
  $('name').textContent=file.name;$('page').replaceChildren();for(let i=1;i<=doc.numPages;i++)$('page').add(new Option('Page '+i,i));
  if(prior)await prior.destroy();
  await openPage();say(work?'Saved Studio revision opened.':'Drawing opened. Choose a discipline and device.');
 }finally{opening=false;if(candidate)await candidate.destroy();}
}
$('open').onclick=()=>$('pdfFile').click();
$('pdfFile').onchange=guard(async e=>{const file=e.target.files[0];e.target.value='';if(!file||rendering||exporting||opening)return;if(doc&&!confirm('Replace current drawing and unsaved work?'))return;await loadSource(file);});
// Future dashboard integration uses the same callback as the existing editors.
window.AHTOpenSavedRevision=async(file,work)=>{if(!document.body.classList.contains('ready'))throw Error('Open the private pilot first.');return loadSource(file,work);};
$('openLocalRevision').onclick=()=>$('revisionFiles').click();
$('revisionFiles').onchange=guard(async e=>{const files=[...e.target.files];e.target.value='';if(!files.length)return;const pdfs=files.filter(f=>/\.pdf$/i.test(f.name)),jsons=files.filter(f=>/\.json$/i.test(f.name));if(files.length!==2||pdfs.length!==1||jsons.length!==1)throw Error('Select exactly one clean PDF and one Studio master JSON.');const work=JSON.parse(await jsons[0].text());if(doc&&!confirm('Replace current drawing and unsaved work?'))return;await loadSource(pdfs[0],work);});
$('page').onchange=guard(async e=>{if(opening||exporting||rendering)return;state.page=Number(e.target.value);pendingRun=null;selected=null;await openPage();});
$('scale').onchange=()=>{record();const s=state.disciplines[state.active].settings;s.inchesPerFt=Number($('scale').value);s.calPtsPerFt=null;refresh();};
for(const d of keys)$(d).onclick=()=>{state.active=d;pendingRun=null;placement=null;selected=null;refresh();say('Active: '+S[d].config.title);};
$('select').onclick=()=>{pendingRun=null;placement=null;selected=null;refresh();};$('undo').onclick=()=>history(undo,redo);$('redo').onclick=()=>history(redo,undo);
for(const k of ['note','make','model','size','rot','tvStatus'])$(k).onchange=()=>{const m=current();if(!m||state.layers[selected.d].locked)return;let val=$ (k).value;if(['size','rot'].includes(k)){val=Number(val);if(!Number.isFinite(val)||k==='size'&&(val<.2||val>5)){refresh();return;}}record();m[k]=val;refresh();};
for(const k of ['deviceWidth','deviceHeight','mount','tvLabelText','tvLabelVisible'])$(k).onchange=()=>{const m=current();if(!m||state.layers[selected.d].locked)return;let v=k==='tvLabelVisible'?$(k).checked:$(k).value;if(['deviceWidth','deviceHeight'].includes(k)){v=Number(v);if(!Number.isFinite(v)||v<(k==='deviceWidth'?1:.2)||v>10){refresh();return;}}if(k==='tvLabelText')v=String(v).replace(/[^\x20-\x7e]/g,'').trim().slice(0,18);record();m[k]=v;refresh();};
$('showCoverage').onchange=refresh;
for(const k of ['showRange','coverageSize','fov'])$(k).onchange=()=>{const m=current();if(!m||state.layers[selected.d].locked||!StudioCoverage.supported(selected.d,m))return;record();m[k]=k==='showRange'?$(k).checked:Number($(k).value);if(k!=='showRange')m.showRange=true;refresh();};
for(const k of ['keyEnabled','keyScale','keyCorner'])$(k).onchange=()=>{record();state.key={enabled:$('keyEnabled').checked,scale:Math.max(.5,Math.min(2,Number($('keyScale').value)||1)),corner:$('keyCorner').value};refresh();};
$('activeOpening').onchange=()=>{if(state.layers.access.locked)return refresh();record();accessPart().settings.activeDoorId=$('activeOpening').value?Number($('activeOpening').value):null;refresh();};
for(const k of ['roomName','roomNumber','systemTags','changeComment','doorCode','openingType','side','hardware','doorRef'])$(k).onchange=()=>{const m=current();if(!m||selected.d!=='access'||state.layers.access.locked)return;const v=$(k).value.trim();if(k==='doorCode'&&v&&accessPart().markers.some(x=>x.type==='opening'&&x.id!==m.id&&String(x.doorCode||'').trim().toLowerCase()===v.toLowerCase())){say('Another opening already uses this ID.');refresh();return;}record();if(k==='doorRef'){StudioAccess.attach(m,StudioAccess.opening(accessPart().markers,v));}else{m[k]=v;if(k==='roomName'||k==='roomNumber'){m.note=[m.roomNumber,m.roomName].filter(Boolean).join(' — ');}}refresh();};
$('remove').onclick=()=>{const m=current();if(!m||state.layers[selected.d].locked)return;record();if(selected.d==='access'){accessPart().markers=StudioAccess.remove(accessPart().markers,m.id);if(accessPart().settings.activeDoorId===m.id)accessPart().settings.activeDoorId=null;}else state.disciplines[selected.d].markers=state.disciplines[selected.d].markers.filter(x=>x.id!==m.id);selected=null;refresh();};
const vp=$('viewport');vp.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;if(e.target.closest('button')||!view||rendering||opening||exporting)return;const [x,y]=point(e);if(placement&&e.button===0){if(x<0||y<0||x>view.width||y>view.height)return;const d=state.active;if(state.layers[d].locked||!state.layers[d].visible)return;const a=dev(d,placement),ms=state.disciplines[d].markers;if(a.kind==='line'){if(!pendingRun){pendingRun={x,y};refresh();say('Click the end of the shade or drapery run.');return;}const [x2,y2]=StudioShades.snap(pendingRun.x,pendingRun.y,x,y,$('shadeSnap').checked&&!e.shiftKey);if(Math.hypot(x2-pendingRun.x,y2-pendingRun.y)<.01)return;record();const m={id:C.nextId(ms),page:state.page,type:placement,x:pendingRun.x,y:pendingRun.y,x2,y2,note:''};ms.push(m);pendingRun=null;selected={d,id:m.id};if(!$('multi').checked)placement=null;refresh();return;}record();const m={id:C.nextId(ms),page:state.page,type:placement,x,y,rot:0,note:'',size:1};if(d==='lighting'&&a.defaultMake)Object.assign(m,{make:a.defaultMake,model:a.defaultModel,coverageSize:a.defaultCoverage||(a.key==='oswall'?2.4:1.8)});if(d==='devices')Object.assign(m,{mount:['tv','touchpanel','screenfixed','soundbar'].includes(m.type)?'wall':m.type==='monitor'?'table':'ceiling',symbolShape:'square',showRange:false,fov:120});if(m.type==='touchpanel')Object.assign(m,{make:'Crestron',deviceWidth:1.4,deviceHeight:.8});if(d==='access'){if(m.type==='opening'){m.doorRef=null;let n=m.id;while(ms.some(o=>o.type==='opening'&&o.doorCode==='D-'+String(n).padStart(3,'0')))n++;m.doorCode='D-'+String(n).padStart(3,'0');m.openingType='Single door';accessPart().settings.activeDoorId=m.id;}else StudioAccess.attach(m,StudioAccess.opening(ms,accessPart().settings.activeDoorId));}ms.push(m);selected={d,id:m.id};if(!$('multi').checked)placement=null;refresh();return;}
 const g=e.target.closest('[data-id]');if(g&&e.button===0&&!state.layers[g.dataset.d].locked){selected={d:g.dataset.d,id:Number(g.dataset.id)};state.active=selected.d;const m=current();drag={kind:'marker',x,y,mx:m.x,my:m.y,mx2:m.x2,my2:m.y2,end:e.target.dataset.end,before:C.clone(state),moved:false};refresh();}else{selected=null;drag={kind:'pan',x:e.clientX,y:e.clientY,tx,ty};refresh();}if(e.isTrusted)vp.setPointerCapture(e.pointerId);});
vp.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||!drag)return;if(drag.kind==='pan'){tx=drag.tx+e.clientX-drag.x;ty=drag.ty+e.clientY-drag.y;transform();}else{const m=current(),[x,y]=point(e);if(!m)return;let dx=x-drag.x,dy=y-drag.y;const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));if(drag.end==='start'){const a=clamp(drag.mx+dx,0,view.width),b=clamp(drag.my+dy,0,view.height);if(Math.hypot(a-m.x2,b-m.y2)>.01){m.x=a;m.y=b;}}else if(drag.end==='end'){const a=clamp(drag.mx2+dx,0,view.width),b=clamp(drag.my2+dy,0,view.height);if(Math.hypot(a-m.x,b-m.y)>.01){m.x2=a;m.y2=b;}}else{const x2=drag.mx2??drag.mx,y2=drag.my2??drag.my;dx=clamp(dx,-Math.min(drag.mx,x2),view.width-Math.max(drag.mx,x2));dy=clamp(dy,-Math.min(drag.my,y2),view.height-Math.max(drag.my,y2));m.x=drag.mx+dx;m.y=drag.my+dy;if(drag.mx2!=null){m.x2=drag.mx2+dx;m.y2=drag.my2+dy;}}if(dx||dy){drag.moved=true;refresh();}}});
function endDrag(){if(drag?.kind==='marker'&&drag.moved){undo.push(drag.before);redo=[];}drag=null;refresh();}
vp.addEventListener('pointerup',e=>{if(e.pointerType!=='touch')endDrag();});vp.addEventListener('pointercancel',e=>{if(e.pointerType!=='touch')endDrag();});
// A tap commits placement only on release; two fingers always navigate, never place.
let touch=null;
function localTouch(t){const r=vp.getBoundingClientRect();return {x:t.clientX-r.left,y:t.clientY-r.top};}
function touchPair(list){const a=localTouch(list[0]),b=localTouch(list[1]);return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};}
vp.addEventListener('touchstart',e=>{
 if(e.target.closest('button')||!view||rendering||opening||exporting)return;e.preventDefault();
 if(e.touches.length>=2){if(drag?.kind==='marker'){state=drag.before;drag=null;refresh();}const p=touchPair(e.touches);touch={kind:'pinch',p,zoom,tx,ty};return;}
 if(e.touches.length===1&&!touch){const t=e.touches[0],p=localTouch(t);touch={kind:'tap',x:p.x,y:p.y,tx,ty,target:e.target,clientX:t.clientX,clientY:t.clientY};}
},{passive:false});
vp.addEventListener('touchmove',e=>{
 if(!touch)return;e.preventDefault();
 if(e.touches.length>=2){if(touch.kind!=='pinch'){const p=touchPair(e.touches);touch={kind:'pinch',p,zoom,tx,ty};}const p=touchPair(e.touches),z=Math.min(12,Math.max(.03,touch.zoom*p.d/touch.p.d));zoom=z;tx=p.x-(touch.p.x-touch.tx)*z/touch.zoom;ty=p.y-(touch.p.y-touch.ty)*z/touch.zoom;transform();return;}
 if(e.touches.length!==1||touch.kind==='pinch')return;
 const p=localTouch(e.touches[0]),dx=p.x-touch.x,dy=p.y-touch.y;
 if(touch.kind==='tap'&&Math.hypot(dx,dy)>8)touch.kind='pan';
 if(touch.kind==='pan'){tx=touch.tx+dx;ty=touch.ty+dy;transform();}
},{passive:false});
vp.addEventListener('touchend',e=>{
 if(!touch)return;e.preventDefault();if(e.touches.length)return;
 const t=touch;touch=null;if(t.kind!=='tap')return;
 // Reuse desktop selection/placement logic without creating a real pointer capture.
 t.target.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:t.clientX,clientY:t.clientY,button:0,pointerType:'mouse',pointerId:0}));
 if(drag)endDrag();
},{passive:false});
vp.addEventListener('touchcancel',()=>{touch=null;drag=null;});

vp.addEventListener('wheel',e=>{e.preventDefault();const r=vp.getBoundingClientRect();zoomAt(e.deltaY<0?1.15:1/1.15,e.clientX-r.left,e.clientY-r.top);},{passive:false});
$('fit').onclick=fit;$('plus').onclick=()=>zoomAt(1.25,vp.clientWidth/2,vp.clientHeight/2);$('minus').onclick=()=>zoomAt(.8,vp.clientWidth/2,vp.clientHeight/2);
$('master').onclick=guard(()=>{C.identity(state.source);download(state.source.pdfName.replace(/\.pdf$/i,'')+' - Studio master.json',state);say('Master JSON saved.');});
for(const [id,d] of [['exportLighting','lighting'],['exportDevices','devices'],['exportShades','shades'],['exportAccess','access']])$(id).onclick=guard(()=>{const work=C.exportDiscipline(state,d,allowed[d]);download(state.source.pdfName.replace(/\.pdf$/i,'')+' - '+C.TAGS[d]+' work.json',work);say('Discipline JSON saved.');});
$('import').onclick=()=>$('workFile').click();$('workFile').onchange=guard(async e=>{const f=e.target.files[0];e.target.value='';if(!f||rendering||exporting||opening)return;const work=JSON.parse(await f.text());let next;if(work.schema){next=C.importMaster(state,work,allowed);if(!confirm('Replace master session?'))return;}else{const imported=C.importDiscipline(state,work,allowed);if(!confirm('Replace only '+imported.discipline+' markups? Other disciplines will remain unchanged.'))return;next=imported.state;}record();const oldPage=state.page;state=next;selected=null;placement=null;pendingRun=null;if(oldPage!==state.page)await openPage();else refresh();say('JSON imported.');});
// Export settings are independent from editor visibility and are never silently applied to it.
function exportOptions(){return Object.fromEntries(keys.map(d=>[d,{include:$('include_'+d).checked,visible:$('start_'+d).checked}]));}
for(const d of keys)$('include_'+d).onchange=()=>{$('start_'+d).disabled=!$('include_'+d).checked;};
$('exportAll').onclick=()=>{for(const d of keys){$('include_'+d).checked=true;$('start_'+d).checked=true;$('start_'+d).disabled=false;}};
$('exportActive').onclick=()=>{for(const d of keys){$('include_'+d).checked=true;$('start_'+d).checked=d===state.active;$('start_'+d).disabled=false;}};
$('exportScreen').onclick=()=>{for(const d of keys){$('include_'+d).checked=state.layers[d].visible;$('start_'+d).checked=state.layers[d].visible;$('start_'+d).disabled=!state.layers[d].visible;}};
let exporting=false;
async function exportPdf(options,layered,suffix){
 if(rendering||exporting||opening)throw Error('Finish the current operation first.');
 if(!sourceBytes||!doc)throw Error('Open a PDF first.');
 exporting=true;
 const buttons=['pdfLayered','pdfFlat','pdfLighting','pdfDevices','pdfShades','pdfAccess','open','import','page'];
 buttons.forEach(id=>$(id).disabled=true);
 const snapshot=C.clone(state),originalDoc=doc,originalBytes=sourceBytes;
 try{say('Building PDF for all pages…');
 const bytes=await StudioPDF.build({bytes:originalBytes,sourceDoc:originalDoc,state:snapshot,options,layered,allowed,partsFor:geometryFor,keyFor:keyGeometry,coverageFor,includeCoverage:$('pdfCoverage').checked});
 download(snapshot.source.pdfName.replace(/\.pdf$/i,'')+' - '+suffix+'.pdf',new Blob([bytes],{type:'application/pdf'}));say('PDF export completed.');
 }finally{exporting=false;buttons.forEach(id=>$(id).disabled=false);}
}
$('pdfLayered').onclick=guard(()=>exportPdf(exportOptions(),true,'Studio layered'));
$('pdfFlat').onclick=guard(()=>exportPdf(exportOptions(),false,'Studio combined'));
for(const [id,d] of [['pdfLighting','lighting'],['pdfDevices','devices'],['pdfShades','shades'],['pdfAccess','access']])$(id).onclick=guard(()=>exportPdf({[d]:{include:true,visible:true}},false,C.TAGS[d]));
let packageURLs=[];
function clearPackageLinks(){for(const u of packageURLs)URL.revokeObjectURL(u);packageURLs=[];$('packageLinks').replaceChildren();}
$('buildPackage').onclick=guard(async()=>{
 if(rendering||exporting||opening||!doc||!sourceBytes)throw Error('Open a PDF and finish current operation first.');
 exporting=true;clearPackageLinks();const buttons=['buildPackage','open','import','page','pdfLayered','pdfFlat','pdfLighting','pdfDevices','pdfShades','pdfAccess'];buttons.forEach(id=>$(id).disabled=true);
 try{const snapshot=C.clone(state),discipline=$('packageDiscipline').value;say('Preparing matching revision files…');
 const pack=await StudioPackages.build({name:$('packageName').value,discipline,state:snapshot,sourceBytes,sourceDoc:doc,allowed,partsFor:geometryFor,keyFor:keyGeometry,coverageFor,includeCoverage:$('pdfCoverage').checked,options:exportOptions()});
 for(const f of pack.files){const a=document.createElement('a');const u=URL.createObjectURL(f.blob);packageURLs.push(u);a.href=u;a.download=f.name;a.textContent=f.name;a.className='packageLink';$('packageLinks').append(a);}
 say('Revision package ready — download each matching file. No SharePoint upload performed.');
 }finally{exporting=false;buttons.forEach(id=>$(id).disabled=false);}
});
$('cleanPDF').onclick=guard(()=>{if(!sourceBytes)throw Error('Open a PDF first.');download(state.source.pdfName,new Blob([sourceBytes],{type:'application/pdf'}));});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){pendingRun=null;placement=null;selected=null;refresh();}});
})();
