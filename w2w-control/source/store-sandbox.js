/* ---------- kept in this browser: loaded files in IndexedDB, the sample's test counts and sign-offs in localStorage ---------- */
function idb(mode,fn){return new Promise((res,rej)=>{let rq;try{rq=indexedDB.open("w2wctl",1)}catch(e){return rej(e)}rq.onupgradeneeded=()=>rq.result.createObjectStore("s");rq.onerror=()=>rej(rq.error);
  rq.onsuccess=()=>{try{const tx=rq.result.transaction("s",mode),r=fn(tx.objectStore("s"));tx.oncomplete=()=>res(r.result);tx.onerror=()=>rej(tx.error)}catch(e){rej(e)}}})}
let saveT;function persist(){clearTimeout(saveT);saveT=setTimeout(()=>{
  if(S.sample){try{localStorage.setItem("w2wctl-sample",JSON.stringify({tests:S.tests,signs:S.signs}))}catch(_){}return}
  idb("readwrite",st=>st.put({bins:[...S.bins].map(([b,v])=>[b,v.t]),base:S.base,cost:[...S.cost],docs:[...S.docs.values()],loads:S.loads,files:S.files,start:S.start,off:[...S.off],tasks:S.tasks,tests:S.tests,signs:S.signs,lenovo:S.lenovo,fmeta:S.fmeta},"state")).catch(()=>{})},400)}
async function restore(){try{const d=await idb("readonly",st=>st.get("state"));if(!d||!d.files)return false;
    clearAll();d.bins.forEach(r=>S.bins.set(r[0],{t:r[1]}));S.base=d.base||[];S.cost=new Map(d.cost||[]);(d.docs||[]).forEach(g=>S.docs.set(g.k,g));S.loads=d.loads||[];S.files=Object.assign(S.files,d.files);S.start=d.start||0;
    S.off=new Set(d.off||[]);S.offSet=true;S.tasks=d.tasks||null;S.tests=d.tests||[];S.signs=d.signs||{};S.lenovo=d.lenovo||null;S.fmeta=d.fmeta||{};S.sample=false;build();render();return true}catch(_){return false}}

