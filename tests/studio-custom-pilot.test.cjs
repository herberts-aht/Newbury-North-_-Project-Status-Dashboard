const assert=require('node:assert/strict');
global.window=global;
require('../tools/aht-studio-symbols-pilot.js');
for(const name of ['shades','access','cctv','custom','core','key'])require('../tools/aht-studio-'+name+'-pilot.js');
require('../tools/aht-wifi-coverage-core-v1.js');require('../tools/aht-studio-wifi-pilot.js');
const A=StudioCustom,S=StudioSymbols,C=StudioCore;
const m={id:1,type:'kp4',page:1,x:100,y:120,symbolName:'Temperature controller',symbolLetter:'TC',symbolFill:'#72b9e6',symbolBorder:'#17496d',symbolTextColor:'#112233'};
const a=S.lighting.config.devices[0],base=S.lighting.iconParts(a,100,120,18),p=A.apply(base,m,a,100,120,18);
assert.equal(p.polys[0].fill,m.symbolFill);assert.equal(p.polys[0].stroke,m.symbolBorder);assert.equal(p.texts[0].s,'TC');assert.equal(p.texts[0].color,m.symbolTextColor);
assert.notEqual(base.polys[0].fill,m.symbolFill);assert.equal(base.texts[0].s,'KP');assert.equal(A.apply(base,{type:'kp4'},a,100,120,18),base);
assert(!A.directional('lighting',m,a));assert(A.directional('lighting',{type:'oswall'},{rotatable:true}));assert(!A.directional('wifi',{type:'ap',kind:'ceiling'}));assert(A.directional('wifi',{type:'ap',kind:'wall'}));
for(const d of ['lighting','devices','shades','access','cctv','wifi']){
 const a=S[d].config.devices.find(a=>a.kind==='point'&&!a.overlay);
 const marker={...m,type:a.key};const raw=S[d].iconParts(a,100,120,18);const out=A.apply(raw,marker,a,100,120,18);
 assert(out.polys.some(q=>q.fill===m.symbolFill),d+' fill');assert(out.polys.some(q=>q.stroke===m.symbolBorder),d+' border');assert(out.texts.some(q=>q.s==='TC'&&q.color===m.symbolTextColor),d+' text');
}
const state=C.fresh();state.disciplines.lighting.markers=[m,{...m,id:2},{id:3,type:'kp4',page:1,x:100,y:150},{...m,id:4,symbolFill:'#ffffff'}];const groups=StudioKey.rows(state,1,['lighting'],(d,m)=>m.symbolName||'Keypad');
assert.equal(groups[0].rows.length,3);assert.deepEqual(groups[0].rows.map(r=>r.count).sort(),[1,1,2]);
assert.throws(()=>A.validate({...m,symbolFill:'url(...)'}));assert.throws(()=>A.validate({...m,symbolLetter:'overlong text'}));A.validate(m);
assert(A.radius(base,m,18,1,a)<A.radius(S.lighting.iconParts(a,100,120,36),m,36,1,a));
console.log('Custom symbols, key variants, and directional controls passed');
