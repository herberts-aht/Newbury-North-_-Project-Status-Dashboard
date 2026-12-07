'use strict';
// Owner-approved private beta; optional environment switch can disable it. Never trust caller data or browser roles.
const {app}=require('@azure/functions');
const {authenticateApiRequest}=require('../lib/entra-auth');
const OWNER_OID='8feae494-8b0e-43a5-be9f-4bb6c5b36298';
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
app.http('studio-access',{methods:['POST'],authLevel:'anonymous',route:'studio-access',handler:async request=>{
 const deny={status:403,jsonBody:{authorized:false},headers};
 if(process.env.AHT_STUDIO_PILOT_ENABLED!==undefined&&process.env.AHT_STUDIO_PILOT_ENABLED!=='true')return deny;
 try{const result=await authenticateApiRequest(request,{...process.env,AHT_AI_ALLOWED_USER_IDS:OWNER_OID});return result.ok&&result.userId===OWNER_OID?{status:200,jsonBody:{authorized:true},headers}:deny;}catch(_){return deny;}
}});
