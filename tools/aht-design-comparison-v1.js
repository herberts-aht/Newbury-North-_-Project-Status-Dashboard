/* Private visual comparison. CSS only: never changes marker state or exports. */
(function(){
'use strict';
async function authorized(interactive=false){try{const a=window.parent!==window?window.parent.AHTLayeredPdfAccess:null;return !!(a?.eligible?.()&&await a.check({interactive}));}catch(_){return false;}}
function install(api){
 const anchor=document.getElementById(api.anchor);if(!anchor)return;
 try{if(window.parent===window||!window.parent.AHTLayeredPdfAccess?.eligible?.())return;}catch(_){return;}
 const button=document.createElement('button');button.type='button';button.textContent='Design Comparison';button.style.cssText='width:100%;margin-top:6px';anchor.insertAdjacentElement('afterend',button);
 let panel=null;
 button.onclick=async()=>{
 if(panel){panel.querySelector('[data-close]').click();return;}
 if(!api.ready()){api.status('Open a drawing first.');return;}
 if(!await authorized()&&!await authorized(true)){api.status('System Owner verification required.');return;}
 const view=document.getElementById('viewport');if(!view)return;
 panel=document.createElement('section');panel.style.cssText='border:1px solid #9ab3c8;border-radius:8px;padding:10px;margin-top:8px;background:#f4f9fd;color:#183950;font:12px system-ui';
 panel.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between"><strong>Design Comparison</strong><button type="button" data-close>Close</button></div><p style="margin:6px 0">Temporary on-screen review only.</p><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px"><button type="button" data-mode="pdf">PDF only</button><button type="button" data-mode="both">Both</button><button type="button" data-mode="marks">Markup only</button></div><p><label>PDF opacity <span data-value="pdf">100%</span><input type="range" data-slider="pdf" min="0" max="100" value="100" step="5" style="width:100%"></label></p><p><label>Markup opacity <span data-value="marks">100%</span><input type="range" data-slider="marks" min="0" max="100" value="100" step="5" style="width:100%"></label></p><label style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-contrast> Boost markup contrast</label><p><button type="button" data-toggle style="width:100%">Hide markups</button></p><button type="button" data-reset style="width:100%">Reset comparison</button>';
 button.insertAdjacentElement('afterend',panel);
 const q=s=>panel.querySelector(s),pdf=q('[data-slider="pdf"]'),marks=q('[data-slider="marks"]'),contrast=q('[data-contrast]');
 const style=document.createElement('style');document.head.append(style);
 let lastMarks=100;
 const cssIds=ids=>ids.map(id=>'#viewport #'+id).join(',');
 function update(){
 const p=Number(pdf.value),m=Number(marks.value);
 q('[data-value="pdf"]').textContent=p+'%';q('[data-value="marks"]').textContent=m+'%';
 q('[data-toggle]').textContent=m===0?'Show markups':'Hide markups';
 if(m>0)lastMarks=m;
 style.textContent=cssIds(api.pdfIds)+'{opacity:'+p/100+' !important;}'+cssIds(api.markIds)+'{opacity:'+m/100+' !important;'+(contrast.checked?'filter:saturate(1.8) contrast(1.35) !important;':'')+'}';
 for(const b of panel.querySelectorAll('[data-mode]')){const active=b.dataset.mode==='pdf'?p===100&&m===0:b.dataset.mode==='marks'?p===0&&m===100:p===100&&m===100;b.setAttribute('aria-pressed',String(active));b.style.background=active?'#d5e9f9':'';}
 }
 function reset(){pdf.value=marks.value='100';contrast.checked=false;lastMarks=100;update();}
 function close(){style.remove();panel.remove();panel=null;button.setAttribute('aria-expanded','false');api.status('Design Comparison closed. Normal drawing appearance restored.');}
 for(const b of panel.querySelectorAll('[data-mode]'))b.onclick=()=>{pdf.value=b.dataset.mode==='marks'?'0':'100';marks.value=b.dataset.mode==='pdf'?'0':'100';update();};
 pdf.oninput=marks.oninput=contrast.onchange=update;
 q('[data-toggle]').onclick=()=>{marks.value=Number(marks.value)===0?String(lastMarks):'0';update();};
 q('[data-reset]').onclick=reset;q('[data-close]').onclick=close;
 button.setAttribute('aria-expanded','true');update();
 };
}
window.AHTDesignComparison=Object.freeze({install});
})();