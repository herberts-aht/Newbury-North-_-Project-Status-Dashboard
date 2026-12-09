/* Illustrative coverage geometry, matching the standalone relative radius model.
   Not calibrated sensor or acoustic predictions. */
(function(root){'use strict';
const speakers=['speaker','invspk','sub','landspk','landsub','soundbar'];
const isAP=(d,m)=>d==='devices'&&['apind','apout'].includes(m.type);
const defaults=[2,3.2,4.5],limits=[10,14,20],colors=['#00c655','#e8c900','#f52644'],N=12;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function supported(d,m){return d==='lighting'?['os','oswall','oslos'].includes(m.type):d==='devices'&&speakers.includes(m.type);}
function spec(d,m,dev,settings,iconScale=1){
 if(!supported(d,m)||!dev)return null;
 const max=d==='lighting'?(dev.maxCoverage||10):10;
 const def=d==='lighting'?(dev.defaultCoverage||(m.type==='oswall'?2.4:1.8)):['sub','landsub'].includes(m.type)?2.4:3;
 const size=clamp(Number(m.coverageSize)||def,1.2,max);
 const base=(iconScale||1)*Math.max(8,Math.min(26,.85*(settings.calPtsPerFt||settings.inchesPerFt*72||18)));
 const mount=m.mount||(['landspk','landsub'].includes(m.type)?'in-ground':m.type==='soundbar'?'wall':'ceiling');
 const cone=d==='lighting'?dev.preview==='cone':mount!=='ceiling';
 const angle=cone?clamp(Number.isFinite(m.fov)?m.fov:120,d==='lighting'?10:0,360):360;
 return {size,max,angle,cone:cone&&angle<360,directional:cone,radius:base*(m.size||1)*Math.max(.63,size*.5)};
}
// Simple conceptual rings, deliberately independent of RF obstructions.
function rings(m){const a=defaults.map((v,i)=>clamp(Number(m.wifiRings?.[i])||v,.6,limits[i]));return [a[0],Math.max(a[0],a[1]),Math.max(a[0],a[1],a[2])];}
function apSpec(m,settings,iconScale=1){const size=iconScale*Math.max(8,Math.min(26,.85*(settings.calPtsPerFt||settings.inchesPerFt*72||18)))*(m.size||1)*.52*(clamp(Number(m.coverageSize)||3,.6,10)/3);const wall=m.mount==='wall',angle=wall?clamp(Number(m.wifiAngle)||180,30,270):360;const shape=Array.from({length:N},(_,i)=>clamp(Number(m.wifiShape?.[i])||1,.15,2.5));return {size,radii:rings(m).map(v=>v*size),wall,angle,shape};}
function apPoint(m,s,t,r){const f=t*(s.wall?N-1:N),i=Math.floor(f),u=f-i,a=s.shape[i%N],b=s.shape[s.wall?Math.min(i+1,N-1):(i+1)%N],smooth=u*u*(3-2*u),a0=((s.wall?-s.angle/2:0)+s.angle*t+(m.rot||0))*Math.PI/180,rr=r*(a+(b-a)*smooth);return [m.x+Math.sin(a0)*rr,m.y-Math.cos(a0)*rr];}
function apHandles(m,settings,scale){const s=apSpec(m,settings,scale);return s.shape.map((_,i)=>apPoint(m,s,i/(s.wall?N-1:N),s.radii[2]));}
function apReshape(m,i,dx,dy,settings,scale){const s=apSpec(m,settings,scale),p=apHandles(m,settings,scale)[i];if(!p)return m;const vx=p[0]-m.x,vy=p[1]-m.y,r=Math.hypot(vx,vy)||1,shape=s.shape.slice();shape[i]=clamp(shape[i]+(dx*vx+dy*vy)/(r*s.radii[2]),.15,2.5);return {...m,wifiShape:shape};}
function apGeometry(m,settings,scale){if(m.showRange!==true)return {polys:[],texts:[]};const s=apSpec(m,settings,scale),alpha=Number.isFinite(m.coverageOpacity)?clamp(m.coverageOpacity/100,0,1):.09;return {polys:[2,1,0].map(i=>({pts:[...(s.wall?[[m.x,m.y]]:[]),...Array.from({length:s.wall?89:88},(_,j)=>apPoint(m,s,j/88,s.radii[i]))],fill:colors[i],stroke:colors[i],fo:alpha,so:.85,sw:1.2})),texts:[]};}
function geometry(d,m,dev,settings,iconScale){
 if(isAP(d,m))return apGeometry(m,settings,iconScale);
 const s=spec(d,m,dev,settings,iconScale),empty={polys:[],texts:[]};
 if(!s||m.showRange!==true||s.angle===0)return empty;
 const pts=[];if(s.cone)pts.push([m.x,m.y]);
 const n=s.cone?28:56;
 for(let i=0;i<=(s.cone?n:n-1);i++){const a=((m.rot||0)-s.angle/2+s.angle*i/n)*Math.PI/180;pts.push([m.x+Math.sin(a)*s.radius,m.y-Math.cos(a)*s.radius]);}
 const color=/^#[0-9a-f]{6}$/i.test(m.coverageColor||m.vcolor||'')?(m.coverageColor||m.vcolor):dev.color;
 return {polys:[{pts,fill:color,stroke:color,sw:1.2,fo:Number.isFinite(m.coverageOpacity)?clamp(m.coverageOpacity/100,0,1):.10,so:.65}],texts:[]};
}
// Same control scheme for illustrative PIR, speaker and wall AP coverage.
function controls(d,m,dev,settings,scale,rad=0){if(!m.showRange)return [];const ap=isAP(d,m),s=ap?apSpec(m,settings,scale):spec(d,m,dev,settings,scale);if(!s)return [];const directional=ap?s.wall:s.directional,angle=s.angle,radius=ap?s.radii[2]:s.radius,outer=Math.max(radius,rad*1.6),inner=directional?Math.max(outer*.58,rad*1.15):Math.max(radius,rad*1.15),out=[];
 const add=(k,a,r)=>{const t=a*Math.PI/180;out.push({k,x:m.x+Math.sin(t)*r,y:m.y-Math.cos(t)*r,ox:m.x,oy:m.y});};if(directional){add('coverage-direction',m.rot||0,outer);add('coverage-angle',(m.rot||0)+angle/2,outer);}add('coverage-reach',directional?m.rot||0:0,inner);return out;
}
function adjustControl(d,m,dev,settings,scale,k,x,y,startX,startY){const ap=isAP(d,m),s=ap?apSpec(m,settings,scale):spec(d,m,dev,settings,scale);if(!s)return m;const n={...m},a=Math.atan2(x-m.x,m.y-y)*180/Math.PI,a0=Math.atan2(startX-m.x,m.y-startY)*180/Math.PI;
 if(k==='coverage-direction')n.rot=((Math.round((m.rot||0)+a-a0)%360)+360)%360;
 else if(k==='coverage-angle'){const half=s.angle/2,delta=((a-a0+540)%360)-180;n[ap?'wifiAngle':'fov']=Math.round(clamp((half+delta)*2,ap?30:d==='lighting'?10:0,ap?270:360));}
 else if(k==='coverage-reach'){const dx=startX-m.x,dy=startY-m.y,ratio=((x-m.x)*dx+(y-m.y)*dy)/Math.max(.0001,dx*dx+dy*dy);n.coverageSize=clamp((ap?m.coverageSize||3:s.size)*ratio,ap?.6:1.2,ap?10:s.max);}
 return n;}
root.StudioCoverage={supported,spec,geometry,isAP,rings,limits,apSpec,apHandles,apReshape,controls,adjustControl};
})(typeof window!=='undefined'?window:globalThis);
