/* Private pilot: the dashboard obtains and keeps the Entra API token.
 * Embedded editors receive only a yes/no authorization result, never tokens.
 * This is rollout gating for a client-side PDF feature, not DRM for a PDF.
 */
(function(root){
  'use strict';
  function signedInOwner(){
    let actor=null;
    try{actor=typeof currentUser==='undefined'?null:currentUser;}catch(_){}
    return Boolean(actor?.isSystemOwner===true&&actor.active!==false&&
      actor.isInternal!==false&&String(actor.entraUserType||'').toLowerCase()!=='guest');
  }
  async function check({interactive=false}={}){
    if(!signedInOwner()||typeof root.getAhtAiAccessToken!=='function')return false;
    try{
      const token=await root.getAhtAiAccessToken({interactive});
      if(!token)return false;
      const response=await fetch('/api/layered-pdf-access',{
        method:'POST',credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json','X-AHT-Access-Token':'Bearer '+token},
        body:'{}'
      });
      if(!response.ok)return false;
      const result=await response.json();
      return result?.authorized===true;
    }catch(error){
      // Fail closed if identity is missing, the API is not deployed or the
      // Microsoft account needs renewed permission. Standard export remains.
      console.warn('Layered PDF pilot authorization unavailable:',error?.message||error);
      return false;
    }
  }
  root.AHTLayeredPdfAccess=Object.freeze({check,eligible:signedInOwner});
})(window);
