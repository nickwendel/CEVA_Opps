/* ---------- kept in this browser: loaded files in IndexedDB, the sample's test counts and sign-offs in localStorage ---------- */
function idb(mode,fn){return new Promise((res,rej)=>{let rq;try{rq=indexedDB.open("w2wctl",1)}catch(e){return rej(e)}rq.onupgradeneeded=()=>rq.result.createObjectStore("s");rq.onerror=()=>rej(rq.error);
  rq.onsuccess=()=>{try{const tx=rq.result.transaction("s",mode),r=fn(tx.objectStore("s"));tx.oncomplete=()=>res(r.result);tx.onerror=()=>rej(tx.error)}catch(e){rej(e)}}})}
let saveT;function persist(){clearTimeout(saveT);saveT=setTimeout(()=>{
  if(S.sample){try{localStorage.setItem("w2wctl-sample",JSON.stringify({tests:S.tests,signs:S.signs}))}catch(_){}return}
  const sites={};SITES.forEach(x=>{sites[x[0]]=dump(x[0])});
  idb("readwrite",st=>st.put({v:2,site:S.site,sites,cost:[...S.cost],lenovo:S.lenovo,files:S.files,fmeta:S.fmeta},"state")).catch(()=>{})},400)}
function fill(w,d){w.bins=new Map((d.bins||[]).map(r=>[r[0],{t:r[1]}]));w.base=d.base||[];w.docs=new Map((d.docs||[]).map(g=>[g.k,g]));w.loads=d.loads||[];w.tasks=d.tasks||null;w.start=d.start||0;w.off=new Set(d.off||[]);w.offSet=d.offSet!==false;w.tests=d.tests||[];w.signs=d.signs||{}}
async function restore(){try{const d=await idb("readonly",st=>st.get("state"));if(!d||!d.files)return false;
    clearAll();const sites=d.v===2?d.sites:{US04:d};S.site=d.v===2&&d.site||"US04";S.cost=new Map(d.cost||[]);S.lenovo=d.lenovo||null;
    for(const k in sites){const w=into(k);fill(w,sites[k]);if(k!==S.site){w.files=sites[k].files||{};w.fmeta=sites[k].fmeta||{}}}
    S.files=Object.assign(S.files,d.v===2?Object.assign({},d.files):d.files);S.fmeta=d.fmeta||{};S.sample=false;build();render();return true}catch(_){return false}}
