/* Studio rollout authorization: independent of standard markup tools. */
(function(root){'use strict';
function eligible(){try{const u=typeof currentUser==='undefined'?null:currentUser;return Boolean(u?.isSystemOwner===true&&u.active!==false&&u.isInternal!==false&&String(u.entraUserType||'').toLowerCase()!=='guest');}catch(_){return false;}}
async function check({interactive=false}={}){if(!eligible()||typeof root.getAhtAiAccessToken!=='function')return false;try{const token=await root.getAhtAiAccessToken({interactive});if(!token||!eligible())return false;const response=await fetch('/api/studio-access',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-AHT-Access-Token':'Bearer '+token},body:'{}'});return response.ok&&(await response.json())?.authorized===true&&eligible();}catch(_){return false;}}
root.AHTStudioAccess=Object.freeze({eligible,check});
})(window);
