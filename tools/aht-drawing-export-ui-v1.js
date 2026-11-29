/* Shared export presentation. Existing editor buttons retain their handlers. */
(function(){
'use strict';
const section=document.getElementById('exportSection'),standard=document.getElementById('pdfBtn'),save=document.getElementById('saveBtn'),load=document.getElementById('loadBtn');
if(!section||!standard||!save||!load)return;
const layered=document.getElementById('pdfLayerBtn')||document.getElementById('wifiLayerBtn');
const oldHelp=document.getElementById('pdfLayerPrivateHelp');if(oldHelp)oldHelp.remove();
const heading=section.querySelector('.step-heading h2')||section.querySelector('h2');if(heading)heading.textContent=heading.textContent.replace(/Save\s*\/\s*Share/i,'Save & Export');
const group=document.createElement('div');group.className='aht-shared-export';standard.before(group);
save.textContent='Save Editable Work (JSON)';load.textContent='Load Work (JSON)…';standard.textContent='Export PDF';
const oldPair=save.parentElement.classList.contains('export-json-pair')?save.parentElement:null;
const oldLabel=oldPair?.previousElementSibling;
const oldNote=oldPair?.nextElementSibling;
group.append(save,load,standard);
if(oldPair){oldPair.remove();if(oldLabel?.classList.contains('export-label'))oldLabel.remove();if(oldNote?.classList.contains('export-help')&&/JSON preserves/.test(oldNote.textContent))oldNote.remove();}
if(!layered)return;
const toggle=document.createElement('button');toggle.type='button';toggle.className='aht-export-toggle';toggle.textContent='Export PDF ▾';toggle.hidden=true;toggle.setAttribute('aria-expanded','false');
const menu=document.createElement('div');menu.className='aht-export-menu';menu.hidden=true;
const standardChoice=document.createElement('button');standardChoice.type='button';standardChoice.textContent='Standard PDF';
const layerChoice=document.createElement('button');layerChoice.type='button';layerChoice.textContent='Layered PDF';
menu.append(standardChoice,layerChoice);group.append(toggle,menu);
function close(){menu.hidden=true;toggle.setAttribute('aria-expanded','false');}
function sync(){const available=!layered.hidden&&layered.style.display!=='none';toggle.hidden=!available;standard.hidden=available;layerChoice.disabled=layered.disabled;if(!available)close();}
toggle.onclick=()=>{menu.hidden=!menu.hidden;toggle.setAttribute('aria-expanded',String(!menu.hidden));};
standardChoice.onclick=()=>{close();standard.click();};layerChoice.onclick=()=>{close();layered.click();};
document.addEventListener('click',e=>{if(!group.contains(e.target))close();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
layered.setAttribute('aria-hidden','true');layered.tabIndex=-1;layered.classList.add('aht-export-original-layer');
layered.style.position='absolute';layered.style.width='1px';layered.style.height='1px';layered.style.overflow='hidden';layered.style.clipPath='inset(50%)';
new MutationObserver(sync).observe(layered,{attributes:true,attributeFilter:['hidden','style','disabled']});sync();
})();


(function(){
'use strict';
const standard=document.getElementById('pdfBtn'),save=document.getElementById('saveBtn'),section=document.getElementById('exportSection');
if(!standard||!save||!section)return;
let captured=null,busy=false;
window.AHTNamedExport={capture(name,blob){if(!captured||!/\.(pdf|json)$/i.test(name))return false;captured.push({name,blob});return true;}};
const discipline=Object.entries({cctv:'CCTV',device_locations:'Device Locations',access:'Access Control',shades:'Shades & Drapery',pir_tool:'Lighting Keypads PIR',wifi:'Wi-Fi Heat Map'}).find(([k])=>location.pathname.toLowerCase().includes(k))?.[1]||'Drawing';
const openRevision=document.createElement('button');openRevision.type='button';openRevision.className='full';openRevision.textContent='Open Saved Drawing Revision…';const planAnchor=document.getElementById('chooseBtn')||document.getElementById('openBtn');if(planAnchor)planAnchor.after(openRevision);else section.prepend(openRevision);
openRevision.onclick=()=>{try{if(typeof parent.AHTProjectDocumentPicker?.openRevisionForEditor!=='function')throw Error('Open this tool through the dashboard.');parent.AHTProjectDocumentPicker.openRevisionForEditor(window,discipline);}catch(e){alert(e.message);}};
window.AHTRememberOpenedRevision=info=>{try{const prior=read();const suffix=info.revision.match(/_(\d{2}[A-Z]{3}\d{2})_([^_]+)$/i);if(suffix)write({...prior,name:info.revision.slice(0,suffix.index),rev:suffix[2],dest:'sharepoint'});}catch(_){}};
const clean=s=>String(s||'').trim().replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/[. ]+$/,'');
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
const stamp=s=>{const a=s.split('-');return a.length===3?a[2]+['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][Number(a[1])-1]+a[0].slice(-2):'';};
const source=()=>window.AHTSourceDrawing?.()?.name||document.getElementById('fileName')?.textContent?.trim()||document.getElementById('fileLabel')?.textContent?.trim()||'';
const sharepointAvailable=()=>{try{return typeof parent.AHTProjectDocumentPicker?.saveForEditor==='function';}catch(_){return false;}};
const suggestion=()=>{let name=source().replace(/\.pdf$/i,'').replace(/\s*\(marked up\)\s*$/i,'').replace(/\s+-\s+(?:CCTV|Wi-Fi Heat Map|KP-PIR|Device Locations|Access Control|Shades & Drapery)(?:\s+-\s+.*)?$/i,'').replace(/\.(?:jpg|jpeg|png)$/i,'');const m=name.match(/\b\d{3,5}[\s_-]+[A-Za-z]+/);return clean((m?m[0]:name||'Drawing').replace(/[\s-]+/g,'_')+'_'+discipline.replace(/[ &]+/g,'_'));};
const project=()=>source().match(/\b\d{3,5}[\s_-]+[A-Za-z]+/i)?.[0]?.replace(/[\s-]+/g,'_')||source().replace(/\.pdf$/i,'').replace(/^no (file|pdf|plan).*$/i,'')||'Drawing';
const key=()=> 'aht:named-export:v1:'+discipline+':'+project().toLowerCase();
function read(){try{return JSON.parse(localStorage.getItem(key())||'{}');}catch(_){return {};}}
function write(x){try{localStorage.setItem(key(),JSON.stringify(x));}catch(_){}}
const crcTable=Uint32Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=(i&1)?(0xedb88320^(i>>>1)):(i>>>1);return i>>>0;});
function crc32(a){let c=0xffffffff;for(const n of a)c=crcTable[(c^n)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
async function zip(files){const enc=new TextEncoder(),parts=[],central=[];let offset=0,cs=0;
for(const f of files){const n=enc.encode(f.name),a=new Uint8Array(await f.blob.arrayBuffer()),crc=crc32(a);if(a.length>0xffffffff||offset+a.length>0xffffffff||n.length>65535)throw Error('ZIP is too large; use separate files.');
const h=new Uint8Array(30+n.length),v=new DataView(h.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,0x21,true);v.setUint32(14,crc,true);v.setUint32(18,a.length,true);v.setUint32(22,a.length,true);v.setUint16(26,n.length,true);h.set(n,30);
const c=new Uint8Array(46+n.length),w=new DataView(c.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(14,0x21,true);w.setUint32(16,crc,true);w.setUint32(20,a.length,true);w.setUint32(24,a.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);c.set(n,46);
parts.push(h,a);central.push(c);offset+=h.length+a.length;cs+=c.length;}
const end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,cs,true);v.setUint32(16,offset,true);return new Blob([...parts,...central,end],{type:'application/zip'});}
const btn=document.createElement('button');btn.type='button';btn.className='primary full';btn.textContent='Save Drawing Revision…';btn.id='ahtSaveDrawingRevision';section.querySelector('.aht-shared-export')?.before(btn);if(!btn.isConnected)section.prepend(btn);
const d=document.createElement('dialog');d.className='aht-named-export-dialog';
d.setAttribute('aria-labelledby','aneTitle');
const style=document.createElement('style');
style.textContent=`
dialog.aht-named-export-dialog{width:min(680px,calc(100vw - 24px));max-width:680px;max-height:88vh;margin:auto;padding:0;border:1px solid #a3bfd0;border-radius:13px;background:#fff;color:#1d3449;box-shadow:0 20px 66px rgba(16,42,66,.30);font:13px/1.45 Arial,Helvetica,sans-serif;overflow:hidden;}
dialog.aht-named-export-dialog::backdrop{background:rgba(14,32,47,.60)}
.aht-named-export-dialog *{box-sizing:border-box}
.aht-named-export-dialog .ane-panel{display:flex;flex-direction:column;max-height:88vh;margin:0}
.aht-named-export-dialog .ane-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;background:#eaf3f9;padding:19px 22px 14px;border-bottom:1px solid #c5dbe9}
.aht-named-export-dialog .ane-head h2{font:700 19px/1.3 Arial,Helvetica,sans-serif;text-transform:none;letter-spacing:0;color:#173b59;margin:0 0 5px}
.aht-named-export-dialog .ane-head p{margin:0;color:#435f76;font-size:12px}
.aht-named-export-dialog .ane-body{overflow:auto;min-height:0;padding:19px 22px;display:grid;gap:17px}
.aht-named-export-dialog .ane-field{display:flex;flex-direction:column;gap:6px;min-width:0;margin:0;font-size:12px;font-weight:700;color:#315b78}
.aht-named-export-dialog input:not([type=checkbox]),.aht-named-export-dialog select{display:block;width:100%;height:40px;min-height:40px;max-height:none;border:1px solid #b9ccd9;border-radius:6px;padding:8px 11px;background:white;color:#173b59;font:13px/1.3 Arial,Helvetica,sans-serif;margin:0;box-shadow:none}
.aht-named-export-dialog select{appearance:auto}
.aht-named-export-dialog input:focus-visible,.aht-named-export-dialog select:focus-visible,.aht-named-export-dialog button:focus-visible,.aht-named-export-dialog a:focus-visible{outline:2px solid #1e679e;outline-offset:2px}
.aht-named-export-dialog .ane-fields{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;align-items:end;gap:10px}
.aht-named-export-dialog .ane-section-title{display:block;font-weight:700;font-size:12px;color:#315b78;margin:0 0 8px}
.aht-named-export-dialog .ane-choice-list{border:1px solid #cbdde8;border-radius:8px;overflow:hidden}
.aht-named-export-dialog .ane-choice{display:flex;align-items:center;gap:12px;min-height:52px;padding:10px 13px;margin:0;color:#173b59;font-size:13px;font-weight:600;background:white;cursor:pointer}
.aht-named-export-dialog .ane-choice + .ane-choice{border-top:1px solid #e0eaf0}
.aht-named-export-dialog .ane-choice:has(input:checked){background:#f4f9fc}
.aht-named-export-dialog .ane-choice input[type=checkbox]{width:17px;height:17px;min-width:17px;accent-color:#1e679e;margin:0}
.aht-named-export-dialog .ane-choice small{display:block;font-weight:400;font-size:11px;color:#5b7082;margin-top:2px}
.aht-named-export-dialog .ane-preview{background:#f0f6fa;border:1px solid #d1e2ec;border-radius:8px;padding:12px 14px}
.aht-named-export-dialog #anePreview{font:12px/1.65 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre-wrap;overflow-wrap:anywhere;color:#173b59;background:none;border:0;margin:0;padding:0}
.aht-named-export-dialog .ane-help{font-size:11px;color:#5b7082;line-height:1.55;margin:0}
.aht-named-export-dialog .ane-footer{display:flex;justify-content:space-between;align-items:center;gap:12px;background:#f6fafc;border-top:1px solid #cbdde8;padding:12px 20px}
.aht-named-export-dialog .ane-footer p{font-size:12px;color:#315b78;margin:0;flex:1;min-width:0;overflow-wrap:anywhere}
.aht-named-export-dialog .ane-actions{display:flex;gap:8px;flex-shrink:0}
.aht-named-export-dialog button{font:13px/1.3 Arial,Helvetica,sans-serif;min-height:40px;padding:9px 13px;border:1px solid #a3c0d2;border-radius:7px;background:#fff;color:#173b59;cursor:pointer;margin:0;box-shadow:none;white-space:nowrap}
.aht-named-export-dialog button.ane-primary{background:#1c6399;color:#fff;border-color:#1c6399;font-weight:700}
.aht-named-export-dialog button:disabled{opacity:.5;cursor:wait}
.aht-named-export-dialog button.ane-x{background:transparent;border:0;min-height:26px;min-width:26px;padding:0 3px;font-size:24px;line-height:1;color:#456478}
.aht-named-export-dialog #aneLinks{display:grid;gap:8px}
.aht-named-export-dialog #aneLinks:empty{display:none}
.aht-named-export-dialog #aneLinks a{font-size:13px;min-height:40px;background:#f7fbff;padding:11px 13px!important}
@media(max-width:520px){dialog.aht-named-export-dialog{width:calc(100vw - 12px);max-height:94vh}.aht-named-export-dialog .ane-panel{max-height:94vh}.aht-named-export-dialog .ane-head,.aht-named-export-dialog .ane-body{padding:14px}.aht-named-export-dialog .ane-footer{flex-direction:column;align-items:stretch;padding:12px 14px}.aht-named-export-dialog .ane-actions{justify-content:flex-end}.aht-named-export-dialog .ane-fields{grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto;gap:6px}}
`;
document.head.append(style);
d.innerHTML='<div class="ane-panel"><header class="ane-head"><div><h2 id="aneTitle">Save &amp; Export</h2><p>Name and save matching drawing revisions and editable work.</p></div><button type="button" class="ane-x" id="aneX" aria-label="Close">×</button></header><div class="ane-body"><label class="ane-field">Base file name<input id="aneName" type="text"></label><div class="ane-fields"><label class="ane-field">Date<input type="date" id="aneDate"></label><label class="ane-field">Revision<input type="text" id="aneRev" placeholder="V1"></label><button type="button" id="aneNext" title="Increment revision">+1</button></div><div><span class="ane-section-title">Files to include</span><div class="ane-choice-list"><label class="ane-choice"><input type="checkbox" id="anePdf" checked><span>Standard marked-up PDF<small>Drawing ready to view or share.</small></span></label><label class="ane-choice"><input type="checkbox" id="aneJson" checked><span>Editable work (JSON)<small>Reload your markups and settings in the tool.</small></span></label></div></div><div class="ane-choice-list"><label class="ane-choice"><input type="checkbox" id="aneClean" checked><span>Original clean PDF<small>Exact source drawing used for this editable work.</small></span></label></div><label class="ane-field">Save destination<select id="aneDest"><option value="sharepoint">SharePoint revision folder</option><option value="local">My computer</option><option value="both">SharePoint and my computer</option></select></label><label class="ane-field" id="aneFormatField">Packaging<select id="aneFormat"><option value="separate">Separate files</option><option value="zip">Combined ZIP package</option></select></label><div class="ane-preview"><span class="ane-section-title">File preview</span><pre id="anePreview"></pre></div><div id="aneLinks"></div><p class="ane-help">SharePoint creates a new revision folder without replacing existing files. Choose an internal folder for editable work. Local downloads use your browser’s folder settings. Layered PDF remains in the private export menu.</p></div><footer class="ane-footer"><p id="aneStatus" role="status"></p><div class="ane-actions"><button type="button" id="aneCancel">Cancel</button><button type="button" class="ane-primary" id="aneGo">Generate files</button></div></footer></div>';
document.body.append(d);const $=id=>d.querySelector('#ane'+id),fields=['Name','Date','Rev','Pdf','Json','Clean','Dest','Format'];
const stem=()=>[clean($('Name').value),stamp($('Date').value),clean($('Rev').value)].filter(Boolean).join('_');
function preview(){const n=stem(),dest=$('Dest').value;$('FormatField').hidden=dest==='sharepoint';$('FormatField').style.display=dest==='sharepoint'?'none':'flex';$('Preview').textContent=[dest!=='local'?'SharePoint folder: '+n:null,dest!=='sharepoint'&&$('Format').value==='zip'?n+'.zip contains:':null,$('Pdf').checked?n+'.pdf':null,$('Json').checked?n+'.json':null,$('Clean').checked?n+'_Clean.pdf':null].filter(Boolean).join('\n');$('Go').disabled=busy||!clean($('Name').value)||!($('Pdf').checked||$('Json').checked||$('Clean').checked);$('Go').textContent=dest==='local'?'Generate files':'Choose SharePoint folder';}
let urls=[];function clearLinks(){urls.forEach(u=>URL.revokeObjectURL(u));urls=[];$('Links').replaceChildren();}
fields.forEach(id=>$(id).addEventListener('input',()=>{clearLinks();$('Status').textContent='';preview();}));$('Next').onclick=()=>{const m=$('Rev').value.match(/^(.*?)(\d+)$/);$('Rev').value=m?m[1]+(Number(m[2])+1):'V1';clearLinks();preview();};
btn.onclick=()=>{if(busy)return;clearLinks();const pref=read();$('Name').value=pref.name||suggestion();$('Date').value=today();$('Rev').value=pref.rev||'V1';$('Pdf').checked=pref.pdf!==false;$('Json').checked=pref.json!==false;$('Clean').checked=pref.clean!==false;$('Dest').value=sharepointAvailable()?(pref.dest||'sharepoint'):'local';for(const opt of $('Dest').options)opt.disabled=opt.value!=='local'&&!sharepointAvailable();$('Format').value=pref.format||'separate';$('Status').textContent='';preview();d.showModal();};
$('Cancel').onclick=$('X').onclick=()=>{if(!busy)d.close();};d.addEventListener('cancel',e=>{if(busy)e.preventDefault();});d.addEventListener('close',clearLinks);
$('Go').onclick=async()=>{if(busy||$('Go').disabled)return;busy=true;preview();$('Cancel').disabled=true;$('X').disabled=true;fields.forEach(id=>$(id).disabled=true);$('Next').disabled=true;clearLinks();const n=stem(),wantPdf=$('Pdf').checked,wantJson=$('Json').checked,format=$('Format').value,wantClean=$('Clean').checked,dest=$('Dest').value;
try{$('Status').textContent='Generating selected files…';const original=window.AHTSourceDrawing?.();if(!original)throw Error('Open a source drawing first.');captured=[];
if(wantPdf){await standard.onclick.call(standard);if(!captured.some(f=>/\.pdf$/i.test(f.name)))throw Error('PDF export did not complete. Check the open drawing and export confirmations.');}
if(wantJson){await save.onclick.call(save);if(!captured.some(f=>/\.json$/i.test(f.name)))throw Error('JSON export did not complete.');}
let files=captured.map(f=>({name:n+(/\.pdf$/i.test(f.name)?'.pdf':'.json'),blob:f.blob,kind:/\.pdf$/i.test(f.name)?'marked-up':'editable'}));captured=null;if(wantClean)files.push({name:n+'_Clean.pdf',blob:original.blob,kind:'source'});
write({name:$('Name').value,rev:$('Rev').value,pdf:wantPdf,json:wantJson,clean:wantClean,dest,format});
let result=null;
if(dest!=='local'){
 if(!sharepointAvailable())throw Error('SharePoint connection unavailable. Choose My computer.');
 $('Status').textContent='Choose the authorized SharePoint destination in the dashboard.';
 result=await parent.AHTProjectDocumentPicker.saveForEditor(window,{stem:n,tool:discipline,sourceName:original.name,files});
 if(result?.ok){$('Status').textContent='Saved to SharePoint: '+result.folderName;if(result.webUrl){const link=document.createElement('a');link.href=result.webUrl;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Open saved SharePoint folder';$('Links').append(link);}if(dest==='sharepoint')return;}
 else $('Status').textContent=result?.message||'SharePoint save cancelled. Local copies are available below.';
}
if(format==='zip')files=[{name:n+'.zip',blob:await zip(files)}];
for(const f of files){const a=document.createElement('a');a.href=URL.createObjectURL(f.blob);urls.push(a.href);a.download=f.name;a.textContent='Save '+f.name;a.style.cssText='display:block;color:#155b95;overflow-wrap:anywhere;padding:8px;border:1px solid #a5bad0;border-radius:6px';$('Links').append(a);}
if(dest==='local')$('Status').textContent='Files ready. Click each Save link to download. Confirm the files before closing.';else if(result?.ok)$('Status').textContent+=' — local copies ready.';
}catch(e){$('Status').textContent=e.message||String(e);}finally{captured=null;busy=false;fields.forEach(id=>$(id).disabled=false);$('Next').disabled=false;$('Cancel').disabled=false;$('X').disabled=false;preview();}};
})();

/* Shared file workflow organization. Move live elements, never clone handlers. */
(function(){
'use strict';
function run(){
const $=id=>document.getElementById(id),plan=$('planSection')||$('openSection'),exp=$('exportSection'),local=$('chooseBtn')||$('openBtn'),load=$('loadBtn'),save=$('ahtSaveDrawingRevision');
if(!plan||!exp||!local||!load||!save||$('ahtFileOpenGroups'))return;
const head=plan.querySelector('.step-heading h2')||plan.querySelector('h2');if(head)head.textContent=plan.id==='openSection'?'1 · New / Open':'New / Open';
const share=$('ahtOpenProjectPdf'),revision=[...plan.querySelectorAll('button')].find(b=>b.textContent.trim()==='Open Saved Drawing Revision…');
const advanced=[...plan.querySelectorAll('button')].filter(b=>['Align Markups to Drawing','Design Comparison'].includes(b.textContent.trim()));
const groups=document.createElement('div');groups.id='ahtFileOpenGroups';const group=(title)=>{const div=document.createElement('div');div.className='aht-file-group';const label=document.createElement('div');label.className='aht-file-label';label.textContent=title;div.append(label);groups.append(div);return div;};
local.before(groups);
const fresh=group('Start a new drawing');local.textContent='Choose Local PDF…';fresh.append(local);if(share){share.textContent='Choose SharePoint PDF…';fresh.append(share);}
const resume=group('Continue existing work');if(revision)resume.append(revision);load.textContent='Load Editable Work (JSON)…';resume.append(load);
const current=group('Current drawing');const file=$('fileName')||$('fileLabel');if(file)current.append(file);const page=$('pageRow');if(page)current.append(page);
if(advanced.length){const fold=document.createElement('details');fold.className='aht-file-advanced';const summary=document.createElement('summary');summary.textContent='Advanced drawing tools';fold.append(summary);for(const b of advanced)fold.append(b);plan.append(fold);}
const oldSource=plan.querySelector('.aht-source-switch');if(oldSource&&!oldSource.children.length)oldSource.remove();
const exportHead=exp.querySelector('.step-heading h2')||exp.querySelector('h2');if(exportHead){exportHead.textContent=exportHead.textContent.replace(/Save\s*[&/]\s*Export|^Export$/i,'Save / Export');}
save.classList.add('aht-save-revision');const quick=exp.querySelector('.aht-shared-export');if(quick){const label=document.createElement('div');label.className='aht-file-label';label.textContent='Quick exports';quick.before(label);}
function labelButton(b,label){const n=b.querySelector('b,strong');if(!n)return;const span=b.querySelector('span');if(span)span.textContent=label;else{for(const node of [...b.childNodes])if(node.nodeType===3)node.remove();b.append(document.createTextNode(label));}}

// Keep the workflow card separate from the pinned editing controls in every editor.
function standardizeWorkflowCard(nav){
 const grid=nav.querySelector('.aht-workflow-grid,.aht-guided-grid,.grid,.steps');
 const heading=nav.querySelector('.aht-workflow-kicker,.aht-guided-overline')||[...nav.children].find(el=>el.matches('b,strong'));
 if(!grid||!heading)return;
 heading.textContent='YOUR DRAWING WORKFLOW — JUMP TO ANY STEP';
 heading.classList.add('aht-unified-workflow-heading');
 let note=nav.querySelector('.aht-workflow-helper,#ahtGuidedNext,#ahtGuidedNote,.aht-unified-workflow-note');
 if(nav.id==='ahtGuided'||nav.id==='workflow'){
   let card=nav.querySelector('.aht-unified-workflow-card');
   if(!card){card=document.createElement('div');card.className='aht-unified-workflow-card';nav.insertBefore(card,heading);card.append(heading,grid);if(note)card.append(note);}
   if(!note){note=document.createElement('div');note.textContent='Select a step to jump there. All sections stay available while scrolling.';card.append(note);}
 }else nav.classList.add('aht-unified-workflow-card');
 if(note)note.classList.add('aht-unified-workflow-note');
}
function navs(){const nav=$('ahtWorkflowNav')||$('ahtGuidedSteps')||$('ahtGuided')||$('workflow');if(!nav)return;standardizeWorkflowCard(nav);const buttons=[...nav.querySelectorAll('button[data-aht-jump],button[data-target],button[data-to],button[data-step],.aht-guided-link')];const first=buttons[0],last=buttons.at(-1);if(first)labelButton(first,'New / Open');if(last){labelButton(last,'Save / Export');}
const sticky=$('ahtStickyControls')||$('ahtStickyWorkflowStack')||$('ahtGuided')||$('workflow');const sidebar=$('sidebar');if(!sticky||!sidebar)return;const sync=()=>{const h=Math.ceil(sticky.getBoundingClientRect().height);sidebar.style.setProperty('--aht-file-sticky-height',h+8+'px');};sync();if(typeof ResizeObserver==='function')new ResizeObserver(sync).observe(sticky);}
navs();requestAnimationFrame(navs);
const style=document.createElement('style');style.textContent=
'#ahtFileOpenGroups{display:grid;gap:10px;margin:8px 0;min-width:0}'+
'#ahtFileOpenGroups .aht-file-group{display:grid;gap:6px;padding:9px;border:1px solid #cbdde8;border-radius:7px;background:#f7fafc;min-width:0}'+
'.aht-file-label{font:700 10px/1.4 Arial,sans-serif;letter-spacing:.035em;text-transform:uppercase;color:#315b78;margin:2px 0 4px}'+
'#ahtFileOpenGroups button,.aht-file-advanced button{width:100%!important;min-height:34px!important;height:auto!important;white-space:normal!important;line-height:1.25!important;padding:7px 8px!important;margin:0!important;border:1px solid #abc5d9!important;background:#fff!important;color:#205c82!important;border-radius:6px!important;font-size:11px!important;font-weight:650!important}'+
'#ahtFileOpenGroups #fileName,#ahtFileOpenGroups #fileLabel{overflow-wrap:anywhere;margin:0!important}'+
'.aht-file-advanced{border:1px solid #cbdde8;border-radius:7px;padding:8px;margin-top:8px;background:#f7fafc}.aht-file-advanced summary{cursor:pointer;color:#315b78;font-weight:650;font-size:11px}.aht-file-advanced button{margin-top:6px!important}'+
'#sidebar #ahtSaveDrawingRevision{border:1px solid #28865b!important;color:#23764e!important;background:#fff!important;box-shadow:none!important;outline-color:#28865b!important}'+
'#sidebar #ahtSaveDrawingRevision:hover{background:#eaf6ef!important;border-color:#28865b!important}'+
'#sidebar #ahtSaveDrawingRevision{min-height:38px;white-space:normal;font-weight:700}'+
'#sidebar #ahtEditingToolbar,#sidebar .aht-quick-actions,#sidebar #workflow .edit-controls{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:6px!important;align-items:stretch!important}'+
'#sidebar .edit-history-bar{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:6px!important;grid-column:1/-1;margin:6px 0 0!important}'+
'#sidebar .aht-quick-actions .edit-history-bar{margin:0!important}'+
'#sidebar #selectBtn,#sidebar #undoBtn,#sidebar #redoBtn{box-sizing:border-box!important;min-width:0!important;width:100%!important;min-height:32px!important;height:32px!important;margin:0!important;padding:5px 4px!important;font-size:11px!important;line-height:1.2!important;white-space:normal!important;overflow:visible!important;border-radius:5px!important;align-self:stretch}'+
'#sidebar #selectBtn{grid-column:1/-1!important;display:block!important;font-weight:800!important;border:1px solid #21776e!important;background:#edf8f5!important;color:#14665c!important}'+
'#sidebar #selectBtn.on,#sidebar #selectBtn.active{background:#21776e!important;color:#fff!important;border-color:#21776e!important}'+
'#sidebar #undoBtn,#sidebar #redoBtn{font-weight:700!important;border:1px solid #a9c2d5!important;background:#f4f8fb!important;color:#244d70!important}'+
'#sidebar #undoBtn:not(:disabled):hover,#sidebar #redoBtn:not(:disabled):hover{background:#e6f1f8!important}'+
'#sidebar #undoBtn:disabled,#sidebar #redoBtn:disabled{opacity:.45!important;cursor:default!important}'+
'#sidebar #ahtStickyControls,#sidebar #ahtStickyWorkflowStack,#sidebar #ahtGuided,#sidebar #workflow{overflow:visible!important;max-height:none!important;flex-shrink:0}'+
'#sidebar .workflow-step,#sidebar .aht-step-block,#sidebar #openSection,#sidebar #placeSection,#sidebar #adjustSection,#sidebar #wallsSection,#sidebar #reviewSection,#sidebar #drawingKeySection,#sidebar #exportSection{scroll-margin-top:var(--aht-file-sticky-height,260px)!important}'+
'#sidebar #ahtGuided{box-sizing:border-box!important;background:#fff!important;border:0!important;border-bottom:1px solid #cedce9!important;border-radius:0!important;margin:0 -13px 6px!important;padding:8px 13px 7px!important;box-shadow:0 3px 8px rgba(32,57,81,.07)!important}'+
'#sidebar #workflow{box-sizing:border-box!important;background:#fff!important;border:0!important;border-bottom:1px solid #cedce9!important;border-radius:0!important;margin:0 0 6px!important;padding:8px 0 7px!important;box-shadow:0 3px 8px rgba(32,57,81,.07)!important}'+
'#sidebar .aht-unified-workflow-card,#sidebar #ahtGuidedSteps.aht-unified-workflow-card,#sidebar #ahtWorkflowNav.aht-unified-workflow-card{box-sizing:border-box!important;width:100%!important;min-width:0!important;margin:0!important;padding:9px 9px 8px!important;border:1px solid #bdd3e7!important;border-radius:8px!important;background:#f4f8fd!important;box-shadow:none!important}'+
'#sidebar .aht-unified-workflow-card .aht-unified-workflow-heading{display:block!important;font-family:inherit!important;color:#164b76!important;font-weight:850!important;letter-spacing:.08em!important;font-size:10px!important;line-height:1.3!important;text-transform:uppercase!important;margin:0 0 8px!important;padding:0!important}'+
'#sidebar .aht-unified-workflow-card .aht-unified-workflow-note{display:block!important;font-family:inherit!important;font-size:10.5px!important;color:#45647e!important;line-height:1.3!important;margin:7px 0 0!important;padding:0!important}'+
'#sidebar .aht-unified-workflow-card .steps{margin:0!important}'+
'#sidebar #ahtGuided .aht-quick-actions,#sidebar #workflow .edit-controls{margin-top:7px!important}'+
'#sidebar :is(#ahtWorkflowNav .aht-workflow-grid,#ahtGuidedSteps .aht-guided-grid,#ahtGuided .grid,#workflow .steps){display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;grid-auto-rows:38px!important;gap:5px!important;align-items:stretch!important}'+
'#sidebar :is(#ahtWorkflowNav .aht-workflow-grid,#ahtGuidedSteps .aht-guided-grid,#ahtGuided .grid,#workflow .steps)>button{box-sizing:border-box!important;display:block!important;width:100%!important;min-width:0!important;height:38px!important;min-height:38px!important;max-height:38px!important;grid-column:auto!important;margin:0!important;padding:1px 3px!important;border:1px solid #bbd2e3!important;border-radius:5px!important;background:#fff!important;color:#244d70!important;font-family:inherit!important;font-size:10px!important;font-weight:650!important;line-height:11px!important;text-align:center!important;white-space:normal!important;overflow-wrap:normal!important;box-shadow:none!important;outline:none}'+
'#sidebar :is(#ahtWorkflowNav .aht-workflow-grid,#ahtGuidedSteps .aht-guided-grid,#ahtGuided .grid,#workflow .steps)>button>:is(b,strong){display:block!important;font-size:10px!important;line-height:11px!important;font-weight:750!important;margin:0!important;padding:0!important;color:inherit!important}'+
'#sidebar :is(#ahtWorkflowNav .aht-workflow-grid,#ahtGuidedSteps .aht-guided-grid,#ahtGuided .grid,#workflow .steps)>button>span{display:block!important;font-size:inherit!important;line-height:inherit!important;margin:0!important}'+
'#sidebar :is(#ahtWorkflowNav .aht-workflow-grid,#ahtGuidedSteps .aht-guided-grid,#ahtGuided .grid,#workflow .steps)>button:hover{background:#eaf3fb!important;border-color:#8eafcd!important}'+
'#sidebar :is(#ahtWorkflowNav .aht-workflow-grid,#ahtGuidedSteps .aht-guided-grid,#ahtGuided .grid,#workflow .steps)>button:is([aria-current=step],.active){background:#dceeff!important;border-color:#2879b5!important;color:#104b7b!important;box-shadow:inset 0 0 0 1px #2879b5!important}'+
'#sidebar :is(#ahtWorkflowNav .aht-workflow-grid,#ahtGuidedSteps .aht-guided-grid,#ahtGuided .grid,#workflow .steps)>button:focus-visible{outline:2px solid #1475ba!important;outline-offset:1px!important}';
document.head.append(style);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run,{once:true});else run();
})();
