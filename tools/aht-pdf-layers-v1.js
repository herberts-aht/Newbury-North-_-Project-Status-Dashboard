/* AHT layered PDF support (pdf-lib 1.17.1).
   Adds genuine PDF Optional Content Groups (OCGs), not flattened visibility variants.
   Existing base-plan content remains untouched and always visible.
   pdf-lib does not expose an official layer API, so this module uses its public
   low-level context/dictionary/operator classes. Keep isolated to layered export. */
(function(root){
  'use strict';
  const DEFAULT_LAYERS=[
    {id:'poles',name:'Camera Poles & Mounts'},
    {id:'cameras',name:'Cameras & Video Door Stations'},
    {id:'coverage',name:'Camera Viewing Areas - Fills'},
    {id:'coverage_borders',name:'Camera Viewing Angle Borders'},
    {id:'lidar',name:'LiDAR Detection'},
    {id:'lidar_outlines',name:'LiDAR 360 Dotted Outlines'},
    {id:'omni',name:'Senstar OmniTrax'},
    {id:'notes',name:'Notes & Proposed Changes'},
    {id:'key',name:'Drawing Key - Combined'}
  ];
  const optionalGroup=(doc,PDFLib,options={})=>{
    const {definitions=DEFAULT_LAYERS,visibility={}}=options;
    if(!doc||!PDFLib)throw Error('Layered PDF requires a PDF document and pdf-lib.');
    const {PDFName,PDFString,PDFDict,PDFArray,PDFOperator}=PDFLib;
    if(!PDFName||!PDFString||!PDFDict||!PDFArray||!PDFOperator)
      throw Error('This pdf-lib build does not support PDF optional content objects.');
    const ctx=doc.context,k=n=>PDFName.of(n);
    // Preserve optional content already present in a source architectural PDF.
    const existing=doc.catalog.lookupMaybe(k('OCProperties'),PDFDict);
    const props=existing||ctx.obj({});
    const ocgs=props.lookupMaybe(k('OCGs'),PDFArray)||ctx.obj([]);
    const config=props.lookupMaybe(k('D'),PDFDict)||ctx.obj({});
    const order=config.lookupMaybe(k('Order'),PDFArray)||ctx.obj([]);
    const on=config.lookupMaybe(k('ON'),PDFArray)||ctx.obj([]);
    const off=config.lookupMaybe(k('OFF'),PDFArray)||ctx.obj([]);
    const refs=new Map(), names=new Map(),pageProps=new WeakMap();
    for(const item of definitions){
      if(!item||!/^[a-z][a-z0-9_-]*$/.test(item.id)||refs.has(item.id))
        throw Error('Invalid or duplicate PDF layer id.');
      const ref=ctx.register(ctx.obj({Type:k('OCG'),Name:(PDFLib.PDFHexString?.fromText ? PDFLib.PDFHexString.fromText(item.name) : PDFString.of(item.name)),Intent:k('View')}));
      refs.set(item.id,ref);names.set(item.id,item.name);
      ocgs.push(ref);order.push(ref);
      if(visibility[item.id]===false)off.push(ref);else on.push(ref);
    }
    props.set(k('OCGs'),ocgs);
    config.set(k('Order'),order);
    config.set(k('ON'),on);
    config.set(k('OFF'),off);
    if(!config.has(k('BaseState')))config.set(k('BaseState'),k('ON'));
    props.set(k('D'),config);
    doc.catalog.set(k('OCProperties'),props);
    doc.catalog.set(k('PageMode'),k('UseOC'));
    // The source page may have inherited resources. The new Properties
    // dictionary is attached to the page, preserving fonts/XObjects.
    function registeredName(page,id){
      if(!refs.has(id))throw Error('Unknown PDF layer: '+id);
      let map=pageProps.get(page);
      if(!map){map=new Map();pageProps.set(page,map);}
      if(map.has(id))return map.get(id);
      const resources=page.node.normalizedEntries().Resources;
      let properties=resources.lookupMaybe(k('Properties'),PDFDict);
      if(!properties){properties=ctx.obj({});resources.set(k('Properties'),properties);}
      const name=properties.uniqueKey('AHT_'+id);
      properties.set(name,refs.get(id));
      map.set(id,name);
      return name;
    }
    function begin(page,id){
      const name=registeredName(page,id);
      // /OC /AHT_lidar BDC ... EMC; original drawing remains outside groups.
      page.pushOperators(PDFOperator.of('BDC',[k('OC'),name]));
    }
    function end(page){page.pushOperators(PDFOperator.of('EMC',[]));}
    function withLayer(page,id,draw){
      begin(page,id);
      try{return draw();}finally{end(page);}
    }
    return {definitions:definitions.map(x=>({...x})),refs,names,begin,end,withLayer};
  };
  root.AHTPdfLayers={create:optionalGroup,DEFAULT_LAYERS};
})(window);
