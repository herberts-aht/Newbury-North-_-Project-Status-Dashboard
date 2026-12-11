/* Studio pilot: separate automatic key rows per discipline, only for present devices. */
(function(root){'use strict';
const names={lighting:'Lighting / PIR',devices:'Device Locations',shades:'Shades & Drapery',access:'Access Control',cctv:'CCTV & Perimeter',wifi:'Wi-Fi Heat Map'};
const modes=['automatic','overrides','manual'];
const markerFields=['type','kind','shape','mount','tvStatus','symbolName','symbolLetter','symbolFill','symbolBorder','symbolTextColor','vcolor','tvColorOverride','symbolShape'];
function marker(m){return Object.fromEntries(markerFields.filter(k=>typeof m[k]==='string').map(k=>[k,m[k].slice(0,80)]));}
function id(d,m,label){return JSON.stringify([d,m.type,label,root.StudioCustom?.signature(m)||'']);}
function collect(state,page,disciplines,labelFor,eligible=()=>true){const result=[];for(const d of disciplines){const counts=new Map();for(const m of state.disciplines[d].markers){if((page!=null&&(m.page||1)!==page)||root.StudioCore?.markupTypes.includes(m.type)||!eligible(d,m))continue;const label=labelFor(d,m),k=id(d,m,label),old=counts.get(k);if(old)old.count++;else counts.set(k,{id:k,d,type:m.type,label,count:1,marker:m});}result.push(...[...counts.values()].sort((a,b)=>a.label.localeCompare(b.label)));}return result;}
function settings(k,pageCount,allowed){const out={mode:modes.includes(k?.mode)?k.mode:'automatic',quantities:k?.quantities!==false,edits:{}};for(const [scope,list] of Object.entries(k?.edits||{})){if(scope!=='all'&&(!/^[1-9][0-9]*$/.test(scope)||+scope>pageCount)||!Array.isArray(list))continue;const rows=[],seen=new Set();for(const r of list.slice(0,500)){if(!r||!Object.hasOwn(names,r.d)||!allowed[r.d]?.includes(r.marker?.type)||typeof r.id!=='string'||r.id.length>1000||seen.has(r.id))continue;const m=marker(r.marker);try{root.StudioCustom?.validate(m);}catch(e){continue;}seen.add(r.id);rows.push({id:r.id,d:r.d,marker:m,label:typeof r.label==='string'?r.label.replace(/[^\x20-\x7e\xa0-\xff]/g,'').slice(0,160):'',include:r.include===true,...(Number.isFinite(r.order)?{order:Math.max(0,Math.min(500,r.order))}:{}),added:r.added===true});}out.edits[scope]=rows;}return out;}
function resolved(state,page){const merged=new Map();for(const s of ['all',String(page)])for(const r of state.key?.edits?.[s]||[])merged.set(r.id,r);return merged;}
function rows(state,page,disciplines,labelFor,eligible=()=>true){const mode=state.key?.mode||'automatic',auto=collect(state,page,disciplines,labelFor,eligible),map=new Map(auto.map(r=>[r.id,r])),edits=resolved(state,page);if(mode!=='automatic'){for(const [k,e] of edits){const r=map.get(k);if(!disciplines.includes(e.d)||!eligible(e.d,e.marker))continue;if(r){if(!e.include)map.delete(k);else map.set(k,{...r,label:e.label||r.label,order:e.order});}else if(e.include&&(mode==='manual'||e.added)){map.set(k,{id:k,d:e.d,type:e.marker.type,marker:e.marker,label:e.label||labelFor(e.d,e.marker),count:0,order:e.order});}}if(mode==='manual')for(const k of map.keys())if(!edits.get(k)?.include)map.delete(k);}
return disciplines.map(d=>({d,title:names[d]||d,rows:[...map.values()].filter(r=>r.d===d).sort((a,b)=>(a.order??999)-(b.order??999)||a.label.localeCompare(b.label))})).filter(g=>g.rows.length);}
function layout(groups,vp,settings={},symbolFor){
 const result={polys:[],texts:[]};if(!groups.length||!settings.enabled)return result;
 const n=groups.reduce((sum,g)=>sum+g.rows.length+1,0),scale=Math.max(.3,Math.min(3,Number(settings.scale)||1)),fs=Math.max(5,Math.min(11,vp.width/100))*scale;
 const pad=fs,step=fs*2.8,w=Math.min(vp.width*.72,Math.max(fs*25,...groups.flatMap(g=>g.rows.map(r=>fs*(r.label.length*.63+10))))),h=pad*2+fs*2+n*step;
 // Keep box on sheet. Extremely crowded legends require manual review.
 if((h>vp.height*.94||w>vp.width*.94)&&scale>.3)return layout(groups,vp,{...settings,scale:Math.max(.3,scale*Math.min(vp.height*.92/h,vp.width*.92/w))},symbolFor);if(h>vp.height*.94||w>vp.width*.94)throw Error('Drawing key too large for sheet; reduce key scale.');
 const margin=Math.min(vp.width,vp.height)*.025;
 const x=Math.max(0,Math.min(vp.width-w,settings.position?settings.position.x*(vp.width-w):settings.corner?.includes('left')?margin:vp.width-w-margin)),y=Math.max(0,Math.min(vp.height-h,settings.position?settings.position.y*(vp.height-h):settings.corner?.includes('top')?margin:vp.height-h-margin));
 result.bounds={x,y,w,h};result.polys.push({pts:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill:'#ffffff',stroke:'#719fc1',sw:fs*.09});
 const txt=(s,cx,cy,size=fs,color='#244d70')=>result.texts.push({s,x:cx,y:cy,size,color});
 txt('DEVICE KEY',x+w/2,y+pad+fs,fs*1.15);
 let cy=y+pad+fs*2.5;
 for(const g of groups){txt(g.title,x+w/2,cy+fs*.35,fs*.92);cy+=step;
 for(const r of g.rows){const p=symbolFor(r.d,r.marker,x+pad+fs*2,cy,fs*.85);result.polys.push(...p.polys);result.texts.push(...p.texts);txt(r.label,x+pad+fs*4+(w-pad*2-fs*7)/2,cy+fs*.35,Math.min(fs*.9,(w-pad*2-fs*7)/Math.max(1,r.label.length*.65)));if(settings.quantities!==false)txt(String(r.count),x+w-pad-fs,cy+fs*.35,fs*.92);cy+=step;}}
 return result;
}
root.StudioKey={rows,layout,collect,marker,id,settings,resolved,names};
})(typeof window!=='undefined'?window:globalThis);

