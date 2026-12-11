const assert=require('node:assert/strict');
global.window=global;
for(const name of ['symbols','custom','core'])require('../tools/aht-studio-'+name+'-pilot.js');
const S=StudioSymbols.devices, bounds={width:600,height:800};
for(const type of ['tv','monitor']){
 const def=S.config.devices.find(d=>d.key===type),m={id:1,page:1,type,x:180,y:200,deviceWidth:3.2,deviceHeight:1.5,tvLabelText:'85 IN',tvLabelColor:'#123456'};
 const geom=v=>S.iconParts({...def,...v},v.x,v.y,18);
 const g=geom(m),l=g.tvLabel;assert(l);assert.equal(g.texts[0].s,'85 IN');assert.equal(g.texts[0].color,'#123456');
 const moved=S.adjustTvLabel(m,l,'tv-label',30,-60,bounds),p=geom(moved);assert.equal(moved.x,m.x);assert.equal(moved.y,m.y);assert.equal(p.tvLabel.lx,l.lx+30);assert.equal(p.tvLabel.ly,l.ly-60);assert.deepEqual(p.polys[0],g.polys[0]);assert(p.polys.some(q=>q.noHit&&q.fill==='#123456'));
 const resized=S.adjustTvLabel(moved,p.tvLabel,'tv-label-resize',20,20,bounds),r=geom(resized);assert(r.tvLabel.fs>p.tvLabel.fs);assert.equal(r.tvLabel.lx,p.tvLabel.lx);assert.equal(r.tvLabel.ly,p.tvLabel.ly);assert.deepEqual(r.polys[0],g.polys[0]);
 assert.equal(geom({...moved,tvLabelLeader:false}).polys.some(q=>q.noHit),false);assert.equal(geom({...moved,tvLabelVisible:false}).tvLabel,undefined);
 const styled=StudioCustom.apply(r,{...resized,symbolTextColor:'#ff0000',symbolBorder:'#aa0000'},def,m.x,m.y,18);assert.equal(styled.texts[0].color,'#123456');assert.equal(styled.polys.find(q=>q.handle==='tv-label').stroke,'#123456');
 const state=StudioCore.fresh();state.source={pdfName:'test.pdf',pdfHash:'hash',pageCount:1,pageDimensions:{1:{...bounds,rotation:0,view:[0,0,600,800]}}};state.disciplines.devices.markers=[resized];const saved=StudioCore.exportDiscipline(state,'devices',['tv','monitor']);assert.deepEqual(saved.markers[0],resized);const round=StudioCore.importDiscipline(state,saved,{devices:['tv','monitor']});assert.deepEqual(round.state.disciplines.devices.markers[0],resized);
}
console.log('V0.32 display callout move, resize, colors, leaders and JSON round-trip passed');
