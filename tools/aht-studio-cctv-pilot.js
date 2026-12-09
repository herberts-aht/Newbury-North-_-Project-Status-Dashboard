/* Native CCTV palette and geometry, with independent optional coverage. */
(function(root){'use strict';
const config={"title":"AHT CCTV Camera Markup Tool","fileTag":"CCTV","iconScale":1.5,"devices":[{"key":"cam","label":"Fixed Camera","style":"tile","color":"#ff00ff","fill":"#ff00ff","textColor":"#ffffff","glyph":"CC\nTV","rotatable":true,"preview":"cone","vcolor":"#00cbd4","kind":"point"},{"key":"videointercom","label":"Video Doorbell / Intercom","style":"tile","color":"#7963c4","fill":"#ffffff","textColor":"#7963c4","glyph":"VI","rotatable":true,"preview":"cone","vcolor":"#00cbd4","kind":"point"},{"key":"ptz","label":"PTZ Camera","style":"ptz","color":"#2752b8","fill":"#ffffff","textColor":"#2752b8","glyph":"PTZ","rotatable":true,"preview":"cone","vcolor":"#00cbd4","kind":"point"},{"key":"pole3","label":"Camera Pole (multi-head)","style":"pole3","color":"#343a40","fill":"#ffffff","textColor":"#1f2937","rotatable":true,"kind":"pole","vcolor":"#00cbd4"},{"key":"lidar","label":"LiDAR","style":"lidar","color":"#6b21a8","fill":"#ffffff","textColor":"#6b21a8","rotatable":true,"kind":"lidar","vcolor":"#00cbd4"},{"key":"lidar360","label":"LiDAR 360° Coverage","style":"lidar","color":"#7c3aed","fill":"#ffffff","textColor":"#7c3aed","kind":"lidar360","vcolor":"#00cbd4"},{"key":"omnitrax","label":"Senstar Omnitrax Perimeter","style":"omni","color":"#2563eb","secondaryColor":"#ef4444","kind":"route"},{"key":"fish","label":"360° Fisheye Camera","style":"tile","color":"#b85c5c","fill":"#addef7","textColor":"#000000","glyph":"CC\nTV","preview":"circle","vcolor":"#00cbd4","kind":"point"},{"key":"addmark","label":"ADDED device (green ring)","style":"addring","color":"#39ff14","overlay":true,"kind":"point"},{"key":"rmmark","label":"REMOVE existing (red ring + X)","style":"rmring","color":"#e00000","overlay":true,"kind":"point"}],"preview":{"title":"Illustrative Camera View","defaultPreset":1,"presets":[{"name":"Narrow","r":20,"angle":45},{"name":"Standard","r":12,"angle":80},{"name":"Wide","r":9,"angle":110}],"disclaimer":"Illustrative viewing areas are not validated camera coverage. Visible areas can be included in review PDFs."}},DEV=Object.fromEntries(config.devices.map(d=>[d.key,d]));
const clamp=(v,lo,hi,def)=>Math.max(lo,Math.min(hi,Number.isFinite(Number(v))&&v!=null?Number(v):def));
const angle360=a=>((a%360)+360)%360;
function polyFor(shape, cx, cy, d, rotDeg) {
  const r = d / 2, pts = [];
  const rot = (rotDeg || 0) * Math.PI / 180;
  let base = [];
  if (shape === 'circle') { for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * Math.PI; base.push([Math.cos(a) * r, Math.sin(a) * r]); } }
  else if (shape === 'square') base = [[-r, -r], [r, -r], [r, r], [-r, r]];
  else if (shape === 'diamond') base = [[0, -r * 1.2], [r * 1.2, 0], [0, r * 1.2], [-r * 1.2, 0]];
  else if (shape === 'triangle') base = [[0, -r * 1.15], [r * 1.1, r * .9], [-r * 1.1, r * .9]];
  else if (shape === 'hex') { for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * Math.PI + Math.PI / 6; base.push([Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1]); } }
  else if (shape === 'pill') base = [[-r * 1.4, -r * .7], [r * 1.4, -r * .7], [r * 1.4, r * .7], [-r * 1.4, r * .7]];
  else base = [[-r, -r], [r, -r], [r, r], [-r, r]];
  for (const [bx, by] of base) pts.push([cx + bx * Math.cos(rot) - by * Math.sin(rot), cy + bx * Math.sin(rot) + by * Math.cos(rot)]);
  return pts;
}
function roundRectPoly(cx, cy, w, h, r) {
  const pts = [], seg = 5;
  [[cx + w / 2 - r, cy - h / 2 + r, -90], [cx + w / 2 - r, cy + h / 2 - r, 0], [cx - w / 2 + r, cy + h / 2 - r, 90], [cx - w / 2 + r, cy - h / 2 + r, 180]].forEach(([ccx, ccy, a0]) => {
    for (let i = 0; i <= seg; i++) { const a = (a0 + 90 * i / seg) * Math.PI / 180; pts.push([ccx + Math.cos(a) * r, ccy + Math.sin(a) * r]); }
  });
  return pts;
}
function iconParts(dev, cx, cy, d) {
  const P = { polys: [], texts: [] }, sw = Math.max(0.5, d * 0.085);
  const lines = dev.glyph ? String(dev.glyph).split('\n') : [];
  const put = (color, fs, dx) => { const n = lines.length; lines.forEach((ln, i) => { const f = fs * (n > 1 ? 0.72 : 1) * (ln.length <= 2 ? 1 : ln.length === 3 ? 0.74 : 0.52); P.texts.push({ s: ln, x: cx + (dx || 0), y: cy + f * 0.35 + (n > 1 ? (i - (n - 1) / 2) * fs * 0.62 : 0), size: f, color }); }); };
  const st = dev.style || 'fill';
  if (st === 'tile') {
    P.polys.push({ pts: roundRectPoly(cx, cy, d, d, d * 0.2), fill: dev.fill || '#ffffff', stroke: dev.color, sw });
    put(dev.textColor || dev.color, d * 0.52);
  } else if (st === 'repeater') {
    // Legend-style green repeater body with a visible antenna on its upper right.
    const rect = (x0,y0,x1,y1) => [[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
    P.polys.push({ pts:rect(cx-d*.32,cy-d*.44,cx+d*.25,cy+d*.48), fill:dev.fill || '#a7d5c6', stroke:dev.color, sw:d*.055 });
    P.polys.push({ pts:rect(cx-d*.25,cy-d*.35,cx+d*.18,cy+d*.37), fill:'#bce4d7', stroke:null, sw:0 });
    // Mast, contrasting aerial tip, and short horizontal base connection.
    P.polys.push({ pts:rect(cx+d*.29,cy-d*.77,cx+d*.36,cy-d*.25), fill:'#255d86', stroke:null, sw:0 });
    P.polys.push({ pts:rect(cx+d*.22,cy-d*.34,cx+d*.36,cy-d*.26), fill:'#255d86', stroke:null, sw:0 });
    P.polys.push({ pts:polyFor('circle',cx+d*.325,cy-d*.78,d*.13,0), fill:'#255d86', stroke:null, sw:0 });
    P.texts.push({ s:'R', x:cx-d*.04, y:cy+d*.22, size:d*.56, color:dev.textColor || '#28584c' });
  } else if (st === 'gateway') {
    // Same circular design for both Lutron gateways; lettering identifies the system.
    P.polys.push({ pts:polyFor('circle',cx,cy,d*1.1,0), fill:'#ffffff', stroke:'#202020', sw:d*.065 });
    put(dev.textColor || dev.color, d*.57); // slightly smaller LGW/KGW labels, same circle
  } else if (st === 'diamond') {
    if (dev.hatch) P.polys.push({ pts: polyFor('square', cx, cy, d * 1.1, 0), fill: '#e6e6e6', stroke: '#000000', sw: sw * 0.7 });
    P.polys.push({ pts: polyFor('diamond', cx, cy, d * 0.86, 0), fill: dev.color, stroke: '#000000', sw: sw * 0.8 });
    put('#000000', d * 0.4);
  } else if (st === 'xmark') {
    const L = d * 1.45, W = d * 0.2;
    [45, -45].forEach(a => { const r = a * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r);
      P.polys.push({ pts: [[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]].map(([x, y]) => [cx + x * c - y * sn, cy + x * sn + y * c]), fill: dev.color, stroke: '#ffffff', sw: sw * 0.5 }); });
  } else if (st === 'addring') {
    P.polys.push({ pts: polyFor('circle', cx, cy, d * 1.8, 0), fill: null, stroke: dev.color, sw: d * 0.17 });
  } else if (st === 'rmring') {
    P.polys.push({ pts: polyFor('circle', cx, cy, d * 1.8, 0), fill: null, stroke: dev.color, sw: d * 0.14 });
    const L = d * 1.15, W = d * 0.17;
    [45, -45].forEach(a => { const r = a * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r);
      P.polys.push({ pts: [[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]].map(([x, y]) => [cx + x * c - y * sn, cy + x * sn + y * c]), fill: dev.color, stroke: null, sw: 0 }); });
  } else if (st === 'fan') {
    P.polys.push({ pts: polyFor('square', cx, cy, d * 0.9, 0), fill: '#0000ff', stroke: '#0000ff', sw });
    const h = d * 0.45; P.polys.push({ pts: [[cx - h, cy - h], [cx + h, cy - h], [cx - h, cy + h]], fill: '#ffffff', stroke: null, sw: 0 });
  } else if (st === 'ptz') {
    P.polys.push({ pts: polyFor('circle', cx, cy, d * 1.04, 0), fill: '#ffffff', stroke: dev.color, sw: Math.max(sw * 1.1, d * 0.06) });
    P.polys.push({ pts: polyFor('circle', cx, cy, d * 0.55, 0), fill: dev.color, stroke: dev.color, sw: Math.max(sw * 0.6, d * 0.03) });
    put(dev.textColor || dev.color, d * 0.38, 0);
  } else if (st === 'omni') {
    const w=d*.15;for(const [offset,color] of [[-d*.22,dev.color],[d*.22,dev.secondaryColor]])roundLine(P,cx-d*.58,cy+offset,cx+d*.58,cy+offset,w,color);
  } else if (st === 'pole3') {
    // Pole's camera mounts are drawn dynamically by the pole-head renderer below.
    P.polys.push({pts:polyFor('circle',cx,cy,d*.94,0),fill:'#f7f9fc',stroke:'#303942',sw:d*.10});
    P.polys.push({pts:polyFor('circle',cx,cy,d*.44,0),fill:'#4b5563',stroke:'#202831',sw:d*.065});
  } else if (st === 'lidar') {
    P.polys.push({ pts: roundRectPoly(cx, cy, d*1.05, d*0.7, d*0.14), fill:'#ffffff', stroke:dev.color, sw:sw });
    P.texts.push({ s:'LiDAR', x:cx, y:cy+d*.08, size:d*.28, color:dev.textColor||dev.color });
  } else if (st === 'pir') {
    P.polys.push({ pts: polyFor('circle', cx, cy, d * 1.12, 0), fill: dev.color, stroke: '#192426', sw: Math.max(sw * 1.1, d * 0.06) });
    put(dev.textColor || '#ffffff', d * 0.64);
  } else if (st === 'ring') {
    P.polys.push({ pts: polyFor('circle', cx, cy, d, 0), fill: '#ffffff', stroke: dev.color, sw: sw * 1.1 });
    P.polys.push({ pts: polyFor('circle', cx, cy, d * 0.56, 0), fill: null, stroke: dev.color, sw: sw * 0.8 });
    if (dev.glyph) { lines.length = 0; lines.push(dev.glyph); put(dev.textColor || dev.color, d * 0.5, -d * 1.05); }
  } else { // 'fill'
    P.polys.push({ pts: polyFor(dev.shape || 'circle', cx, cy, d, 0), fill: dev.color, stroke: '#ffffff', sw: sw * 0.9 });
    put('#ffffff', d * 0.5);
  }
  return P;
}
function newPoleHead(rel=0,fov=80,tier=1,kind='cam'){
  return {kind,rel,aimOffset:0,fov,tier,reach:4.2,viewColor:null,viewOpacity:18,showRange:true,extraOn:false,extraPct:45,extraOpacity:null,extraColorMode:'same',extraColor:'#7298b6',extraDash:true,length:18,arrowWidth:3,arrowColor:null};
}
function poleHeadPosition(m,h,dm){
  const a=poleHeadAngle(m,h)*Math.PI/180;
  // Arm Length (legacy tier field) is illustrative radial extension; all heads rotate with pole.
  const radius=dm*(0.80+Math.max(1,Number(h.tier)||1)*0.38);
  return {x:m.x+Math.sin(a)*radius,y:m.y-Math.cos(a)*radius};
}
function poleHeadAngle(m,h){ return angle360((Number(m.rot)||0) + (Number(h.rel)||0)); }
function omniOffset(pts,signed){
  if(pts.length<2)return pts.map(p=>p.slice());
  const ns=[];
  for(let i=1;i<pts.length;i++){
    const dx=pts[i][0]-pts[i-1][0],dy=pts[i][1]-pts[i-1][1];
    const d=Math.hypot(dx,dy)||1;
    ns.push([-dy/d,dx/d]);
  }
  return pts.map((p,i)=>{
    if(i===0)return [p[0]+signed*ns[0][0],p[1]+signed*ns[0][1]];
    if(i===pts.length-1){const n=ns[ns.length-1];return [p[0]+signed*n[0],p[1]+signed*n[1]];}
    const n0=ns[i-1],n1=ns[i],dot=n0[0]*n1[0]+n0[1]*n1[1];
    const denom=1+dot;
    if(denom<0.15) return [p[0]+signed*n1[0],p[1]+signed*n1[1]];
    const mx=(n0[0]+n1[0])/denom,my=(n0[1]+n1[1])/denom;
    const k=Math.min(2.5,Math.hypot(mx,my)); const ml=Math.hypot(mx,my)||1;
    return [p[0]+signed*mx*k/ml,p[1]+signed*my*k/ml];
  });
}
function previewPoly(m, spec) {
  const pts = [];
  if (spec.kind === 'circle' || spec.angle >= 360) { for (let i = 0; i < 56; i++) { const a = i / 56 * 2 * Math.PI; pts.push([m.x + Math.cos(a) * spec.rpt, m.y + Math.sin(a) * spec.rpt]); } return pts; }
  pts.push([m.x, m.y]);
  const half = spec.angle / 2, n = 28;
  for (let i = 0; i <= n; i++) { const a = ((m.rot || 0) - half + (spec.angle * i / n)) * Math.PI / 180; pts.push([m.x + Math.sin(a) * spec.rpt, m.y - Math.cos(a) * spec.rpt]); }
  return pts;
}
function heads(m){return Array.isArray(m.heads)?m.heads:[newPoleHead(270,80,1),newPoleHead(90,80,1),newPoleHead(180,180,1)];}
const empty=()=>({polys:[],texts:[]});
function add(a,b){a.polys.push(...b.polys);a.texts.push(...b.texts);return a;}
function line(p,x,y,x2,y2,w,color,alpha=1,dash=false){const len=Math.hypot(x2-x,y2-y);if(len<.001)return;const nx=-(y2-y)*w/(2*len),ny=(x2-x)*w/(2*len);const segment=(a,b)=>{const u=x+(x2-x)*a,v=y+(y2-y)*a,z=x+(x2-x)*b,t=y+(y2-y)*b;p.polys.push({pts:[[u+nx,v+ny],[z+nx,t+ny],[z-nx,t-ny],[u-nx,v-ny]],fill:color,fo:alpha,stroke:null,sw:0});};if(dash){for(let i=0;i<len;i+=14)segment(i/len,Math.min(1,(i+8)/len));}else segment(0,1);}
function route(m){const raw=m.pts||[],pts=raw.length?[raw[0].slice()]:[],styles=[];for(let i=1;i<raw.length;i++){const a=raw[i-1],b=raw[i],dx=b[0]-a[0],dy=b[1]-a[1],axis=m.segmentAxes?.[i-1]||(Math.abs(dx)>=Math.abs(dy)?'h':'v');for(const q of (Math.abs(dx)>.5&&Math.abs(dy)>.5?[axis==='h'?[b[0],a[1]]:[a[0],b[1]],b]:[b])){if(Math.hypot(q[0]-pts.at(-1)[0],q[1]-pts.at(-1)[1])>.5){pts.push(q.slice());styles.push(m.segmentStyles?.[i-1]||'solid');}}}return {pts,styles};}
// Polygon capsules reproduce round SVG line caps in both screen and PDF geometry.
function roundLine(p,x,y,x2,y2,w,color,dotted=false){
 const len=Math.hypot(x2-x,y2-y);if(len<.001)return;
 const cap=(u,v)=>p.polys.push({pts:polyFor('circle',u,v,w,0),fill:color,stroke:null,sw:0});
 const segment=(a,b)=>{const u=x+(x2-x)*a,v=y+(y2-y)*a,z=x+(x2-x)*b,t=y+(y2-y)*b;line(p,u,v,z,t,w,color);cap(u,v);cap(z,t);};
 if(dotted){for(let i=0;i<len;i+=14)segment(i/len,Math.min(1,(i+8)/len));}else segment(0,1);
}
function routeParts(m,d){const p=empty(),g=route(m),half=clamp(m.gap,1,100,10)/2,w=Math.max(3.4,d*.12);for(const [sign,c] of [[1,m.color1||DEV.omnitrax.color],[-1,m.color2||DEV.omnitrax.secondaryColor]]){const pts=omniOffset(g.pts,half*sign);for(let i=1;i<pts.length;i++)roundLine(p,...pts[i-1],...pts[i],w,c,g.styles[i-1]==='dotted');}return p;}
function routeVertex(m,i,x,y,bounds){
 if(!Number.isInteger(i)||i<0||i>=m.pts.length||!Number.isFinite(x)||!Number.isFinite(y))return m;
 const n=JSON.parse(JSON.stringify(m));n.pts[i]=[Math.max(0,Math.min(bounds.width,x)),Math.max(0,Math.min(bounds.height,y))];[n.x,n.y]=n.pts[0];return n;
}
function arrow(p,x,y,rot,len,w,color,clear){const a=rot*Math.PI/180,dx=Math.sin(a),dy=-Math.cos(a),h=Math.min(len*.25,Math.max(w*3,5)),end=[x+dx*len,y+dy*len];if(len<=clear)return;line(p,x+dx*clear,y+dy*clear,...end,w,color);p.polys.push({pts:[end,[end[0]-dx*h-dy*h*.45,end[1]-dy*h+dx*h*.45],[end[0]-dx*h+dy*h*.45,end[1]-dy*h-dx*h*.45]],fill:color,stroke:null,sw:0});}
function symbols(m,d,base){const dev=DEV[m.type];if(m.type==='omnitrax')return routeParts(m,d);const p=iconParts(dev,m.x,m.y,d);if(m.type==='lidar')arrow(p,m.x,m.y,m.rot||0,clamp(m.length,4,80,18)*base*.32,clamp(m.arrowWidth,1,16,3),m.arrowColor||dev.color,d*.66);if(m.type==='pole3'){for(const h of heads(m)){const pos=poleHeadPosition(m,h,d),hd=DEV[h.kind==='ptz'?'ptz':h.kind==='lidar'?'lidar':'cam'];line(p,m.x,m.y,pos.x,pos.y,Math.max(1.5,d*.085),'#4b5563');add(p,iconParts(hd,pos.x,pos.y,d*.52));if(h.kind==='lidar')arrow(p,pos.x,pos.y,(m.rot||0)+(h.rel||0)+(h.aimOffset||0),clamp(h.length,4,80,18)*base*.32,clamp(h.arrowWidth,1,16,3),h.arrowColor||hd.color,d*.35);}if(m.poleLidar?.enabled){const h=m.poleLidar;arrow(p,m.x,m.y,(m.rot||0)+(h.rel||0),clamp(h.length,4,80,18)*base*.32,clamp(h.arrowWidth,1,16,3),h.arrowColor||DEV.lidar.color,d*.32);}}return p;}
function coverage(m,d,settings,page){const p=empty(),dev=DEV[m.type],vis=settings.coverageVisibility||{},paint=settings.cameraAppearance||{},fillFactor=clamp(paint.fillStrength,0,100,100)/100,outlines=paint.outlines!==false,stage=m.layoutStage==='proposed'?'#ff9400':'#00cbd4';function cone(o,angle,r,c,opacity,extra){const draw=(radius,color,alpha,dash)=>p.polys.push({pts:previewPoly(o,{kind:angle===360?'circle':'cone',angle,rpt:radius}),fill:extra?.viewFill===false?null:color,fo:alpha*fillFactor,stroke:outlines&&extra?.viewBorder!==false?color:null,so:.65,sw:1.3,dash});if(extra?.extraOn){const ec=extra.extraColorMode==='different'?extra.extraColor||c:c;draw(r*(1.10+1.70*clamp(extra.extraPct,0,100,45)/100),ec,extra.extraOpacity==null?Math.min(.10,opacity*.3):clamp(extra.extraOpacity,0,100,0)/100,extra.extraDash!==false);}draw(r,c,opacity);}
if(dev.preview&&m.showRange!==false&&vis.cameraCones!==false)cone(m,dev.preview==='circle'?360:clamp(m.fov,10,360,80),d*Math.max(.63,clamp(m.coverageSize,1.2,32,dev.preview==='circle'?3.5:4.2)*.5),m.coverageColor||m.vcolor||stage,clamp(m.coverageOpacity,0,100,14)/100,m);
if(m.type==='pole3'&&m.showRange!==false&&vis.cameraCones!==false)for(const h of heads(m)){if(h.kind==='lidar'||h.showRange===false)continue;const pos=poleHeadPosition(m,h,d);cone({...pos,rot:(m.rot||0)+(h.rel||0)+(h.aimOffset||0)},clamp(h.fov,10,360,80),d*Math.max(.63,clamp(h.reach,1.2,32,4.2)*.5),h.viewColor||stage,clamp(h.viewOpacity,0,100,18)/100,h);}
if(m.type==='lidar360'&&m.showRange!==false){const r=clamp(m.radiusRef??m.radiusFt,.05,500,.5)*Math.max(8,Math.min(28,Math.max(page?.width||1000,page?.height||1000)/58)),c=m.circleColor||dev.color,fill=m.fillEnabled&&vis.lidar360Fills!==false,stroke=m.showOutline!==false&&vis.lidar360Outlines!==false;if(fill||stroke)p.polys.push({pts:polyFor('circle',m.x,m.y,r*2,0),fill:fill?c:null,fo:clamp(m.fillOpacity,0,100,20)/100,stroke:stroke?c:null,sw:clamp(m.circleLineWidth,1,16,3)});}
return p;}
function defaults(m,settings){m.layoutStage=settings.layoutMode==='proposed'?'proposed':'initial';const d=DEV[m.type];if(d.preview){m.showRange=true;m.fov=d.preview==='circle'?360:80;}if(m.type==='ptz'){m.size=.45;m.fov=120;}if(m.type==='pole3'){m.heads=heads(m);m.showRange=true;}if(m.type==='lidar')m.length=18;if(m.type==='lidar360')Object.assign(m,{radiusRef:.5,showOutline:true,circleLineWidth:3,circleColor:d.color,fillEnabled:false,fillOpacity:20,showRange:true});return m;}
// Independent controls: direction on the centre ray, width at its edge, reach on the inner ray.
function handles(m,d,page,base=d/(m.size||1)){const a=DEV[m.type],out=[];if(!a)return out;
 function add(o,rot,fov,r,index,directional,field,value,min,max,angleField='fov'){
 const outer=Math.max(r,d*1.5),inner=directional?Math.max(outer*.58,d*.85):Math.max(r,d*.9);
 const addHandle=(kind,angle,rr)=>{const t=angle*Math.PI/180;out.push({kind,index,x:o.x+Math.sin(t)*rr,y:o.y-Math.cos(t)*rr,ox:o.x,oy:o.y,rot,field,value,min,max,angleField});};
 if(directional){addHandle('direction',rot,outer);if(angleField)addHandle('angle',rot+fov/2,outer);}
 addHandle('reach',directional?rot:0,inner);
 }
 function camera(o,rot,fov,value,index,circle=false){const v=clamp(value,1.2,32,circle?3.5:4.2);add(o,rot,fov,d*Math.max(.63,v*.5),index,!circle,index<0?'coverageSize':'reach',v,1.2,32);}
 function lidar(o,rot,h,index){const v=clamp(h.length,4,80,18);add(o,rot,0,v*base*.32,index,true,'length',v,4,80,null);}
 if(a.preview&&m.showRange!==false)camera(m,m.rot||0,m.fov??80,m.coverageSize,-1,a.preview==='circle');
 if(m.type==='lidar')lidar(m,m.rot||0,m,-1);
 if(m.type==='lidar360'&&m.showRange!==false){const v=clamp(m.radiusRef??m.radiusFt,.05,500,.5),r=v*Math.max(8,Math.min(28,Math.max(page?.width||1000,page?.height||1000)/58));add(m,0,360,r,-1,false,'radiusRef',v,.05,500,null);}
 if(m.type==='pole3')heads(m).forEach((h,i)=>{const o=poleHeadPosition(m,h,d),rot=(m.rot||0)+(h.rel||0)+(h.aimOffset||0);if(h.kind==='lidar')lidar(o,rot,h,i);else if(m.showRange!==false&&h.showRange!==false)camera(o,rot,h.fov??80,h.reach,i);});return out;
}
function adjustHandle(m,d,index,kind,x,y,page){const source=handles(m,d,page).find(q=>q.index===index&&q.kind===kind);if(!source)return m;const n=JSON.parse(JSON.stringify(m)),hs=heads(n),h=index<0?n:hs[index],o={x:source.ox,y:source.oy},bearing=angle360(Math.atan2(x-o.x,o.y-y)*180/Math.PI),delta=((bearing-source.rot+540)%360)-180;
 if(kind==='angle')h.fov=Math.round(clamp(Math.abs(delta)*2,10,360,80));
 else if(kind==='direction'){if(index<0)n.rot=Math.round(bearing)%360;else h.aimOffset=Math.round(((bearing-(n.rot||0)-(h.rel||0)+540)%360)-180);}
 else if(kind==='reach'){const dx=source.x-o.x,dy=source.y-o.y,ratio=((x-o.x)*dx+(y-o.y)*dy)/Math.max(.0001,dx*dx+dy*dy);h[source.field]=Math.round(clamp(source.value*ratio,source.min,source.max,source.value)*100)/100;}
 if(index>=0)n.heads=hs;return n;}
root.StudioCCTV={config,iconParts,symbols,coverage,defaults,heads,route,routeParts,routeVertex,newPoleHead,handles,adjustHandle};if(root.StudioSymbols)root.StudioSymbols.cctv=root.StudioCCTV;
})(typeof window!=='undefined'?window:globalThis);
