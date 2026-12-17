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
const SETS={
  base:{files:["bins","stock"],get:()=>({bins:[...S.bins].map(([b,v])=>[b,v.t]),base:S.base}),put:d=>{S.bins=new Map((d.bins||[]).map(r=>[r[0],{t:r[1]}]));S.base=d.base||[]},drop:()=>{S.bins=new Map();S.base=[]}},
  cost:{files:["cost"],get:()=>[...S.cost],put:d=>{S.cost=new Map(d)},drop:()=>{S.cost=new Map()}},
  /* count documents: when this browser holds a load that is not saved yet, the saved set is merged in, not swapped in */
  docs:{files:["counts"],get:()=>[...S.docs.values()],put:(d,merge)=>{if(!merge)S.docs=new Map();d.forEach(g=>{const o=S.docs.get(g.k);if(!o||!further(o,g))S.docs.set(g.k,g)})},drop:()=>{S.docs=new Map()}},
  tasks:{files:["tasks"],get:()=>S.tasks||[],put:d=>{S.tasks=d.length?d:null},drop:()=>{S.tasks=null}},
  lenovo:{files:["lenovo"],get:()=>S.lenovo,put:d=>{S.lenovo=d||null},drop:()=>{S.lenovo=null}}};
const have={},dirty=new Set();let remote=null,uid="",chain=Promise.resolve(),saveT,ready=false;
const queue=fn=>(chain=chain.then(fn).catch(e=>{console.error(e)}));
function persist(...kinds){if(!S.canEdit)return;kinds.forEach(k=>dirty.add(k));clearTimeout(saveT);saveT=setTimeout(()=>queue(save),400)}
async function save(){const ks=[...dirty];dirty.clear();if(!ks.length||!uid)return;
  try{const m={u:Date.now(),by:uid},old=[];
    for(const k of ks){const D=SETS[k];if(!D)continue;const t=await pack(D.get()),gen=Date.now().toString(36),n=Math.max(1,Math.ceil(t.length/PIECE));
      for(let i=0;i<n;i++)await Fs.setDoc(ref(k+"-"+gen+"-"+i),{d:t.slice(i*PIECE,(i+1)*PIECE)});
      const o=remote&&remote.blobs&&remote.blobs[k];if(o)old.push([k,o]);(m.blobs=m.blobs||{})[k]={gen,n};have[k]=gen;
      D.files.forEach(f=>{(m.files=m.files||{})[f]=S.files[f]||"";if(S.fmeta[f])(m.fmeta=m.fmeta||{})[f]=S.fmeta[f]});
      if(k==="docs")m.loads=S.loads.slice(0,30)}
    if(ks.includes("audit")){await Fs.setDoc(ref("audit"),{tests:JSON.stringify(S.tests),signs:S.signs,u:Date.now(),by:uid});m.done=allSigned()}
    if(ks.includes("meta")){m.start=S.start||0;m.off=[...S.off];m.offSet=!!S.offSet}
    await Fs.setDoc(ref("meta"),m,{merge:true});
    for(const [k,o] of old)for(let i=0;i<o.n;i++)Fs.deleteDoc(ref(k+"-"+o.gen+"-"+i)).catch(()=>{})}
  catch(e){console.error(e);ks.forEach(k=>dirty.add(k));toast(isQuota(e)?QUOTA:e&&e.code==="permission-denied"?"That was not saved: your access does not allow it. A new baseline needs full access.":"That was not saved. Check the network; it is tried again with your next change.",9000)}}
async function readSet(k,b){const P=await Promise.all(Array.from({length:b.n},(_,i)=>Fs.getDoc(ref(k+"-"+b.gen+"-"+i))));
  if(P.some(x=>!x.exists()))throw new Error("piece missing");return unpack(P.map(x=>x.data().d).join(""))}
async function onMeta(snap){if(snap.metadata.hasPendingWrites)return;const d=snap.exists()?(snap.data()||{}):null;remote=d;
  if(!d){if(!dirty.size){clearAll();for(const k in have)delete have[k]}}
  else{if(!dirty.has("meta")){S.start=+d.start||0;S.off=new Set(d.off||[]);S.offSet=!!d.offSet}
    if(!dirty.size){S.files=Object.assign({bins:"",stock:"",counts:"",cost:"",tasks:"",lenovo:""},d.files||{});S.fmeta=d.fmeta||{};S.loads=d.loads||[]}
    for(const k in SETS){const b=d.blobs&&d.blobs[k];
      if(b&&b.gen!==have[k]){try{SETS[k].put(await readSet(k,b),dirty.has(k));have[k]=b.gen}catch(e){if(isQuota(e))throw e;console.error(e)}}
      else if(!b&&have[k]&&!dirty.has(k)){SETS[k].drop();delete have[k]}}}
  if(!ready){ready=true;S.canEdit=level!=="view";S.isFull=level==="full"}
  S.busy="";redraw()}
function onAudit(snap){if(snap.metadata.hasPendingWrites||dirty.has("audit"))return;const d=snap.exists()?(snap.data()||{}):{};
  try{S.tests=JSON.parse(d.tests||"[]")}catch(_){S.tests=[]}S.signs=d.signs||{};if(ready)render()}
/* a new count: every saved document of this tool is removed */
async function wipe(){const ids=["meta","audit"];for(const k in (remote&&remote.blobs||{})){const b=remote.blobs[k];for(let i=0;i<b.n;i++)ids.push(k+"-"+b.gen+"-"+i)}
  dirty.clear();await Promise.all(ids.reverse().map(id=>Fs.deleteDoc(ref(id))))}
let level="none";
function redraw(){build();if(!S.bins.size&&!S.base.length&&!S.docs.size)S.view="data";render()}
