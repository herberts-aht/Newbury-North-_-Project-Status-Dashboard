/* Shared drawing compatibility checks. Geometry is measured in native PDF points,
not zoomed screen coordinates. A matching sheet size is not proof of plan alignment. */
(function(root){
'use strict';
const name=s=>String(s||'').replace(/\\/g,'/').split('/').pop().trim().toLowerCase();
async function describe(doc,bytes){
 if(!doc)return {};
 const pageDimensions={};
 for(let i=1;i<=doc.numPages;i++){const p=await doc.getPage(i),v=p.getViewport({scale:1});pageDimensions[i]={width:v.width,height:v.height,rotation:Number(p.rotate)||0,view:Array.from(p.view||[])};}
 let pdfHash='';try{if(bytes&&root.crypto?.subtle){const hash=await root.crypto.subtle.digest('SHA-256',bytes.slice());pdfHash=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');}}catch(_){}
 return {pageCount:doc.numPages,pageDimensions,pdfHash};
}
function compare(source,dest,items=[]){
 const blocks=[],warnings=[];const src=source.pageDimensions||{},dst=dest.pageDimensions||{};
 if(source.pageCount!=null&&Number(source.pageCount)!==Number(dest.pageCount))blocks.push('Page count differs.');
 for(const m of items){const p=Number(m.page??1);if(!Number.isInteger(p)||p<1||p>dest.pageCount){blocks.push('Markup refers to an unavailable page.');break;}}
 for(const [p,a] of Object.entries(src)){const b=dst[p];if(!b||!Number.isFinite(Number(a.width))||!Number.isFinite(Number(a.height))||Math.abs(Number(a.width)-b.width)>1||Math.abs(Number(a.height)-b.height)>1){blocks.push('Page '+p+' dimensions differ.');continue;}
 if(a.rotation!=null&&Number(a.rotation)!==Number(b.rotation))blocks.push('Page '+p+' orientation differs.');
 if(Array.isArray(a.view)&&a.view.length===4&&Array.isArray(b.view)&&b.view.length===4&&a.view.some((v,i)=>Math.abs(v-b.view[i])>1))blocks.push('Page '+p+' crop/origin differs.');
 }
 if(!name(source.pdfName)||name(source.pdfName)!==name(dest.pdfName))warnings.push('PDF filename differs.');
 if(source.pdfHash&&dest.pdfHash&&source.pdfHash!==dest.pdfHash)warnings.push('PDF content differs.');
 if(!source.pdfHash||!dest.pdfHash||!source.pageCount||Object.keys(src).length!==Number(source.pageCount)||Object.values(src).some(a=>a.rotation==null||!Array.isArray(a.view)))warnings.push('Older or incomplete drawing metadata: compatibility cannot be fully verified.');
 return {blocks:[...new Set(blocks)],warnings};
}
function accept(source,dest,items=[],ask=root.confirm?.bind(root)){
 const result=compare(source,dest,items);
 if(result.blocks.length)throw Error('Import blocked: '+result.blocks.join(' '));
 if(!result.warnings.length)return true;
 return !!ask?.('Drawing compatibility warning\n\nSaved: '+(source.pdfName||'Unknown')+'\nOpen: '+(dest.pdfName||'Unknown')+'\n\n'+result.warnings.join('\n')+'\n\nVerify sheet order, scale, orientation and alignment before using these markups. Continue?');
}
async function acceptOwner(source,dest,items=[],ask=root.confirm?.bind(root)){
 const result=compare(source,dest,items);
 if(!result.blocks.length)return accept(source,dest,items,ask);
 const hard=result.blocks.filter(b=>b==='Page count differs.'||b==='Markup refers to an unavailable page.');
 if(hard.length)throw Error('Import blocked: '+hard.join(' '));
 let access;try{access=root.parent!==root?root.parent.AHTLayeredPdfAccess:null;}catch(_){}
 if(!access?.eligible?.())throw Error('Import blocked: '+result.blocks.join(' '));
 if(!ask?.('Advanced drawing alignment — System Owner only\n\nSaved: '+(source.pdfName||'Unknown')+'\nOpen: '+(dest.pdfName||'Unknown')+'\n\n'+[...result.blocks,...result.warnings].join('\n')+'\n\nCoordinates will be loaded unchanged. Verify each sheet and use Align Markups to Drawing before relying on positions. This is a review overlay, not an engineered plan. Continue with override?'))return false;
 if(!await access.check({interactive:false})&&!await access.check({interactive:true}))throw Error('System Owner verification required.');
 return true;
}
root.AHTDrawingCompatibility=Object.freeze({describe,compare,accept,acceptOwner});
})(typeof window!=='undefined'?window:globalThis);