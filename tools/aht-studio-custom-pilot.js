/* Drawing-local symbol appearance. No mutation of the AHT palette or coverage. */
(function(root){'use strict';
const fields=['symbolName','symbolLetter','symbolFill','symbolBorder','symbolTextColor'];
const colors=fields.slice(2),hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
const clean=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
function validate(m){
 for(const k of colors)if(m[k]!=null&&!hex(m[k]))throw Error('Invalid custom symbol color.');
 for(const [k,n] of [['symbolName',80],['symbolLetter',8]])if(m[k]!=null&&(typeof m[k]!=='string'||m[k].length>n||/[^\x20-\x7e\xa0-\xff]/.test(m[k])))throw Error('Invalid custom symbol text.');
}
function signature(m){return JSON.stringify(fields.map(k=>m[k]||''));}
function directional(d,m,a){
 if(d==='wifi')return m.type==='ap'?['wall','pole-directional'].includes(m.kind):m.type==='pole3';
 if(d==='devices'){if(['apind','apout'].includes(m.type))return m.mount==='wall';if(['speaker','invspk','sub','landspk','landsub','soundbar'].includes(m.type))return m.type==='soundbar'||(m.mount||'ceiling')!=='ceiling';}
 return a?.rotatable===true;
}
function bodyIndex(p,m,a){
 if(a?.hatch&&p.polys.length>1)return 1;
 return 0;
}
function defaults(p,m,a){
 const b=p.polys[bodyIndex(p,m,a)]||{},t=p.texts[0]||{};
 return {symbolFill:hex(b.fill)?b.fill:'#ffffff',symbolBorder:hex(b.stroke)?b.stroke:hex(b.fill)?b.fill:'#244d70',symbolTextColor:hex(t.color)?t.color:'#000000'};
}
function isLinear(m,a){return a?.kind==='line'||a?.kind==='route'||m.type==='omnitrax'||m.type==='wall';}
function apply(p,m,a,x,y,size){
 if(!fields.some(k=>m[k]))return p;
 const idx=bodyIndex(p,m,a),line=isLinear(m,a),polys=p.polys.map(q=>({...q})),texts=p.texts.map(t=>({...t})),d=defaults(p,m,a);
 if(line){
  for(const q of polys){if(m.symbolFill&&q.fill)q.fill=m.symbolFill;if(m.symbolBorder){q.stroke=m.symbolBorder;q.sw=q.sw||Math.max(.25,size*.025);}}
 }else{
  const b=polys[idx];if(b){
   if(m.symbolFill){const old=b.fill;b.fill=m.symbolFill;for(const q of polys){if(q!==b&&q.fill===old&&q.stroke&&m.type!=='pole3'&&q.handle!=='tv-label')q.fill=m.symbolFill;}
    // Display/panel inner panels and occupancy center should follow their customized body.
    if(['avRectangle','avMonitor','avTouchPanel','occupancy','repeater'].includes(a?.style)&&polys[idx+1]?.fill)polys[idx+1].fill=m.symbolFill;
   }
   if(m.symbolBorder){const old=b.stroke;b.stroke=m.symbolBorder;b.sw=b.sw||Math.max(.35,size*.06);for(const q of polys)if(q!==b&&q.stroke===old&&old&&m.type!=='pole3'&&!(q.handle==='tv-label'&&m.tvLabelColor))q.stroke=m.symbolBorder;}
  }
 }
 if(m.symbolTextColor)for(const t of texts)if((m.type!=='pole3'||Math.hypot(t.x-x,t.y-y)<=size*.55)&&!(m.tvLabelColor&&['tv','monitor'].includes(m.type)&&t.noHit))t.color=m.symbolTextColor;
 if(m.symbolLetter&&polys.length){
  // For a compound pole retain the individual head labels. Replace only the central glyph.
  const body=polys[idx],xs=body.pts.map(q=>q[0]),ys=body.pts.map(q=>q[1]);
  const w=Math.max(1,Math.max(...xs)-Math.min(...xs)),h=Math.max(1,Math.max(...ys)-Math.min(...ys));
  const letter=m.symbolLetter,fs=Math.max(.5,Math.min(size*.58,(line?size*2:w)*.83/(Math.max(2,letter.length)*.6),line?size*.65:h*.62));
  let keep=m.type==='pole3'?texts.filter(t=>Math.hypot(t.x-x,t.y-y)>size*.55):['tv','monitor'].includes(m.type)?texts.filter(t=>t.noHit):[];
  if(line){x=(Math.min(...xs)+Math.max(...xs))/2;y=(Math.min(...ys)+Math.max(...ys))/2-size*.5;}
  keep.unshift({s:letter,x,y:y+fs*.32,size:fs,color:m.symbolTextColor||d.symbolTextColor});
  return {...p,polys,texts:keep};
 }
 return {...p,polys,texts};
}
function radius(p,m,size,zoom,a){
 // Use the body, not any attached annotation, antenna or extended LiDAR arrow.
 const body=p.polys[bodyIndex(p,m,a)],r=body?Math.max(...body.pts.map(q=>Math.hypot(q[0]-m.x,q[1]-m.y))):size*.65;
 return Math.max(9/zoom,r+3/zoom);
}
root.StudioCustom={fields,colors,validate,signature,directional,defaults,apply,radius,clean,isLinear};
})(typeof window!=='undefined'?window:globalThis);
