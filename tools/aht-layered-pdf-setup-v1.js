/* AHT private layered-PDF export setup.
 * Changes only the export; never the on-plan drawing, working JSON or
 * existing standard PDF export. Owner gate remains in the CCTV tool.
 */
(function(root){
 'use strict';
 const STORAGE_KEY='aht:cctv:layered-pdf-setup:v1';
 const HIDDEN_DEFAULT=new Set(['coverage_borders','lidar_outlines']);
 const SIMPLE=new Set(['poles','cameras','coverage','lidar','omni']);
 const CAMERAS=new Set(['poles','cameras','coverage','coverage_borders']);
 const clean=v=>String(v||'').replace(/[\u0000-\u001F\u007F]/g,' ').trim().slice(0,72);
 function defaults(definitions){
   return definitions.map(d=>({id:d.id,name:clean(d.name),include:true,visible:!HIDDEN_DEFAULT.has(d.id)}));
 }
 function normalize(raw,definitions){
   const byId=new Map((Array.isArray(raw)?raw:[]).filter(x=>x&&typeof x.id==='string').map(x=>[x.id,x]));
   return defaults(definitions).map(base=>{
     const item=byId.get(base.id);
     return {...base,
       include:typeof item?.include==='boolean'?item.include:base.include,
       visible:typeof item?.visible==='boolean'?item.visible:base.visible,
       name:clean(item?.name)||base.name};
   });
 }
 function preset(name,previous,definitions){
   if(name==='reset')return defaults(definitions);
   return normalize(previous,definitions).map(x=>{
     if(name==='all')return {...x,include:true,visible:true};
     if(name==='simple')return {...x,include:SIMPLE.has(x.id),visible:SIMPLE.has(x.id)};
     if(name==='no_omni')return {...x,include:true,visible:x.id!=='omni'&&!HIDDEN_DEFAULT.has(x.id)};
     if(name==='no_lidar')return {...x,include:true,visible:x.id!=='lidar'&&x.id!=='lidar_outlines'&&x.id!=='coverage_borders'};
     if(name==='camera_review')return {...x,include:CAMERAS.has(x.id),visible:CAMERAS.has(x.id)&&x.id!=='coverage_borders'};
     return x;
   });
 }
 function exportOptions(rows,definitions){
   const included=normalize(rows,definitions).filter(r=>r.include);
   if(!included.length)throw Error('Select at least one layer to include in the PDF.');
   const seen=new Set();
   for(const row of included){
     if(!row.name)throw Error('Every included layer needs a name.');
     const n=row.name.toLowerCase();
     if(seen.has(n))throw Error('Included layers must have different names.');
     seen.add(n);
   }
   return {
     definitions:included.map(r=>({id:r.id,name:r.name})),
     visibility:Object.fromEntries(included.map(r=>[r.id,r.visible]))
   };
 }
 function readSaved(definitions,storageKey=STORAGE_KEY){
   try{
     const saved=root.localStorage?.getItem(storageKey);
     if(saved)return normalize(JSON.parse(saved),definitions);
   }catch(error){/* disabled storage or stale data */}
   return defaults(definitions);
 }
 function remember(rows,definitions,storageKey=STORAGE_KEY){
   try{root.localStorage?.setItem(storageKey,JSON.stringify(normalize(rows,definitions)));}
   catch(error){/* PDF export still works without localStorage */}
 }
 function open({definitions,onExport,storageKey=STORAGE_KEY,customPresets=null,help=null}={}){
   if(!Array.isArray(definitions)||!definitions.length||typeof onExport!=='function')
     throw Error('Layer export setup needs definitions and an export callback.');
   const doc=root.document;
   if(!doc?.createElement)throw Error('Editor document unavailable.');
   const dialog=doc.createElement('dialog');
   dialog.className='aht-layer-export-dialog';
   dialog.setAttribute('aria-labelledby','ahtLayerSetupTitle');
   dialog.innerHTML=[
     '<form class="aht-layer-export-panel">',
     '<header class="aht-layer-export-head"><div>',
     '<h2 id="ahtLayerSetupTitle">Layered PDF Export Setup</h2>',
     '<p>Choose what the recipient can switch on or off. Your working drawing and JSON stay unchanged.</p>',
     '</div><button type="button" class="aht-layer-export-close" data-close aria-label="Close">×</button></header>',
     '<div class="aht-layer-export-preset"><span>Quick presets</span><div class="aht-layer-export-preset-buttons">',
     '<button type="button" data-preset="all">Everything On</button>',
     '<button type="button" data-preset="simple">Client Simplified</button>',
     '<button type="button" data-preset="no_omni">Start Without OmniTrax</button>',
     '<button type="button" data-preset="no_lidar">Start Without LiDAR</button>',
     '<button type="button" data-preset="camera_review">Cameras Only</button>',
     '<button type="button" data-preset="reset">Reset Defaults</button>',
     '</div></div>',
     '<div class="aht-layer-export-tablewrap"><table class="aht-layer-export-table">',
     '<thead><tr><th scope="col">Include in PDF</th><th scope="col">Start visible</th>',
     '<th scope="col">PDF layer name</th></tr></thead><tbody></tbody></table></div>',
     '<p class="aht-layer-export-help"><strong>Include</strong> makes a layer available to the recipient. ',
     '<strong>Start visible</strong> determines the opening view. Included but initially hidden ',
     'layers can be switched on in Adobe Acrobat or Bluebeam; excluded content cannot. ',
     'The architectural base remains visible.</p>',
     '<p class="aht-layer-export-help">Export visibility is independent of global tool visibility. ',
     'Individual device settings (such as a camera with no viewing area or a LiDAR with its ',
     'own outline disabled) still apply. The combined Drawing Key may show symbols ',
     'from other hidden layers.</p>',
     '<footer class="aht-layer-export-footer">',
     '<div class="aht-layer-export-status" aria-live="polite"></div>',
     '<div class="aht-layer-export-actions"><button type="button" data-close>Cancel</button>',
     '<button type="submit" class="aht-layer-export-download">Download Layered PDF</button></div>',
     '</footer></form>'
   ].join('');
   let state=readSaved(definitions,storageKey),busy=false;
   if(customPresets){const wrap=dialog.querySelector('.aht-layer-export-preset-buttons');wrap.replaceChildren();for(const p of customPresets){const button=doc.createElement('button');button.type='button';button.dataset.preset=p.id;button.textContent=p.label;wrap.append(button);}}
   if(help)dialog.querySelectorAll('.aht-layer-export-help')[1].textContent=help;
   const tbody=dialog.querySelector('tbody');
   const status=dialog.querySelector('.aht-layer-export-status');
   const submit=dialog.querySelector('.aht-layer-export-download');
   function message(text='',error=false){
     status.textContent=text;status.classList.toggle('error',error);
   }
   function collect(){
     return [...tbody.querySelectorAll('tr')].map(tr=>({
       id:tr.dataset.layerId,
       include:tr.querySelector('[data-include]').checked,
       visible:tr.querySelector('[data-visible]').checked,
       name:tr.querySelector('[data-name]').value
     }));
   }
   function summary(){
     const all=collect(),yes=all.filter(x=>x.include);
     message(yes.length+' of '+all.length+' layers included · '+yes.filter(x=>x.visible).length+' initially visible');
   }
   function render(){
     tbody.replaceChildren();
     for(const layer of state){
       const row=doc.createElement('tr');row.dataset.layerId=layer.id;
       const c1=doc.createElement('td'),c2=doc.createElement('td'),c3=doc.createElement('td');
       const include=doc.createElement('input');
       include.type='checkbox';include.checked=layer.include;include.dataset.include='';
       include.setAttribute('aria-label','Include '+layer.name);
       c1.append(include);
       const visible=doc.createElement('input');
       visible.type='checkbox';visible.checked=layer.visible;visible.disabled=!layer.include;
       visible.dataset.visible='';visible.setAttribute('aria-label','Start '+layer.name+' visible');
       c2.append(visible);
       const field=doc.createElement('input');
       field.type='text';field.maxLength=72;field.value=layer.name;
       field.dataset.name='';field.autocomplete='off';
       field.setAttribute('aria-label','PDF layer name for '+layer.name);
       c3.append(field);
       include.addEventListener('change',()=>{
         visible.disabled=!include.checked;row.classList.toggle('excluded',!include.checked);summary();
       });
       visible.addEventListener('change',summary);
       field.addEventListener('input',summary);
       row.classList.toggle('excluded',!layer.include);
       row.append(c1,c2,c3);tbody.append(row);
     }
     summary();
   }
   render();
   for(const button of dialog.querySelectorAll('[data-preset]')){
     button.addEventListener('click',()=>{
       if(busy)return;
       const custom=customPresets?.find(p=>p.id===button.dataset.preset);
       state=custom?.apply?normalize(custom.apply(collect()),definitions):preset(button.dataset.preset,collect(),definitions);render();
     });
   }
   function close(){if(!busy)dialog.close();}
   for(const button of dialog.querySelectorAll('[data-close]'))button.addEventListener('click',close);
   dialog.addEventListener('click',event=>{if(event.target===dialog)close();});
   dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
   dialog.addEventListener('close',()=>dialog.remove());
   dialog.querySelector('form').addEventListener('submit',async event=>{
     event.preventDefault();
     if(busy)return;
     const rows=collect();
     let options;
     try{options=exportOptions(rows,definitions);}
     catch(error){message(error.message,true);return;}
     busy=true;submit.disabled=true;submit.textContent='Building PDF…';
     try{
       const success=await onExport(options);
       if(success!==true){message('PDF was not exported. Check the tool status and retry.',true);return;}
       remember(rows,definitions,storageKey);
       dialog.close();
     }catch(error){message('Export failed: '+(error.message||error),true);}
     finally{busy=false;submit.disabled=false;submit.textContent='Download Layered PDF';}
   });
   doc.body.append(dialog);
   if(typeof dialog.showModal==='function')dialog.showModal();
   else dialog.setAttribute('open','');
   submit.focus();
   return dialog;
 }
 root.AHTLayerExportSetup=Object.freeze({defaults,normalize,preset,exportOptions,open,STORAGE_KEY});
})(window);