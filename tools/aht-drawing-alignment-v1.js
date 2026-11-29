/* Owner-only alignment: translation in native plan points, with reversible preview. */
(function(){
'use strict';
async function authorized(interactive=false){try{const a=window.parent!==window?window.parent.AHTLayeredPdfAccess:null;return !!(a?.eligible?.()&&await a.check({interactive}));}catch(_){return false;}}
function install(api){
 const anchor=document.getElementById(api.anchor);if(!anchor)return;
 try{if(window.parent===window||!window.parent.AHTLayeredPdfAccess?.eligible?.())return;}catch(_){return;}
 const button=document.createElement('button');button.type='button';button.textContent='Align Markups to Drawing';button.style.cssText='width:100%;margin-top:6px';anchor.insertAdjacentElement('afterend',button);
 button.onclick=async()=>{
 if(!api.ready()){api.status('Open a PDF first.');return;}
 if(!await authorized()&&!await authorized(true)){api.status('System Owner verification required.');return;}
 if(!api.count()){api.status('Load or place markups first.');return;}
 const original=api.capture(),page=api.page();
 const dialog=document.createElement('dialog');dialog.style.cssText='position:fixed;left:12px;top:70px;right:auto;bottom:auto;margin:0;width:300px;max-width:90vw;padding:16px;border:1px solid #9ab3c8;border-radius:9px;background:white;color:#183950;box-shadow:0 6px 25px #0003;z-index:99999;font:13px system-ui';
 dialog.innerHTML='<strong>Align Markups to Drawing</strong><p>Preview offsets in PDF points. Original PDF stays unchanged.</p><label>Scope<select id="alignScope" style="width:100%"><option value="page">Current page</option><option value="all">All pages</option></select></label><p><label>Horizontal offset (right +)<input id="alignX" type="number" step="0.5" value="0" style="width:100%"></label></p><p><label>Vertical offset (down +)<input id="alignY" type="number" step="0.5" value="0" style="width:100%"></label></p><div style="display:flex;gap:6px"><button id="alignReset">Reset</button><button id="alignCancel">Cancel</button><button id="alignApply" style="background:#185fa5;color:white">Apply</button></div><p>Arrow keys in an offset field adjust by 0.5 pt.</p>';
 document.body.append(dialog);
 const q=id=>dialog.querySelector('#'+id);
 let closed=false;
 function restore(){api.restore(original);}
 function preview(){restore();const x=Number(q('alignX').value),y=Number(q('alignY').value);if(!Number.isFinite(x)||!Number.isFinite(y))return;api.move(x,y,q('alignScope').value==='all'?null:page);api.redraw();}
 function finish(apply){if(closed)return;closed=true;restore();if(apply){api.undo();api.move(Number(q('alignX').value)||0,Number(q('alignY').value)||0,q('alignScope').value==='all'?null:page);}api.redraw();dialog.close();dialog.remove();api.status(apply?'Alignment applied. Undo restores original positions.':'Alignment cancelled.');}
 for(const id of ['alignX','alignY','alignScope'])q(id).addEventListener('input',preview);
 q('alignReset').onclick=()=>{q('alignX').value=q('alignY').value='0';preview();};
 q('alignCancel').onclick=()=>finish(false);q('alignApply').onclick=async()=>{if(await authorized())finish(true);else finish(false);};
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false);});
 dialog.showModal();
 };
}
window.AHTDrawingAlignment=Object.freeze({install});
})();