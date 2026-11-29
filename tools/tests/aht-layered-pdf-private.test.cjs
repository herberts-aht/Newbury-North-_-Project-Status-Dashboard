const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const helper=fs.readFileSync(path.join(__dirname,'..','..','js','aht-layered-pdf-access.js'),'utf8');
const server=fs.readFileSync(path.join(__dirname,'..','..','api','src','functions','layered-pdf-access.js'),'utf8');
const cctv=fs.readFileSync(path.join(__dirname,'..','AHT_cctv_workflow_pilot_v3.html'),'utf8');
const shell=fs.readFileSync(path.join(__dirname,'..','..','index.html'),'utf8');
function browser(actor,authorized=true){
  const calls=[];
  const window={getAhtAiAccessToken:async()=> 'jwt.test'};
  const ctx={window,currentUser:actor,console:{warn:()=>{}},fetch:async (url,options)=>{
    calls.push({url,options});
    return {ok:authorized,json:async()=>({authorized})};
  }};
  vm.runInNewContext(helper,ctx);
  return {access:window.AHTLayeredPdfAccess,calls};
}
test('only the signed-in internal System Owner can request private layered export',async()=>{
 const owner={isSystemOwner:true,isInternal:true,active:true,entraUserType:'Member'};
 const guest={...owner,entraUserType:'Guest'};
 const unapproved={...owner,isSystemOwner:false};
 for(const actor of [null,guest,unapproved,{...owner,active:false}]){
   const b=browser(actor);
   assert.equal(b.access.eligible(),false);
   assert.equal(await b.access.check(),false);
   assert.equal(b.calls.length,0);
 }
 const b=browser(owner);
 assert.equal(b.access.eligible(),true);
 assert.equal(await b.access.check(),true);
 assert.equal(b.calls.length,1);
 assert.equal(b.calls[0].url,'/api/layered-pdf-access');
 assert.equal(b.calls[0].options.headers['X-AHT-Access-Token'],'Bearer jwt.test');
});
test('private layer authorization denies an API failure or an explicit denial',async()=>{
 const owner={isSystemOwner:true,isInternal:true,active:true};
 assert.equal(await browser(owner,false).access.check(),false);
 const w={getAhtAiAccessToken:async()=>{throw Error('interactive required');}};
 vm.runInNewContext(helper,{window:w,currentUser:owner,console:{warn:()=>{}},fetch:()=>{throw Error('should not fetch');}});
 assert.equal(await w.AHTLayeredPdfAccess.check(),false);
});
test('server checks verified Microsoft identity, never accepts a caller-supplied role',async()=>{
 let handler,authorizedUser=null,verifiedEnv=null;
 const app={http:(name,entry)=>{assert.equal(name,'layered-pdf-access');handler=entry.handler;}};
 const requireMock=name=>name==='@azure/functions'?{app}:{
   authenticateApiRequest:async (req,env)=>{
     verifiedEnv=env;return authorizedUser?{ok:true,userId:authorizedUser}:{ok:false,status:401};
   }
 };
 vm.runInNewContext(server,{require:requireMock,process:{env:{}},console:{warn:()=>{}}});
 assert.equal(typeof handler,'function');
 assert.equal((await handler({headers:new Map()})).status,403);
 authorizedUser='00000000-0000-0000-0000-000000000001';
 assert.equal((await handler({headers:new Map()})).status,403);
 authorizedUser='8feae494-8b0e-43a5-be9f-4bb6c5b36298';
 const success=await handler({headers:new Map()});
 assert.equal(success.status,200);
 assert.equal(success.jsonBody.authorized,true);
 assert.equal(verifiedEnv.AHT_AI_ALLOWED_USER_IDS,authorizedUser);
});
test('dashboard embeds owner check and editor defaults closed',()=>{
 assert.match(shell,/js\/aht-layered-pdf-access\.js/);
 assert.match(cctv,/id="pdfLayerBtn"[^>]*hidden disabled/);
 assert.match(cctv,/access\.eligible\(\)/);
 assert.match(cctv,/if\(layered&&!layeredPdfAuthorized\)/);
 assert.match(cctv,/window\.parent!==window\?window\.parent:null/);
 assert.match(helper,/getAhtAiAccessToken/);
});
