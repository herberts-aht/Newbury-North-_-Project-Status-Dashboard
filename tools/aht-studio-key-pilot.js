/* Studio pilot: separate automatic key rows per discipline, only for present devices. */
(function(root){'use strict';
const names={lighting:'Lighting / PIR',devices:'Device Locations',shades:'Shades & Drapery',access:'Access Control',cctv:'CCTV & Perimeter',wifi:'Wi-Fi Heat Map'};
function rows(state,page,disciplines,labelFor){const result=[];for(const d of disciplines){const counts=new Map();for(const m of state.disciplines[d].markers){if((m.page||1)!==page||root.StudioCore?.markupTypes.includes(m.type))continue;const label=labelFor(d,m);const k=JSON.stringify([m.type,label,root.StudioCustom?.signature(m)||'']);const old=counts.get(k);if(old)old.count++;else counts.set(k,{d,type:m.type,label,count:1,marker:m});}if(counts.size)result.push({d,title:names[d]||d,rows:[...counts.values()].sort((a,b)=>a.label.localeCompare(b.label))});}return result;}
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
 for(const r of g.rows){const p=symbolFor(r.d,r.marker,x+pad+fs*2,cy,fs*.85);result.polys.push(...p.polys);result.texts.push(...p.texts);txt(r.label,x+pad+fs*4+(w-pad*2-fs*7)/2,cy+fs*.35,Math.min(fs*.9,(w-pad*2-fs*7)/Math.max(1,r.label.length*.65)));txt(String(r.count),x+w-pad-fs,cy+fs*.35,fs*.92);cy+=step;}}
 return result;
}
root.StudioKey={rows,layout};
})(typeof window!=='undefined'?window:globalThis);

