/* Shared owner-gated entry point for discipline PDF export. */
window.AHTDisciplineLayeredExport=Object.freeze({
 async authorized(interactive=false){try{const a=window.parent!==window?window.parent.AHTLayeredPdfAccess:null;return !!(a?.eligible?.()&&await a.check({interactive}));}catch(_){return false;}},
 install({definitions,storageKey,ready,onExport,status}){
 const btn=document.getElementById('pdfLayerBtn');if(!btn)return;
 try{if(window.parent===window||!window.parent.AHTLayeredPdfAccess?.eligible?.())return;}catch(_){return;}
 btn.hidden=false;btn.disabled=false;btn.style.display='block';
 btn.onclick=async()=>{if(!ready()){status('Choose a plan first.');return;}
 if(!await this.authorized()&&!await this.authorized(true)){status('System Owner verification required.');return;}
 try{window.AHTLayerExportSetup.open({definitions,storageKey,customPresets:[{id:'all',label:'Everything On'},{id:'clean',label:'Start Without Notes',apply:rows=>rows.map(r=>({...r,include:true,visible:!['notes','areas'].includes(r.id)}))},{id:'reset',label:'Reset Defaults'}],help:'Layer selection is independent of global drawing visibility. Individual device settings still apply. The combined drawing key follows editor settings. Access schedules are not included in layered exports.',onExport});}catch(e){status('Layer setup failed: '+e.message);}
 };
 }
});