/* ---------- saved for the team: Firestore collection w2wc in the shared project ----------
   meta    start, zones left out, file names, who loaded each file and when, and for each data set the generation and piece count
   audit   the test counts and the sign-offs
   {set}-{generation}-{i}   the data sets (baseline, costs, count documents, tasks, Lenovo workbook): JSON, gzipped, base64, in pieces
   One listener on meta and one on audit. A data set is read again only when its generation changes. */
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import * as Fs from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {FIREBASE_CONFIG} from "../assets/firebase-config.js";
import {loadAccess,QUOTA,isQuota} from "../assets/access.js";
const fb=initializeApp(FIREBASE_CONFIG),auth=getAuth(fb),fs=Fs.getFirestore(fb),COL="w2wc",PIECE=700000,ref=id=>Fs.doc(fs,COL,id);
async function pack(v){const u=new Uint8Array(await new Response(new Blob([JSON.stringify(v)]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
  let b="";for(let i=0;i<u.length;i+=32768)b+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(b)}
async function unpack(t){const bin=atob(t),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).text())}
const further=(o,g)=>o.ts>g.ts||(o.ts===g.ts&&(RANK[o.st]||0)>=(RANK[g.st]||0));
/* Each data set holds both warehouses: {v:2,sites:{US04:…,US06:…}}. A set saved before the second warehouse existed is the
   US04 part alone. */
const NAMES=SITES.map(x=>x[0]),per=(d,isOld)=>d&&d.v===2&&d.sites?d.sites:{US04:isOld?d:undefined};
const SETS={
  base:{files:["bins","stock"],get:()=>{const o={};NAMES.forEach(k=>{const x=dump(k);o[k]={bins:x.bins,base:x.base}});return {v:2,sites:o}},
    put:d=>{const P=per(d,true);NAMES.forEach(k=>{const w=into(k),x=P[k]||{};w.bins=new Map((x.bins||[]).map(r=>[r[0],{t:r[1]}]));w.base=x.base||[]})},drop:()=>NAMES.forEach(k=>{const w=into(k);w.bins=new Map();w.base=[]})},
  cost:{files:["cost"],get:()=>[...S.cost],put:d=>{S.cost=new Map(d)},drop:()=>{S.cost=new Map()}},
  /* count documents: when this browser holds a load that is not saved yet, the saved set is merged in, not swapped in */
  docs:{files:["counts"],get:()=>{const o={};NAMES.forEach(k=>{o[k]=dump(k).docs});return {v:2,sites:o}},
    put:(d,merge)=>{const P=per(d,true);NAMES.forEach(k=>{const w=into(k);if(!merge)w.docs=new Map();(P[k]||[]).forEach(g=>{const o=w.docs.get(g.k);if(!o||!further(o,g))w.docs.set(g.k,g)})})},drop:()=>NAMES.forEach(k=>{into(k).docs=new Map()})},
  tasks:{files:["tasks"],get:()=>{const o={};NAMES.forEach(k=>{o[k]=dump(k).tasks||[]});return {v:2,sites:o}},
    put:d=>{const P=per(d,true);NAMES.forEach(k=>{const x=P[k]||[];into(k).tasks=x.length?x:null})},drop:()=>NAMES.forEach(k=>{into(k).tasks=null})},
  lenovo:{files:["lenovo"],get:()=>S.lenovo,put:d=>{S.lenovo=d||null},drop:()=>{S.lenovo=null}}};
const have={},dirty=new Set();let remote=null,uid="",chain=Promise.resolve(),saveT,ready=false;
const queue=fn=>(chain=chain.then(fn).catch(e=>{console.error(e)}));
function persist(...kinds){if(!S.canEdit)return;kinds.forEach(k=>dirty.add(k));clearTimeout(saveT);saveT=setTimeout(()=>queue(save),400)}
const signedOff=g=>["ic","ops","cust"].every(k=>g&&g[k]);
/* the small facts of a warehouse that live in meta: US04 at the top level (where they were before), the others under sites */
function facts(k,withSetup){const x=dump(k),o={files:x.files,fmeta:x.fmeta,loads:x.loads.slice(0,30),done:signedOff(x.signs)};if(withSetup){o.start=x.start;o.off=x.off;o.offSet=x.offSet}return o}
async function save(){const ks=[...dirty];dirty.clear();if(!ks.length||!uid)return;
  try{const m={u:Date.now(),by:uid},old=[];
    for(const k of ks){const D=SETS[k];if(!D)continue;const t=await pack(D.get()),gen=Date.now().toString(36),n=Math.max(1,Math.ceil(t.length/PIECE));
      for(let i=0;i<n;i++)await Fs.setDoc(ref(k+"-"+gen+"-"+i),{d:t.slice(i*PIECE,(i+1)*PIECE)});
      const o=remote&&remote.blobs&&remote.blobs[k];if(o)old.push([k,o]);(m.blobs=m.blobs||{})[k]={gen,n};have[k]=gen}
    if(ks.includes("audit")){const a={u:Date.now(),by:uid};NAMES.forEach((k,i)=>{const x=dump(k);a["tests"+(i?k:"")]=JSON.stringify(x.tests);a["signs"+(i?k:"")]=x.signs});await Fs.setDoc(ref("audit"),a)}
    const setup=ks.includes("meta");NAMES.forEach((k,i)=>{const f=facts(k,setup);if(i)(m.sites=m.sites||{})[k]=f;else Object.assign(m,f)});
    m.files=Object.assign({},m.files,{cost:S.files.cost||"",lenovo:S.files.lenovo||""});if(S.fmeta.cost)m.fmeta.cost=S.fmeta.cost;if(S.fmeta.lenovo)m.fmeta.lenovo=S.fmeta.lenovo;
    await Fs.setDoc(ref("meta"),m,{merge:true});
    for(const [k,o] of old)for(let i=0;i<o.n;i++)Fs.deleteDoc(ref(k+"-"+o.gen+"-"+i)).catch(()=>{})}
  catch(e){console.error(e);ks.forEach(k=>dirty.add(k));toast(isQuota(e)?QUOTA:e&&e.code==="permission-denied"?"That was not saved: your access does not allow it. A new baseline needs full access.":"That was not saved. Check the network; it is tried again with your next change.",9000)}}
async function readSet(k,b){const P=await Promise.all(Array.from({length:b.n},(_,i)=>Fs.getDoc(ref(k+"-"+b.gen+"-"+i))));
  if(P.some(x=>!x.exists()))throw new Error("piece missing");return unpack(P.map(x=>x.data().d).join(""))}
async function onMeta(snap){if(snap.metadata.hasPendingWrites)return;const d=snap.exists()?(snap.data()||{}):null;remote=d;
  if(!d){if(!dirty.size){const site=S.site;clearAll();S.site=site;for(const k in have)delete have[k]}}
  else{NAMES.forEach((k,i)=>{const x=i?(d.sites&&d.sites[k])||{}:d,w=into(k);
      if(!dirty.has("meta")){w.start=+x.start||0;w.off=new Set(x.off||[]);w.offSet=!!x.offSet}
      if(!dirty.size){const f=Object.assign({bins:"",stock:"",counts:"",tasks:""},pickOwn(x.files)),fm=pickOwn(x.fmeta);
        if(w===S){f.cost=d.files&&d.files.cost||"";f.lenovo=d.files&&d.files.lenovo||"";if(d.fmeta&&d.fmeta.cost)fm.cost=d.fmeta.cost;if(d.fmeta&&d.fmeta.lenovo)fm.lenovo=d.fmeta.lenovo}
        w.files=f;w.fmeta=fm;w.loads=x.loads||[]}});
    for(const k in SETS){const b=d.blobs&&d.blobs[k];
      if(b&&b.gen!==have[k]){try{SETS[k].put(await readSet(k,b),dirty.has(k));have[k]=b.gen}catch(e){if(isQuota(e))throw e;console.error(e)}}
      else if(!b&&have[k]&&!dirty.has(k)){SETS[k].drop();delete have[k]}}}
  if(!ready){ready=true;S.canEdit=level!=="view";S.isFull=level==="full"}
  S.busy="";redraw()}
function onAudit(snap){if(snap.metadata.hasPendingWrites||dirty.has("audit"))return;const d=snap.exists()?(snap.data()||{}):{};
  NAMES.forEach((k,i)=>{const w=into(k);try{w.tests=JSON.parse(d["tests"+(i?k:"")]||"[]")}catch(_){w.tests=[]}w.signs=d["signs"+(i?k:"")]||{}});if(ready)render()}
/* a new count: every saved document of this tool is removed, for both warehouses */
async function wipe(){const ids=["meta","audit"];for(const k in (remote&&remote.blobs||{})){const b=remote.blobs[k];for(let i=0;i<b.n;i++)ids.push(k+"-"+b.gen+"-"+i)}
  dirty.clear();await Promise.all(ids.reverse().map(id=>Fs.deleteDoc(ref(id))))}
let level="none";
function redraw(){build();if(!S.bins.size&&!S.base.length&&!S.docs.size)S.view="data";render()}
