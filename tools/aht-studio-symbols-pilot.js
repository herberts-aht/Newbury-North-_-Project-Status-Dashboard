/* Pilot snapshot of original symbol geometry from 027c156a84ffbb00e58ce169f2f279dd068fe33f. Production editors unchanged. */
window.StudioSymbols={lighting:(()=>{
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
  } else if (st === 'occupancy') {
    // Distinct Lutron-style occupancy symbol: double circular perimeter and LOS center.
    P.polys.push({ pts:polyFor('circle',cx,cy,d*1.18,0),fill:'#ffffff',stroke:dev.color,sw:d*.12 });
    P.polys.push({ pts:polyFor('circle',cx,cy,d*.88,0),fill:dev.color,stroke:'#243747',sw:d*.04 });
    put(dev.textColor || '#ffffff',d*.64);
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
return {config:{"title":"AHT Keypad & PIR Location Tool","fileTag":"KP-PIR","devices":[{"key":"kp4","label":"Keypad – 4 button","style":"diamond","color":"#999b37","glyph":"KP","kind":"point"},{"key":"kp2","label":"Keypad – 2 button","style":"diamond","color":"#7aafdf","glyph":"KP","kind":"point"},{"key":"kptt","label":"Keypad – table top","style":"diamond","color":"#999b37","glyph":"KP","hatch":true,"kind":"point"},{"key":"os","label":"Discrete PIR (ceiling)","style":"pir","color":"#10b7b6","textColor":"#ffffff","glyph":"PIR","preview":"circle","kind":"point","defaultMake":"Basalte","defaultModel":"Auro","maxCoverage":10},{"key":"oswall","label":"Discrete PIR (wall)","style":"pir","color":"#10b7b6","textColor":"#ffffff","glyph":"PIR","preview":"cone","rotatable":true,"kind":"point","defaultMake":"Basalte","defaultModel":"Auro","maxCoverage":10},{"key":"oslos","label":"Wired occupancy sensor (ceiling)","style":"occupancy","color":"#225d98","textColor":"#ffffff","glyph":"LOS","preview":"circle","kind":"point","defaultMake":"Lutron","defaultModel":"LOS wired series","maxCoverage":45,"defaultCoverage":10},{"key":"fan","label":"Exhaust fan","style":"fan","color":"#0000ff","kind":"point"},{"key":"rep","label":"Wireless Repeater","style":"repeater","color":"#356e62","fill":"#a7d5c6","textColor":"#28584c","glyph":"R","kind":"point"},{"key":"kgw","label":"Ketra Gateway (KGW)","style":"gateway","color":"#ee00ab","textColor":"#ee00ab","glyph":"KGW","kind":"point"},{"key":"lgw","label":"Lutron Gateway (LGW)","style":"gateway","color":"#173b70","textColor":"#173b70","glyph":"LGW","kind":"point"},{"key":"addmark","label":"ADDED device (green ring)","style":"addring","color":"#39ff14","overlay":true,"kind":"point"},{"key":"rmmark","label":"REMOVE existing (red ring + X)","style":"rmring","color":"#e00000","overlay":true,"kind":"point"}],"preview":{"title":"Illustrative PIR Range","presets":[{"name":"10 ft","r":10,"angle":360},{"name":"15 ft","r":15,"angle":360},{"name":"25 ft","r":25,"angle":360}],"defaultPreset":1,"disclaimer":"Simple radius guide only, not a PIR detection pattern or engineering analysis. Shown on screen only; never included in PDF export."}},iconParts};})(),
devices:(()=>{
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
function tvLabelScaleOf(m){const n=Number(m?.tvLabelScale);return Number.isFinite(n)&&n>0?Math.max(.4,Math.min(1.6,n)):1;}
function adjustTvLabel(m,label,mode,dx,dy,bounds){
  const out={...m};if(!label||!Number.isFinite(dx)||!Number.isFinite(dy))return out;
  if(mode==='tv-label'){
    const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
    out.tvLabelDx=(Number(m.tvLabelDx)||0)+clamp(label.lx+dx,0,bounds.width)-label.lx;
    out.tvLabelDy=(Number(m.tvLabelDy)||0)+clamp(label.ly+dy,0,bounds.height)-label.ly;
  }else if(mode==='tv-label-resize'){
    const w=label.labelW/2,h=label.labelH/2,ratio=1+(w*dx+h*dy)/(w*w+h*h);
    out.tvLabelScale=Math.max(.4,Math.min(1.6,tvLabelScaleOf(m)*ratio));
  }
  return out;
}
const wScreen=(s,fs)=>String(s).length*fs*.62;
function tvLabelGeometry(dev,cx,cy,d){
  const angle=(Number(dev.direction)||0)*Math.PI/180,ca=Math.cos(angle),sa=Math.sin(angle);
  const w=d*Math.max(1,Number(dev.deviceWidth)||3),h=d*Math.max(.2,Number(dev.deviceHeight)||1);
  const fsBase=Math.max(d*.92,7.5),fs=fsBase*tvLabelScaleOf(dev);
  const title=String(dev.tvLabelText||'TV'),subtitle=String(dev.tvLabelSub||'');
  const labelW=Math.max(fs*1.95,wScreen(title,fs)+fs*.9,subtitle?wScreen(subtitle,fs*.48)+fs*.8:0);
  const labelH=fs*(subtitle?1.95:1.52);
  // Keep the label's center anchored when resizing text already positioned on a plan.
  const base=w*.5+fsBase*.98;
  const lx=cx+base*ca+(Number(dev.tvLabelDx)||0),ly=cy+base*sa+(Number(dev.tvLabelDy)||0);
  const dx=lx-cx,dy=ly-cy;
  const localX=dx*ca+dy*sa,localY=-dx*sa+dy*ca;
  const edge=Math.max(Math.abs(localX)/(w/2),Math.abs(localY)/(h/2));
  const start=edge>1?[cx+dx/edge,cy+dy/edge]:[cx,cy];
  const toX=start[0]-lx,toY=start[1]-ly;
  const side=Math.max(Math.abs(toX)/(labelW/2),Math.abs(toY)/(labelH/2));
  const end=side>1?[lx+toX/side,ly+toY/side]:[lx,ly];
  return {lx,ly,fs,labelW,labelH,start,end};
}
function iconParts(dev, cx, cy, d) {
  const P = { polys: [], texts: [] }, sw = Math.max(0.5, d * 0.085);
  const lines = dev.glyph ? String(dev.glyph).split('\n') : [];
  const put = (color, fs, dx) => { const n = lines.length; lines.forEach((ln, i) => { const f = fs * (n > 1 ? 0.72 : 1) * (ln.length <= 2 ? 1 : ln.length === 3 ? 0.74 : 0.52); P.texts.push({ s: ln, x: cx + (dx || 0), y: cy + f * 0.35 + (n > 1 ? (i - (n - 1) / 2) * fs * 0.62 : 0), size: f, color }); }); };
  const st = dev.style || 'fill';
  if (['avRectangle','avMonitor','avScreen','avProjector','avAccessPoint','avTouchPanel'].includes(st)) {
    const ang=(Number(dev.direction)||0)*Math.PI/180, ca=Math.cos(ang),sa=Math.sin(ang);
    const rotate=(x,y)=>[cx+x*ca-y*sa,cy+x*sa+y*ca];
    const rectangle=(w,h)=>[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([x,y])=>rotate(x,y));
    const arrow=(fw)=>[rotate(0,-fw),rotate(-d*.18,-fw+d*.26),rotate(d*.18,-fw+d*.26)];
    if(st==='avAccessPoint'){
      const sh=dev.mount==='ceiling'?'circle':dev.mount==='pole'?'hex':'square';
      P.polys.push({pts:polyFor(sh,cx,cy,d*1.13,0),fill:dev.fill||'#fff',stroke:dev.color,sw});
      put(dev.color,d*.54);
      if(dev.mount==='wall') {
        P.polys.push({pts:arrow(d*.88),fill:dev.color,stroke:'#fff',sw:d*.035});
      }
    } else {
      const w=d*Math.max(1,Number(dev.deviceWidth)||3),h=d*Math.max(.2,Number(dev.deviceHeight)||1);
      P.polys.push({pts:rectangle(w,h),fill:dev.fill||'#fff',stroke:dev.color,sw:Math.max(sw,d*.075)});
      if(st==='avTouchPanel'){
        P.polys.push({pts:rectangle(w*.83,h*.74),fill:'#c4e3ef',stroke:dev.color,sw:d*.035});
        P.texts.push({s:'TP',x:cx,y:cy+d*.16,size:Math.min(d*.46,h*.42),color:dev.color});
      } else if(st==='avRectangle'||st==='avMonitor'){
        P.polys.push({pts:rectangle(w*.93,h*.77),fill:st==='avMonitor'?'#e4f5fa':'#d8e8fc',stroke:dev.color,sw:d*.035});
        if(st==='avMonitor'){
          // A dedicated device footprint: desktop stand or a compact wall bracket.
          if(dev.mount==='table'){
            P.polys.push({pts:[rotate(-w*.048,h*.5),rotate(w*.048,h*.5),rotate(w*.048,h*.79),rotate(-w*.048,h*.79)],fill:dev.color,stroke:null,sw:0});
            P.polys.push({pts:[rotate(-w*.22,h*.79),rotate(w*.22,h*.79),rotate(w*.22,h*.87),rotate(-w*.22,h*.87)],fill:dev.color,stroke:null,sw:0});
          }
          // Wall-mounted monitors are screen-only; no desktop pedestal or bracket.
        }
        if(dev.tvLabelVisible!==false){
          const L=tvLabelGeometry(dev,cx,cy,d),[a,b]=[L.start,L.end],dist=Math.hypot(b[0]-a[0],b[1]-a[1]),ink=/^#[0-9a-f]{6}$/i.test(dev.tvLabelColor||'')?dev.tvLabelColor:dev.color;
          P.tvLabel=L;
          if(dev.tvLabelLeader!==false&&dist>Math.max(d*.18,.5)){
            const half=Math.max(.35,d*.045)/2,nx=-(b[1]-a[1])/dist*half,ny=(b[0]-a[0])/dist*half;
            P.polys.push({pts:[[a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],[b[0]-nx,b[1]-ny],[a[0]-nx,a[1]-ny]],fill:ink,stroke:null,sw:0,noHit:true});
          }
          P.polys.push({pts:[[-L.labelW/2,-L.labelH/2],[L.labelW/2,-L.labelH/2],[L.labelW/2,L.labelH/2],[-L.labelW/2,L.labelH/2]].map(([x,y])=>[L.lx+x,L.ly+y]),fill:'#ffffff',stroke:ink,sw:Math.max(.45,d*.055*tvLabelScaleOf(dev)),handle:'tv-label'});
          const title=String(dev.tvLabelText||'TV'),subtitle=String(dev.tvLabelSub||'');
          P.texts.push({s:title,x:L.lx,y:L.ly+(subtitle?-L.fs*.12:L.fs*.34),size:L.fs,color:ink,noHit:true});
          if(subtitle)P.texts.push({s:subtitle,x:L.lx,y:L.ly+L.fs*.67,size:L.fs*.48,color:ink,noHit:true});
        }
      } else if(st==='avScreen'){
        P.polys.push({pts:rectangle(w*.96,Math.max(h*.3,d*.14)),fill:'#e3e9eb',stroke:dev.color,sw:d*.035});
        if(dev.key==='screenmotor') P.polys.push({pts:[rotate(-w*.5,-h*.74),rotate(w*.5,-h*.74),rotate(w*.5,-h*.52),rotate(-w*.5,-h*.52)],fill:dev.color,stroke:null,sw:0});
        P.texts.push({s:dev.key==='screenmotor'?'MOTOR':'FIXED',x:cx,y:cy+d*.17,size:d*.34,color:dev.color});
      } else {
        P.polys.push({pts:polyFor('circle',...rotate(0,-h*.3),d*.4,0),fill:'#c6b7e4',stroke:dev.color,sw:d*.06});
        put(dev.color,d*.42);
      }
      // Facing direction is perpendicular to the front long edge, even on an angled wall.
      P.polys.push({pts:arrow(h*.5+d*.22),fill:'#d82e4c',stroke:'#fff',sw:d*.03});
    }
  } else if (st === 'speakerSymbol') {
    // Share the exact geometry with the exported PDF. Mounting distinguishes wall from ceiling;
    // ceiling symbols may be square or round, without changing the circular preview shape.
    const sym=dev.symbolShape || 'square';
    if (sym === 'wall') {
      P.polys.push({pts:polyFor('square',cx,cy,d*1.05,0),fill:dev.fill || '#ffffff',stroke:dev.color,sw});
      P.polys.push({pts:[[cx-d*.58,cy-d*.4],[cx-d*.45,cy-d*.4],[cx-d*.45,cy+d*.4],[cx-d*.58,cy+d*.4]],fill:dev.color,stroke:null,sw:0});
    } else {
      P.polys.push({pts:polyFor(sym==='circle'?'circle':'square',cx,cy,d*1.05,0),fill:dev.fill || '#ffffff',stroke:dev.color,sw});
    }
    put(dev.textColor || dev.color, d * .50);
  } else if (st === 'soundbarSymbol') {
    const ratio=Math.max(1.8,Math.min(5,Number(dev.barLength)||3));
    const thickness=Math.max(.25,Math.min(.85,Number(dev.barThickness)||.46));
    const w=d*ratio, h=d*thickness, angle=(Number(dev.direction)||0)*Math.PI/180;
    const ca=Math.cos(angle), sa=Math.sin(angle);
    const rect=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];
    const pts=rect.map(([x,y])=>[cx+x*ca-y*sa,cy+x*sa+y*ca]);
    P.polys.push({pts,fill:dev.fill||'#ffffff',stroke:dev.color,sw:Math.max(sw,d*.075)});
    const inner=rect.map(([x,y])=>[cx+x*.95*ca-y*.66*sa,cy+x*.95*sa+y*.66*ca]);
    P.polys.push({pts:inner,fill:null,stroke:dev.color,sw:Math.max(.3,d*.025)});
    // Small neutral center dot shows the device location even when length is adjusted.
    P.polys.push({pts:polyFor('circle',cx,cy,d*.14,0),fill:dev.color,stroke:null,sw:0});
  } else if (st === 'tile') {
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
return {config:{"title":"AHT Device Locations — Audio / Displays / Wi-Fi / Theater","fileTag":"Device Locations","iconScale":1.25,"devices":[{"key":"speaker","label":"Speaker (SPK)","style":"tile","color":"#ff7f00","glyph":"SPK","preview":"circle","kind":"point"},{"key":"invspk","label":"Invisible speaker","style":"tile","color":"#2776bb","fill":"#addef7","glyph":"SPK","preview":"circle","kind":"point"},{"key":"sub","label":"Subwoofer (SUB)","style":"tile","color":"#ffbf00","glyph":"SUB","preview":"circle","kind":"point"},{"key":"landspk","label":"Landscape Speaker","style":"speakerSymbol","color":"#3a8d59","fill":"#e9fbef","glyph":"LSP","preview":"cone","kind":"point"},{"key":"landsub","label":"Landscape Subwoofer","style":"speakerSymbol","color":"#687b29","fill":"#f0f5d5","glyph":"LSUB","preview":"cone","kind":"point"},{"key":"soundbar","label":"Soundbar","style":"soundbarSymbol","color":"#8350b8","fill":"#f6edfe","glyph":"SB","preview":"cone","kind":"point"},{"key":"tv","label":"TV / Display","style":"avRectangle","color":"#304f94","fill":"#eef4ff","glyph":"TV","kind":"point","rotatable":true},{"key":"touchpanel","label":"Crestron Touch Panel","style":"avTouchPanel","color":"#286c89","fill":"#e4f5fa","glyph":"TP","kind":"point","rotatable":true},{"key":"monitor","label":"Computer / Surveillance Monitor","style":"avMonitor","color":"#137d98","fill":"#effaff","glyph":"MON","kind":"point","rotatable":true},{"key":"apind","label":"Indoor Wireless AP","style":"avAccessPoint","color":"#078b7e","fill":"#e6fcf6","glyph":"AP","kind":"point","rotatable":true},{"key":"apout","label":"Outdoor Wireless AP","style":"avAccessPoint","color":"#177969","fill":"#edfcf3","glyph":"AP","kind":"point","rotatable":true},{"key":"projector","label":"Projector","style":"avProjector","color":"#784da4","fill":"#f7f0ff","glyph":"PROJ","kind":"point","rotatable":true},{"key":"screenfixed","label":"Fixed Projection Screen","style":"avScreen","color":"#8e5555","fill":"#fff6f2","glyph":"FIX","kind":"point","rotatable":true},{"key":"screenmotor","label":"Motorized Projection Screen","style":"avScreen","color":"#ae6a38","fill":"#fff8ed","glyph":"MTR","kind":"point","rotatable":true},{"key":"addmark","label":"ADDED device (green ring)","style":"addring","color":"#39ff14","overlay":true,"kind":"point"},{"key":"rmmark","label":"REMOVE existing (red ring + X)","style":"rmring","color":"#e00000","overlay":true,"kind":"point"}],"preview":{"title":"Illustrative Speaker Coverage","presets":[{"name":"Small","r":5},{"name":"Medium","r":8},{"name":"Large","r":12}],"defaultPreset":1,"disclaimer":"Illustrative relative guide only; not acoustic modeling or verified distance. PDF coverage export is optional and off by default."}},iconParts,tvLabelGeometry,adjustTvLabel};})()};

