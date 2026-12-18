async function loadSample(){S.busy="Reading the sample…";render();
  try{const R=await (await fetch("sample.json")).json();const L=[],K=[];let meta={};
    for(const r of R){if(r[0]==="l")L.push([r[1],r[2]?new Date(r[2]).getTime():0,r[3],r[4],r[5],r[6],r[7],r[8],r[9],r[10],r[11]]);else if(r[0]==="k")K.push([r[1],r[2]]);else if(r[0]==="meta")meta=r[1]}
    S.lines=L;S.cost=new Map();setCost(K);S.meta={file:meta.file,cost:meta.cost,lines:meta.lines,skipT:meta.skipT,skipL:meta.skipL,first:new Date(meta.first).getTime(),last:new Date(meta.last).getTime()};
    S.sample=true;S.busy="";build();render()}
  catch(e){S.busy="The sample could not be read. Load your own export under Data.";S.view="data";render()}}
/* own files are kept in this browser (IndexedDB) so a reload does not lose them */
function idb(mode,fn){return new Promise((res,rej)=>{let rq;try{rq=indexedDB.open("postchg",1)}catch(e){return rej(e)}rq.onupgradeneeded=()=>rq.result.createObjectStore("s");rq.onerror=()=>rej(rq.error);
  rq.onsuccess=()=>{try{const tx=rq.result.transaction("s",mode),r=fn(tx.objectStore("s"));tx.oncomplete=()=>res(r.result);tx.onerror=()=>rej(tx.error)}catch(e){rej(e)}}})}
function persist(){
  idb("readwrite",st=>st.put({v:1,sample:S.sample,lines:S.sample?null:S.lines,cost:[...S.cost],meta:S.meta},"state")).catch(()=>{})}
async function restore(){try{const d=await idb("readonly",st=>st.get("state"));if(!d||d.v!==1||d.sample||!d.lines)return false;
    S.lines=d.lines;S.cost=new Map(d.cost||[]);S.meta=d.meta||{};S.sample=false;build();render();return true}catch(_){return false}}
$("resetBtn").addEventListener("click",async()=>{const b=$("resetBtn");
  if(!b.dataset.sure){b.dataset.sure="1";b.textContent="Press again to drop your loaded files";setTimeout(()=>{delete b.dataset.sure;b.textContent="Reload the sample"},5000);return}
  delete b.dataset.sure;b.textContent="Reload the sample";try{await idb("readwrite",st=>st.delete("state"))}catch(_){}loadSample()});

