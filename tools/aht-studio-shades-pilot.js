/* Native Shades V3 palette and symbol geometry snapshot. */
(function(root){'use strict';
const config={"title":"AHT Shades / Drapery Markup Tool","fileTag":"Shades","devices":[{"key":"r_ms","label":"Roller, motorized (sheer)","kind":"line","color":"#f4c28a"},{"key":"r_mb","label":"Roller, motorized (blackout)","kind":"line","color":"#1a3fd0"},{"key":"r_me","label":"Roller exterior, motorized (sheer)","kind":"line","color":"#7db3f2"},{"key":"r_ns","label":"Roller, manual (sheer)","kind":"line","color":"#5ad000"},{"key":"r_nb","label":"Roller, manual (blackout)","kind":"line","color":"#f26a00"},{"key":"d_ms","label":"Drapery, motorized (sheer)","kind":"line","color":"#00d8f0"},{"key":"d_mb","label":"Drapery, motorized (blackout)","kind":"line","color":"#e0289a"},{"key":"d_ns","label":"Drapery, manual (sheer)","kind":"line","color":"#f080f0"},{"key":"d_nb","label":"Drapery, manual (blackout)","kind":"line","color":"#e08a00"},{"key":"mwt","label":"Shade head-end (MWT H-E)","style":"tile","color":"#2a8f86","fill":"#7fe3dc","glyph":"MWT\nH-E","kind":"point"},{"key":"td","label":"Drape outlet (TD)","style":"ring","color":"#1a3fd0","textColor":"#555555","glyph":"TD","kind":"point"},{"key":"bd","label":"Blackout drape outlet (BD)","style":"ring","color":"#1a3fd0","textColor":"#555555","glyph":"BD","kind":"point"},{"key":"addmark","label":"ADDED device (green ring)","style":"addring","color":"#39ff14","overlay":true,"kind":"point"},{"key":"rmmark","label":"REMOVE existing (red ring + X)","style":"rmring","color":"#e00000","overlay":true,"kind":"point"}],"preview":null};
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
function runParts(dev,x,y,x2,y2,d){const w=Math.max(2,d*.32),len=Math.hypot(x2-x,y2-y);if(!len)return {polys:[],texts:[]};const nx=-(y2-y)*w/(2*len),ny=(x2-x)*w/(2*len);return {polys:[{pts:[[x+nx,y+ny],[x2+nx,y2+ny],[x2-nx,y2-ny],[x-nx,y-ny]],fill:dev.color,fo:.9,stroke:null,sw:0}],texts:[]};}
function snap(x,y,x2,y2,on){return !on?[x2,y2]:Math.abs(x2-x)>=Math.abs(y2-y)?[x2,y]:[x,y2];}
root.StudioShades={config,iconParts,runParts,snap};if(root.StudioSymbols)root.StudioSymbols.shades=root.StudioShades;
})(typeof window!=='undefined'?window:globalThis);
