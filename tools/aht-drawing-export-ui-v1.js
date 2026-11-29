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
const clean=s=>String(s||'').trim().replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/[. ]+$/,'');
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
const stamp=s=>{const a=s.split('-');return a.length===3?a[2]+['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][Number(a[1])-1]+a[0].slice(-2):'';};
const source=()=>document.getElementById('fileName')?.textContent?.trim()||document.getElementById('fileLabel')?.textContent?.trim()||'';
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
const btn=document.createElement('button');btn.type='button';btn.className='primary full';btn.textContent='Save & Export…';section.querySelector('.aht-shared-export')?.before(btn);if(!btn.isConnected)section.prepend(btn);
const d=document.createElement('dialog');d.style.cssText='width:min(480px,92vw);max-height:90vh;overflow:auto;padding:20px;border:1px solid #7890a8;border-radius:12px;background:#fff;color:#16334d;box-shadow:0 12px 50px #0005;';
d.innerHTML='<h2 style="margin:0 0 12px">Save & Export</h2><p style="font-size:12px">Name the matching drawing and editable work once.</p><label>Base file name<input id="aneName" style="width:100%;box-sizing:border-box"></label><div style="display:flex;gap:8px;margin-top:8px"><label style="flex:1">Date<input type="date" id="aneDate" style="width:100%"></label><label style="flex:1">Revision<input id="aneRev" style="width:100%" placeholder="V1"></label><button type="button" id="aneNext" style="align-self:end">+1</button></div><div style="margin-top:12px"><label style="display:block"><input type="checkbox" id="anePdf" checked> Standard marked-up PDF</label><label style="display:block"><input type="checkbox" id="aneJson" checked> Editable work (JSON)</label></div><label style="display:block;margin-top:12px">Packaging<select id="aneFormat" style="width:100%"><option value="separate">Separate files</option><option value="zip">ZIP package</option></select></label><p style="font-size:12px">Your browser controls the download folder. Safari: Settings → General → File download location → Ask for each download. Layered PDF is available in the existing private export menu.</p><pre id="anePreview" style="white-space:pre-wrap;overflow-wrap:anywhere;background:#eef4fa;padding:10px;border-radius:6px;font-size:12px"></pre><p id="aneStatus" role="status" style="font-size:12px"></p><div id="aneLinks" style="display:grid;gap:6px"></div><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px"><button type="button" id="aneCancel">Close</button><button type="button" class="primary" id="aneGo">Generate files</button></div>';
document.body.append(d);const $=id=>d.querySelector('#ane'+id),fields=['Name','Date','Rev','Pdf','Json','Format'];
const stem=()=>[clean($('Name').value),stamp($('Date').value),clean($('Rev').value)].filter(Boolean).join('_');
function preview(){const n=stem();$('Preview').textContent=[$('Format').value==='zip'?n+'.zip contains:':null,$('Pdf').checked?n+'.pdf':null,$('Json').checked?n+'.json':null].filter(Boolean).join('\n');$('Go').disabled=busy||!clean($('Name').value)||!($('Pdf').checked||$('Json').checked);}
let urls=[];function clearLinks(){urls.forEach(u=>URL.revokeObjectURL(u));urls=[];$('Links').replaceChildren();}
fields.forEach(id=>$(id).addEventListener('input',()=>{clearLinks();$('Status').textContent='';preview();}));$('Next').onclick=()=>{const m=$('Rev').value.match(/^(.*?)(\d+)$/);$('Rev').value=m?m[1]+(Number(m[2])+1):'V1';clearLinks();preview();};
btn.onclick=()=>{if(busy)return;clearLinks();const pref=read();$('Name').value=pref.name||clean(project()+'_'+discipline.replaceAll(' ','_'));$('Date').value=today();$('Rev').value=pref.rev||'V1';$('Pdf').checked=pref.pdf!==false;$('Json').checked=pref.json!==false;$('Format').value=pref.format||'separate';$('Status').textContent='';preview();d.showModal();};
$('Cancel').onclick=()=>{if(!busy)d.close();};d.addEventListener('cancel',e=>{if(busy)e.preventDefault();});d.addEventListener('close',clearLinks);
$('Go').onclick=async()=>{if(busy||$('Go').disabled)return;busy=true;preview();$('Cancel').disabled=true;fields.forEach(id=>$(id).disabled=true);$('Next').disabled=true;clearLinks();const n=stem(),wantPdf=$('Pdf').checked,wantJson=$('Json').checked,format=$('Format').value;
try{$('Status').textContent='Generating selected files…';captured=[];
if(wantPdf){await standard.onclick.call(standard);if(!captured.some(f=>/\.pdf$/i.test(f.name)))throw Error('PDF export did not complete. Check the open drawing and export confirmations.');}
if(wantJson){await save.onclick.call(save);if(!captured.some(f=>/\.json$/i.test(f.name)))throw Error('JSON export did not complete.');}
let files=captured.map(f=>({name:n+(/\.pdf$/i.test(f.name)?'.pdf':'.json'),blob:f.blob}));captured=null;if(format==='zip')files=[{name:n+'.zip',blob:await zip(files)}];
write({name:$('Name').value,rev:$('Rev').value,pdf:wantPdf,json:wantJson,format});
for(const f of files){const a=document.createElement('a');a.href=URL.createObjectURL(f.blob);urls.push(a.href);a.download=f.name;a.textContent='Save '+f.name;a.style.cssText='display:block;color:#155b95;overflow-wrap:anywhere;padding:8px;border:1px solid #a5bad0;border-radius:6px';$('Links').append(a);}
$('Status').textContent='Files ready. Click each Save link to download with the chosen name and your browser’s folder settings. Confirm the files before closing.';
}catch(e){$('Status').textContent=e.message||String(e);}finally{captured=null;busy=false;fields.forEach(id=>$(id).disabled=false);$('Next').disabled=false;$('Cancel').disabled=false;preview();}};
})();
