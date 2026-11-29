'use strict';
// Owner-only rollout check for AHT layered PDF export.
// Authorization is enforced using a verified Entra access token. This endpoint
// returns only a boolean; the access token remains in the authenticated dashboard.
const {app}=require('@azure/functions');
const {authenticateApiRequest}=require('../lib/entra-auth');
const OWNER_OID='8feae494-8b0e-43a5-be9f-4bb6c5b36298';
const HEADERS={'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
app.http('layered-pdf-access',{
  methods:['POST'],authLevel:'anonymous',route:'layered-pdf-access',
  handler:async request=>{
    // The existing API validator verifies the Microsoft signature, audience,
    // tenant, client application, delegated scope and Entra object identity.
    // Override its per-API authorization list with the single approved owner,
    // so this feature does NOT depend on AI-user entitlements.
    const result=await authenticateApiRequest(request,{
      ...process.env,AHT_AI_ALLOWED_USER_IDS:OWNER_OID
    });
    if(!result.ok||result.userId!==OWNER_OID)
      return {status:403,jsonBody:{authorized:false},headers:HEADERS};
    return {status:200,jsonBody:{authorized:true},headers:HEADERS};
  }
});
