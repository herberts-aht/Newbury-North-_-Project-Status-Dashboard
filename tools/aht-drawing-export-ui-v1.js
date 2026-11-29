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
