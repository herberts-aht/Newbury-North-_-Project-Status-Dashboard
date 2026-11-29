/* Owner-only alignment: translation in native plan points, with reversible preview. */
(function(){
'use strict';
async function authorized(interactive=false){try{const a=window.parent!==window?window.parent.AHTLayeredPdfAccess:null;return !!(a?.eligible?.()&&await a.check({interactive}));}catch(_){return false;}}
function transformMarker(m,dx,dy,scale,angle,cx,cy){
 const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 const point=(x,y)=>[cx+dx+scale*((x-cx)*c-(y-cy)*s),cy+dy+scale*((x-cx)*s+(y-cy)*c)];
 const vector=(x,y)=>[scale*(x*c-y*s),scale*(x*s+y*c)];
 for(const [x,y] of [['x','y'],['x2','y2'],['lx','ly'],['cx','cy']]){
 if(Number.isFinite(m[x])&&Number.isFinite(m[y]))[m[x],m[y]]=point(m[x],m[y]);}
 for(const k of ['pts','extraTips','points'])if(Array.isArray(m[k]))m[k]=m[k].map(p=>Array.isArray(p)&&p.length>=2?point(p[0],p[1]):p);
 for(const [x,y] of [['tvLabelDx','tvLabelDy'],['labelDx','labelDy']])if(Number.isFinite(m[x])||Number.isFinite(m[y]))[m[x],m[y]]=vector(Number(m[x])||0,Number(m[y])||0);
 if(angle&&Number.isFinite(m.rot))m.rot=((m.rot+angle)%360+360)%360;
}
function install(api){
 const anchor=document.getElementById(api.anchor);if(!anchor)return;
 try{if(window.parent===window||!window.parent.AHTLayeredPdfAccess?.eligible?.())return;}catch(_){return;}
 const button=document.createElement('button');button.type='button';button.textContent='Align Markups to Drawing';button.style.cssText='width:100%;margin-top:6px';anchor.insertAdjacentElement('afterend',button);
 button.onclick=async()=>{
 if(!api.ready()){api.status('Open a PDF first.');return;}
 if(!await authorized()&&!await authorized(true)){api.status('System Owner verification required.');return;}
 if(!api.count()){api.status('Load or place markups first.');return;}
 const original=api.capture(),page=api.page(),opacity=api.opacityElements().map(el=>[el,el.style.opacity]);
 const dialog=document.createElement('dialog');dialog.style.cssText='position:fixed;left:12px;top:70px;right:auto;bottom:auto;margin:0;width:300px;max-width:90vw;padding:16px;border:1px solid #9ab3c8;border-radius:9px;background:white;color:#183950;box-shadow:0 6px 25px #0003;z-index:99999;font:13px system-ui';
 dialog.innerHTML='<strong>Align Markups to Drawing</strong><p>Preview offsets in PDF points. Original PDF stays unchanged. Scale adjusts locations, not symbol or coverage sizes.</p><label>Scope<select id="alignScope" style="width:100%"><option value="page">Current page</option><option value="all">All pages</option></select></label><p><label>Horizontal offset (right +)<input id="alignX" type="number" step="0.5" value="0" style="width:100%"></label></p><p><label>Vertical offset (down +)<input id="alignY" type="number" step="0.5" value="0" style="width:100%"></label></p><p><label>Location scale (%)<input id="alignScale" type="number" min="90" max="110" step="0.1" value="100" style="width:100%"></label></p><p><label>Rotation (clockwise °)<input id="alignRotation" type="number" min="-5" max="5" step="0.1" value="0" style="width:100%"></label></p><p><label>Preview opacity <span id="alignOpacityValue">100%</span><input id="alignOpacity" type="range" min="10" max="100" step="5" value="100" style="width:100%"></label></p><div style="display:flex;gap:6px"><button id="alignReset">Reset</button><button id="alignCancel">Cancel</button><button id="alignApply" style="background:#185fa5;color:white">Apply</button></div><p>Arrow keys in an offset field adjust by 0.5 pt.</p>';
 document.body.append(dialog);
 const q=id=>dialog.querySelector('#'+id);
 let closed=false;
 function restore(){api.restore(original);}
 function values(){const x=Number(q('alignX').value),y=Number(q('alignY').value),scale=Number(q('alignScale').value)/100,angle=Number(q('alignRotation').value);if(![x,y,scale,angle].every(Number.isFinite)||scale<.9||scale>1.1||Math.abs(angle)>5)return null;return [x,y,q('alignScope').value==='all'?null:page,scale,angle];}
 function preview(){restore();const v=values();q('alignApply').disabled=!v;if(v)api.move(...v);api.redraw();const o=Number(q('alignOpacity').value);q('alignOpacityValue').textContent=o+'%';for(const [el] of opacity)el.style.opacity=String(o/100);}
 function finish(apply){if(closed)return;closed=true;restore();if(apply&&values()){api.undo();api.move(...values());}for(const [el,old] of opacity)el.style.opacity=old;api.redraw();dialog.close();dialog.remove();api.status(apply?'Alignment applied. Undo restores original positions.':'Alignment cancelled.');}
 for(const id of ['alignX','alignY','alignScope','alignScale','alignRotation','alignOpacity'])q(id).addEventListener('input',preview);
 q('alignReset').onclick=()=>{q('alignX').value=q('alignY').value=q('alignRotation').value='0';q('alignScale').value=q('alignOpacity').value='100';preview();};
 q('alignCancel').onclick=()=>finish(false);q('alignApply').onclick=async()=>{if(await authorized())finish(true);else finish(false);};
 dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false);});
 dialog.showModal();
 };
}
window.AHTDrawingAlignment=Object.freeze({install,transformMarker});
})();