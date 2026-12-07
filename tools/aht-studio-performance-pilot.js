/* Frame-local page indexing and bounded geometry cache. No persisted state. */
(function(root){'use strict';
function create(){let entries=new Map(),next=null,hits=0,misses=0;
 return {begin(){next=new Map();},get(key,signature,build){if(!next)throw Error('Begin cache frame first.');const entry=entries.get(key);if(entry&&entry.signature===signature){hits++;next.set(key,entry);return entry.value;}misses++;const value=build();next.set(key,{signature,value});return value;},end(){entries=next||new Map();next=null;},clear(){entries.clear();next=null;},stats(){return {entries:entries.size,hits,misses};}};
}
function index(state,keys){const pages=new Map();for(const d of keys)for(const m of state.disciplines[d].markers){const p=m.page||1;if(!pages.has(p))pages.set(p,{});const row=pages.get(p);(row[d]||(row[d]=[])).push(m);}return pages;}
function signature(value){return JSON.stringify(value);}
root.StudioPerformance={create,index,signature};
})(typeof window!=='undefined'?window:globalThis);
