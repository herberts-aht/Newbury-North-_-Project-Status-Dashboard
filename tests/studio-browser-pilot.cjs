/* Branch-only integration test. Uses synthetic plans, no customer data or cloud credentials. */
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright'),L=require('pdf-lib');
const base='http://127.0.0.1:8123/tools/';
const cdn={'pdf.min.js':require.resolve('pdfjs-dist/build/pdf.min.js'),'pdf.worker.min.js':require.resolve('pdfjs-dist/build/pdf.worker.min.js'),'pdf-lib.min.js':require.resolve('pdf-lib/dist/pdf-lib.min.js')};
(async()=>{
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'studio-check-')),browser=await chromium.launch({headless:true});
 try{
 const raw=await L.PDFDocument.create();for(let i=0;i<2;i++){const p=raw.addPage([612,792]);p.drawText('Synthetic sheet '+(i+1),{x:36,y:744,size:16});}
 const bytes=await raw.save(),file=path.join(temp,'synthetic.pdf');await fs.writeFile(file,bytes);
 const ctx=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
 await ctx.route('https://cdnjs.cloudflare.com/**',async route=>{const name=new URL(route.request().url()).pathname.split('/').pop();if(cdn[name])await route.fulfill({path:cdn[name],contentType:'application/javascript',headers:{'access-control-allow-origin':'*'}});else await route.abort();});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(base+'AHT_integrated_design_studio_pilot.html');await page.locator('#start').click();await page.locator('#pdfFile').setInputFiles(file);
 await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Drawing opened'),{},{timeout:30000});
 const pos=async (fx,fy)=>{const r=await page.locator('#stage').boundingBox();return {x:r.x+r.width*fx,y:r.y+r.height*fy};};
 const place=async(label,fx,fy)=>{await page.locator('#palette button').filter({hasText:label}).first().click();const p=await pos(fx,fy);await page.mouse.click(p.x,p.y);};
 await page.locator('#paletteSearch').fill('Discrete PIR');assert.equal(await page.locator('#palette button').count(),1);await page.locator('#paletteSearch').clear();await place('Keypad – 4 button',.3,.3);await place('Discrete PIR (ceiling)',.5,.4);await page.locator('#duplicate').click();assert.equal(await page.locator('#overlay [data-d="lighting"]').count(),3);await page.locator('#undo').click();assert.equal(await page.locator('#overlay [data-d="lighting"]').count(),2);
 assert.equal(await page.locator('#overlay [data-d="lighting"]').count(),2);
 await page.locator('#layersSolo').click();assert.equal(await page.locator('#overlay [data-d]:not([data-d="lighting"])').count(),0);await page.locator('#layersAll').click();assert.equal(await page.locator('#layers .layerCount').count(),6);
 const transform=await page.locator('#stage').evaluate(e=>e.style.transform);
 await page.locator('#devices').click();assert.equal(await page.locator('#stage').evaluate(e=>e.style.transform),transform);
 await place('Crestron Touch Panel',.3,.65);await place('TV / Display',.6,.6);
 assert.equal(await page.locator('#overlay [data-d="devices"]').count(),2);
 await page.locator('#shades').click();await place('Roller, motorized (sheer)',.2,.2);const end=await pos(.65,.22);await page.mouse.click(end.x,end.y);await place('Shade head-end (MWT H-E)',.7,.35);assert.equal(await page.locator('#overlay [data-d="shades"]').count(),2);await page.locator('#access').click();await place('Door / Opening',.75,.67);await page.locator('#doorCode').fill('D-101');await page.locator('#doorCode').press('Tab');await page.locator('#roomName').fill('Office');await page.locator('#roomName').press('Tab');await place('Card / credential reader',.8,.72);assert.equal(await page.locator('#overlay [data-d="access"]').count(),2);await page.locator('#cctv').click();await place('Camera Pole (multi-head)',.25,.8);await place('LiDAR 360° Coverage',.5,.82);await place('Senstar Omnitrax Perimeter',.2,.9);const corner=await pos(.7,.9);await page.mouse.click(corner.x,corner.y);await page.locator('#finishRoute').click();assert.equal(await page.locator('#overlay [data-d="cctv"]').count(),3);await page.locator('#wifi').click();await place('Ceiling AP',.45,.45);await page.locator('#wifiEditRadio').selectOption('5');await page.locator('#wifi_strong').fill('12');await page.locator('#wifi_strong').press('Tab');await place('Pole AP (omni)',.25,.8);await page.locator('#wifiCopyPoles').click();await place('Line obstruction',.1,.5);const wend=await pos(.65,.5);await page.mouse.click(wend.x,wend.y);assert.equal(await page.locator('#overlay [data-d="wifi"]').count(),4);await page.locator('#devices').click();
 for(const poly of await page.locator('#overlay [data-d] polygon').all())assert(!/NaN|Infinity/.test(await poly.getAttribute('points')));
 await page.locator('#page').selectOption('2');await page.waitForFunction(()=>!document.querySelector('#page').disabled);await place('Crestron Touch Panel',.45,.4);
 await page.locator('#keyEnabled').check();await page.locator('#page').selectOption('1');await page.waitForFunction(()=>!document.querySelector('#page').disabled);
 const save=async(id)=>{const [download]=await Promise.all([page.waitForEvent('download',{timeout:30000}),page.locator('#'+id).click()]);const f=path.join(temp,download.suggestedFilename());await download.saveAs(f);return f;};
 const lf=await save('exportLighting'),df=await save('exportDevices'),mf=await save('master'),sf=await save('exportShades'),af=await save('exportAccess'),cf=await save('exportCCTV'),wf=await save('exportWifi');
 const wi=JSON.parse(await fs.readFile(wf,'utf8'));assert.equal(wi.tool,'AHT Wi-Fi Heat Map');assert.equal(wi.version,5);assert.equal(wi.devices.length,2);assert.equal(wi.walls.length,1);assert.equal(wi.poles.length,1);assert.equal(wi.devices[0].zoneRanges['5'].strong,12);assert.equal(wi.devices[1].x,wi.poles[0].x);
 const cc=JSON.parse(await fs.readFile(cf,'utf8'));assert.equal(cc.tool,'CCTV');assert.equal(cc.version,7);assert.equal(cc.markers.length,3);assert.equal(cc.markers[0].heads.length,3);assert.equal(cc.markers[2].pts.length,2);
 const ac=JSON.parse(await fs.readFile(af,'utf8'));assert.equal(ac.tool,'Access');assert.equal(ac.markers.length,2);assert.equal(ac.markers[1].doorRef,ac.markers[0].id);assert.equal(ac.markers[0].doorCode,'D-101');assert.equal(ac.markers[1].roomName,'Office');
 const sh=JSON.parse(await fs.readFile(sf,'utf8'));assert.equal(sh.tool,'Shades');assert.equal(sh.markers.length,2);assert.equal(sh.markers[0].y,sh.markers[0].y2);assert(sh.markers[0].x2>sh.markers[0].x);
 const l=JSON.parse(await fs.readFile(lf,'utf8')),d=JSON.parse(await fs.readFile(df,'utf8')),m=JSON.parse(await fs.readFile(mf,'utf8'));
 assert.equal(await page.locator('#scale').inputValue(),'0.25');
 await page.locator('#revisionFiles').setInputFiles([file,mf]);await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Saved Studio revision opened'));assert.equal(await page.locator('#overlay [data-d="lighting"]').count(),2);
 const bad=path.join(temp,'wrong.json');await fs.writeFile(bad,JSON.stringify({...m,source:{...m.source,pdfHash:'bad'}}));await page.locator('#revisionFiles').setInputFiles([file,bad]);await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Source PDF differs'));assert.equal(await page.locator('#overlay [data-d="lighting"]').count(),2);
 assert.equal(l.markers.length,2);assert.equal(d.markers.length,3);assert.equal(d.markers.filter(x=>x.type==='touchpanel').length,2);assert.equal(l.pdfHash,d.pdfHash);assert.equal(m.disciplines.devices.markers.length,3);
 await page.locator('#start_devices').uncheck();const pdf=await L.PDFDocument.load(await fs.readFile(await save('pdfLayered')));
 assert.equal(pdf.getPageCount(),2);const props=pdf.catalog.lookup(L.PDFName.of('OCProperties'),L.PDFDict),groups=props.lookup(L.PDFName.of('OCGs'),L.PDFArray);const names=groups.asArray().map(ref=>pdf.context.lookup(ref,L.PDFDict).lookup(L.PDFName.of('Name')).decodeText());
 assert(names.includes('Lighting / Keypads / PIR'));assert(names.includes('Device Locations'));
 await page.locator('#include_devices').uncheck();const excluded=await L.PDFDocument.load(await fs.readFile(await save('pdfLayered')));const xp=excluded.catalog.lookup(L.PDFName.of('OCProperties'),L.PDFDict);const xn=xp.lookup(L.PDFName.of('OCGs'),L.PDFArray).asArray().map(ref=>excluded.context.lookup(ref,L.PDFDict).lookup(L.PDFName.of('Name')).decodeText());assert(!xn.includes('Device Locations'));
 await page.locator('#packageDiscipline').selectOption('devices');await page.locator('#buildPackage').click();await page.waitForFunction(()=>document.querySelectorAll('#packageLinks a').length===3);assert.equal(await page.locator('#packageLinks a').count(),3);
 // Load via the exact production-style revision entry point in each branch editor, then save its work.
 for(const [editor,work] of [['AHT_pir_tool_flow_v9_9.html',l],['AHT_device_locations_pilot_v1.html',d],['AHT_shades_tool_pilot_v3.html',sh],['AHT_access_workflow_pilot_v3.html',ac],['AHT_cctv_workflow_pilot_v3.html',cc]]){
 const standalone=await ctx.newPage();standalone.on('dialog',x=>x.accept());standalone.on('pageerror',e=>errors.push(editor+': '+e.message));await standalone.goto(base+editor);
 await standalone.evaluate(async({b,w})=>{await window.AHTOpenSavedRevision(new File([new Uint8Array(b)],w.pdfName,{type:'application/pdf'}),w);},{b:Array.from(bytes),w:work});
 const out=await standalone.evaluate(async()=>{let saved;const old=window.AHTNamedExport.capture;window.AHTNamedExport.capture=(n,b)=>{saved=b;return true;};try{document.getElementById('saveBtn').onclick();return JSON.parse(await saved.text());}finally{window.AHTNamedExport.capture=old;}});
 assert.equal(out.markers.length,work.markers.length);assert.deepEqual(out.markers.map(x=>[x.type,x.page,x.x,x.y,x.x2,x.y2,x.doorRef,x.doorCode]),work.markers.map(x=>[x.type,x.page,x.x,x.y,x.x2,x.y2,x.doorRef,x.doorCode]));await standalone.close();
 }
 const ws=await ctx.newPage();ws.on('dialog',x=>x.accept());ws.on('pageerror',e=>errors.push('Wi-Fi: '+e.message));await ws.goto(base+'AHT_wifi_heatmap_pilot_v1.html');
 await ws.evaluate(async({b,w})=>window.AHTOpenSavedRevision(new File([new Uint8Array(b)],w.pdfName,{type:'application/pdf'}),w),{b:Array.from(bytes),w:wi});
 const wo=await ws.evaluate(async()=>{let saved;const old=window.AHTNamedExport.capture;window.AHTNamedExport.capture=(n,b)=>{saved=b;return true;};try{document.getElementById('saveBtn').onclick();return JSON.parse(await saved.text());}finally{window.AHTNamedExport.capture=old;}});assert.deepEqual(wo.devices,wi.devices);assert.deepEqual(wo.walls,wi.walls);assert.deepEqual(wo.poles,wi.poles);await ws.close();
 assert.deepEqual(errors,[]);console.log('Studio browser, PDF and standalone JSON round-trip checks passed.');
 }finally{await browser.close();await fs.rm(temp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
