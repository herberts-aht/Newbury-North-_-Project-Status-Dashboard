/* Shared precision editing; native PDF coordinates. */
(function(root){'use strict';
function translate(m,dx,dy,bounds){if(!Number.isFinite(dx)||!Number.isFinite(dy))throw Error('Invalid movement.');const pts=[[m.x,m.y]];if(Number.isFinite(m.x2)&&Number.isFinite(m.y2))pts.push([m.x2,m.y2]);for(const k of ['pts','points'])if(Array.isArray(m[k]))pts.push(...m[k]);const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);const x=Math.max(-Math.min(...xs),Math.min(bounds.width-Math.max(...xs),dx)),y=Math.max(-Math.min(...ys),Math.min(bounds.height-Math.max(...ys),dy));const out=JSON.parse(JSON.stringify(m));out.x+=x;out.y+=y;if(Number.isFinite(out.x2)&&Number.isFinite(out.y2)){out.x2+=x;out.y2+=y;}for(const k of ['pts','points'])if(Array.isArray(out[k]))out[k]=out[k].map(p=>[p[0]+x,p[1]+y]);return out;}
function duplicate(m,markers,bounds){const id=markers.reduce((n,v)=>Math.max(n,v.id),0)+1;let out=translate(m,12,12,bounds);if(out.x===m.x&&out.y===m.y)out=translate(m,-12,-12,bounds);if(out.x===m.x&&out.y===m.y)throw Error('No space to offset duplicate.');out.id=id;if(out.type==='opening'){let n=id;const code=()=> 'D-'+String(n).padStart(3,'0');while(markers.some(v=>v.type==='opening'&&String(v.doorCode||'').toLowerCase()===code().toLowerCase()))n++;out.doorCode=code();out.doorRef=null;}if(out.type==='ap')out.name='AP '+id;return out;}
function anchors(m){const pts=[[m.x,m.y]];if(Number.isFinite(m.x2)&&Number.isFinite(m.y2))pts.push([m.x2,m.y2]);for(const k of ['pts','points'])if(Array.isArray(m[k]))pts.push(...m[k]);return pts;}
function groupTranslate(markers,dx,dy,bounds){if(!markers.length)return [];let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const m of markers)for(const [x,y] of anchors(m)){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}const x=Math.max(-minX,Math.min(bounds.width-maxX,dx)),y=Math.max(-minY,Math.min(bounds.height-maxY,dy));return markers.map(m=>translate(m,x,y,bounds));}
function align(markers,axis,bounds){if(markers.length<2)return markers;if(!['x','y'].includes(axis))throw Error('Invalid alignment axis.');const target=markers[0][axis];const next=markers.map(m=>translate(m,axis==='x'?target-m.x:0,axis==='y'?target-m.y:0,bounds));if(next.some(m=>Math.abs(m[axis]-target)>1e-7))throw Error('Alignment would move a device outside the sheet.');return next;}
function distribute(markers,axis,bounds){if(markers.length<3)return markers;if(!['x','y'].includes(axis))throw Error('Invalid distribution axis.');const sorted=[...markers].sort((a,b)=>a[axis]-b[axis]),min=sorted[0][axis],max=sorted.at(-1)[axis],step=(max-min)/(sorted.length-1);const next=sorted.map((m,i)=>{const target=min+i*step,n=translate(m,axis==='x'?target-m.x:0,axis==='y'?target-m.y:0,bounds);if(Math.abs(n[axis]-target)>1e-7)throw Error('Spacing would move a device outside the sheet.');return n;});const byOriginal=new Map(sorted.map((m,i)=>[m,next[i]]));return markers.map(m=>byOriginal.get(m));}
// Clipboard items carry their discipline; original IDs are scoped to each discipline.
function paste(items,disciplines,page,x,y,bounds){
 if(!items.length||!Number.isFinite(x)||!Number.isFinite(y))throw Error('Choose a paste location.');
 const originals=items.map(v=>v.m);
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const m of originals)for(const [a,b] of anchors(m)){minX=Math.min(minX,a);minY=Math.min(minY,b);maxX=Math.max(maxX,a);maxY=Math.max(maxY,b);}
 if(maxX-minX>bounds.width||maxY-minY>bounds.height)throw Error('The copied group is larger than the destination sheet.');
 const dx=Math.max(-minX,Math.min(bounds.width-maxX,x-minX)),dy=Math.max(-minY,Math.min(bounds.height-maxY,y-minY));
 // Translate in an intermediate local coordinate system; source page may be larger than destination.
 const copies=items.map(({d,m})=>{const n=JSON.parse(JSON.stringify(m));n.x+=dx;n.y+=dy;if(Number.isFinite(n.x2)&&Number.isFinite(n.y2)){n.x2+=dx;n.y2+=dy;}for(const k of ['pts','points'])if(Array.isArray(n[k]))n[k]=n[k].map(([a,b])=>[a+dx,b+dy]);n.page=page;return {d,m:n,oldId:m.id};});
 const nextIds={},mapping=new Map(),codes=new Set((disciplines.access?.markers||[]).filter(m=>m.type==='opening').map(m=>String(m.doorCode||'').toLowerCase()));
 for(const c of copies){if(!disciplines[c.d])throw Error('Unknown clipboard discipline.');if(nextIds[c.d]==null)nextIds[c.d]=disciplines[c.d].markers.reduce((n,m)=>Math.max(n,m.id),0)+1;c.m.id=nextIds[c.d]++;mapping.set(c.d+':'+c.oldId,c.m.id);
 if(c.d==='access'&&c.m.type==='opening'){let n=c.m.id,code;do{code='D-'+String(n++).padStart(3,'0');}while(codes.has(code.toLowerCase()));codes.add(code.toLowerCase());c.m.doorCode=code;c.m.doorRef=null;}if(c.d==='wifi'&&c.m.type==='ap')c.m.name='AP '+c.m.id;}
 for(const c of copies)if(c.d==='access'&&c.m.type!=='opening')c.m.doorRef=mapping.get('access:'+c.m.doorRef)??null;
 return copies.map(({d,m})=>({d,m}));
}
root.StudioEdit={translate,duplicate,groupTranslate,align,distribute,paste};
})(typeof window!=='undefined'?window:globalThis);
