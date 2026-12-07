/* Illustrative coverage geometry, matching the standalone relative radius model.
   Not calibrated sensor or acoustic predictions. */
(function(root){'use strict';
const speakers=['speaker','invspk','sub','landspk','landsub','soundbar'];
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
function geometry(d,m,dev,settings,iconScale){
 const s=spec(d,m,dev,settings,iconScale),empty={polys:[],texts:[]};
 if(!s||m.showRange!==true||s.angle===0)return empty;
 const pts=[];if(s.cone)pts.push([m.x,m.y]);
 const n=s.cone?28:56;
 for(let i=0;i<=(s.cone?n:n-1);i++){const a=((m.rot||0)-s.angle/2+s.angle*i/n)*Math.PI/180;pts.push([m.x+Math.sin(a)*s.radius,m.y-Math.cos(a)*s.radius]);}
 const color=/^#[0-9a-f]{6}$/i.test(m.coverageColor||m.vcolor||'')?(m.coverageColor||m.vcolor):dev.color;
 return {polys:[{pts,fill:color,stroke:color,sw:1.2,fo:Number.isFinite(m.coverageOpacity)?clamp(m.coverageOpacity/100,0,1):.10,so:.65}],texts:[]};
}
root.StudioCoverage={supported,spec,geometry};
})(typeof window!=='undefined'?window:globalThis);
