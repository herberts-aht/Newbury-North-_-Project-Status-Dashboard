/* Revision handoff contract: independent standalone-compatible packages.
   No network calls; SharePoint destination authorization remains in dashboard. */
(function(root){'use strict';
const tools={lighting:'Lighting Keypads PIR',devices:'Device Locations',shades:'Shades & Drapery',access:'Access Control',cctv:'CCTV',wifi:'Wi-Fi Heat Map',master:'Integrated Design Studio'};
function stem(s){const v=String(s||'').trim().replace(/[~"#%&*:<>?\/\\{|}\x00-\x1f]/g,'_').replace(/[. ]+$/,'');if(!v||v.length>150||v==='.')throw Error('Enter a valid revision name (150 characters maximum).');return v;}
function plan(name,discipline){if(!Object.hasOwn(tools,discipline))throw Error('Unknown discipline package.');const base=stem(name)+'_'+({lighting:'Lighting_PIR',devices:'Device_Locations',shades:'Shades_Drapery',access:'Access_Control',cctv:'CCTV_Perimeter',wifi:'WiFi_Heat_Map',master:'Studio'}[discipline]);return {stem:base,tool:tools[discipline],files:[{kind:'marked-up',name:base+'.pdf'},{kind:'editable',name:base+'.json'},{kind:'source',name:base+'_Clean.pdf'}]};}
async function build({name,discipline,state,sourceBytes,sourceDoc,allowed,partsFor,keyFor,coverageFor,includeCoverage=false,includeAttachedNotes=true,attachedNotesVisible=true,options}){
 const C=root.StudioCore,P=root.StudioPDF;C.identity(state.source);
 const p=plan(name,discipline),master=discipline==='master';
 const work=master?C.importMaster(state,state,allowed):C.exportDiscipline(state,discipline,allowed[discipline]);
 const chosen=master?options:{[discipline]:{include:true,visible:true}};
 const pdf=await P.build({bytes:sourceBytes,sourceDoc,state,options:chosen,layered:master,allowed,partsFor,keyFor,coverageFor,includeCoverage,includeAttachedNotes,attachedNotesVisible});
 const blobs=[new Blob([pdf],{type:'application/pdf'}),new Blob([JSON.stringify(work,null,2)],{type:'application/json'}),new Blob([sourceBytes],{type:'application/pdf'})];
 return {...p,sourceName:state.source.pdfName,files:p.files.map((f,i)=>({...f,blob:blobs[i]}))};
}
root.StudioPackages={plan,build,stem};
})(typeof window!=='undefined'?window:globalThis);
