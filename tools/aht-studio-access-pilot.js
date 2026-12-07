/* Native Access V3 palette and symbol geometry snapshot. */
(function(root){'use strict';
const config={"title":"AHT Access Control / Door Systems Markup Tool","fileTag":"Access","iconScale":1.2,"devices":[{"key":"opening","label":"Door / Opening","style":"diamond","color":"#b4dced","fill":"#ffffff","textColor":"#185782","glyph":"D","kind":"point","group":"Door / Opening"},{"key":"ac","label":"Access control point (AC)","style":"diamond","color":"#ffff99","fill":"#ffffff","textColor":"#999b37","glyph":"AC","kind":"point","group":"Control / Panels"},{"key":"reader","label":"Card / credential reader","style":"tile","color":"#6a3d9a","fill":"#ffffff","textColor":"#6a3d9a","glyph":"CR","kind":"point","group":"Credential / Entry"},{"key":"readerkp","label":"Reader + keypad","style":"tile","color":"#8e44ad","fill":"#ffffff","textColor":"#8e44ad","glyph":"RK","kind":"point","group":"Credential / Entry"},{"key":"keypad","label":"PIN keypad","style":"tile","color":"#7e55bb","fill":"#ffffff","textColor":"#7e55bb","glyph":"KP","kind":"point","group":"Credential / Entry"},{"key":"biometric","label":"Biometric reader","style":"tile","color":"#7254a1","fill":"#ffffff","textColor":"#7254a1","glyph":"BIO","kind":"point","group":"Credential / Entry"},{"key":"strike","label":"Electric strike / lock","style":"tile","color":"#34495e","fill":"#ffffff","textColor":"#34495e","glyph":"EL","kind":"point","group":"Locks / Hardware"},{"key":"maglock","label":"Magnetic lock","style":"tile","color":"#315c7e","fill":"#ffffff","textColor":"#315c7e","glyph":"ML","kind":"point","group":"Locks / Hardware"},{"key":"eleclock","label":"Electrified lockset / lever","style":"tile","color":"#506c83","fill":"#ffffff","textColor":"#506c83","glyph":"LS","kind":"point","group":"Locks / Hardware"},{"key":"panic","label":"Electrified panic hardware","style":"tile","color":"#667f90","fill":"#ffffff","textColor":"#667f90","glyph":"PH","kind":"point","group":"Locks / Hardware"},{"key":"rex","label":"Request-to-exit sensor","style":"tile","color":"#1b9aaa","fill":"#ffffff","textColor":"#1b9aaa","glyph":"REX","kind":"point","group":"Egress / Monitoring"},{"key":"rexbtn","label":"Request-to-exit push button","style":"tile","color":"#188c91","fill":"#ffffff","textColor":"#188c91","glyph":"PB","kind":"point","group":"Egress / Monitoring"},{"key":"dc","label":"Door position contact","style":"tile","color":"#7f8c8d","fill":"#ffffff","textColor":"#7f8c8d","glyph":"DC","kind":"point","group":"Egress / Monitoring"},{"key":"emrelease","label":"Emergency door release","style":"tile","color":"#ad4848","fill":"#ffffff","textColor":"#ad4848","glyph":"ER","kind":"point","group":"Egress / Monitoring"},{"key":"fireinterface","label":"Fire / life-safety interface","style":"tile","color":"#ae6b4b","fill":"#ffffff","textColor":"#ae6b4b","glyph":"FA","kind":"point","group":"Egress / Monitoring"},{"key":"cb","label":"Call box / intercom","style":"tile","color":"#9f7fff","fill":"#ffffff","textColor":"#9f7fff","glyph":"CB","kind":"point","group":"Intercom / Automation"},{"key":"videointercom","label":"Video intercom","style":"tile","color":"#7963c4","fill":"#ffffff","textColor":"#7963c4","glyph":"VI","kind":"point","group":"Intercom / Automation"},{"key":"dooroperator","label":"Automatic door operator","style":"tile","color":"#ba8e4c","fill":"#ffffff","textColor":"#ba8e4c","glyph":"DO","kind":"point","group":"Intercom / Automation"},{"key":"pushplate","label":"ADA / push-to-open plate","style":"tile","color":"#bf9b3c","fill":"#ffffff","textColor":"#bf9b3c","glyph":"ADA","kind":"point","group":"Intercom / Automation"},{"key":"controller","label":"Door controller / interface","style":"tile","color":"#42757b","fill":"#ffffff","textColor":"#42757b","glyph":"CTL","kind":"point","group":"Control / Panels"},{"key":"power","label":"Power supply / enclosure","style":"tile","color":"#6f717a","fill":"#ffffff","textColor":"#6f717a","glyph":"PS","kind":"point","group":"Control / Panels"},{"key":"other","label":"Other / custom device","style":"tile","color":"#6b7b96","fill":"#ffffff","textColor":"#6b7b96","glyph":"DEV","kind":"point","group":"Other"},{"key":"addmark","label":"ADDED device (green ring)","style":"addring","color":"#39ff14","fill":"#ffffff","textColor":"#39ff14","glyph":"","kind":"point","group":"Annotations","overlay":true},{"key":"rmmark","label":"REMOVE existing (red ring + X)","style":"rmring","color":"#e00000","fill":"#ffffff","textColor":"#e00000","glyph":"","kind":"point","group":"Annotations","overlay":true}],"preview":null};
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
function opening(markers,id){return markers.find(m=>m.type==='opening'&&m.id===Number(id));}
function tag(m){return m?(String(m.doorCode||'').trim()||'Door #'+m.id):'Unassigned';}
function attach(m,door){m.doorRef=door?door.id:null;if(door){m.roomName=door.roomName||'';m.roomNumber=door.roomNumber||'';m.note=[m.roomNumber,m.roomName].filter(Boolean).join(' — ');}return m;}
function remove(markers,id){return markers.filter(m=>m.id!==id).map(m=>m.doorRef===id?{...m,doorRef:null}:m);}
root.StudioAccess={config,iconParts,opening,tag,attach,remove};if(root.StudioSymbols)root.StudioSymbols.access=root.StudioAccess;
})(typeof window!=='undefined'?window:globalThis);
