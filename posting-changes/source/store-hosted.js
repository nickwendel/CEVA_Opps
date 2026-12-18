/* ---------- saved for the team: Firestore collection postchg in the shared project ----------
   meta    the file name, its line counts and dates, who loaded it and when, and for each data set the generation and piece count
   {set}-{generation}-{i}   the data sets (lines = the posting change lines that are kept, cost = a cost file loaded in this
                            tool): JSON, gzipped, base64, in pieces
   One listener on meta. A data set is read again only when its generation changes. A new export replaces the saved one.
   With no cost file loaded here, the unit costs of the inventory tools (cost/current) are used when the account may see them. */
import {initializeApp} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import * as Fs from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import {FIREBASE_CONFIG} from "../assets/firebase-config.js";
import {loadAccess,QUOTA,isQuota} from "../assets/access.js";
const fb=initializeApp(FIREBASE_CONFIG),auth=getAuth(fb),fs=Fs.getFirestore(fb),COL="postchg",PIECE=700000,ref=id=>Fs.doc(fs,COL,id);
async function pack(v){const u=new Uint8Array(await new Response(new Blob([JSON.stringify(v)]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
  let b="";for(let i=0;i<u.length;i+=32768)b+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(b)}
async function unpack(t){const bin=atob(t),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  return JSON.parse(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).text())}
const SETS={lines:{get:()=>S.lines,put:d=>{S.lines=d||[]},drop:()=>{S.lines=[]}},cost:{get:()=>[...S.cost],put:d=>{S.cost=new Map(d||[])},drop:()=>{S.cost=new Map()}}};
const have={},dirty=new Set();let remote=null,uid="",level="none",chain=Promise.resolve(),shared=null;
const queue=fn=>(chain=chain.then(fn).catch(e=>{console.error(e)}));
function persist(kinds){if(!S.canEdit)return;(kinds||[]).forEach(k=>dirty.add(k));queue(save)}
async function save(){const ks=[...dirty];dirty.clear();if(!ks.length||!uid)return;
  try{const m={u:Date.now(),by:uid,blobs:{}},old=[];
    for(const k of ks){const t=await pack(SETS[k].get()),gen=Date.now().toString(36),n=Math.max(1,Math.ceil(t.length/PIECE));
      for(let i=0;i<n;i++)await Fs.setDoc(ref(k+"-"+gen+"-"+i),{d:t.slice(i*PIECE,(i+1)*PIECE)});
      const o=remote&&remote.blobs&&remote.blobs[k];if(o)old.push([k,o]);m.blobs[k]={gen,n};have[k]=gen}
    if(ks.includes("lines"))Object.assign(m,{file:S.meta.file||"",lines:S.meta.lines||0,skipT:S.meta.skipT||0,skipL:S.meta.skipL||0,first:S.meta.first||0,last:S.meta.last||0,at:S.meta.at||Date.now(),byName:S.myName});
    if(ks.includes("cost"))m.cost=S.meta.cost||"";
    await Fs.setDoc(ref("meta"),m,{merge:true});
    remote=Object.assign({},remote,{blobs:Object.assign({},remote&&remote.blobs,m.blobs)});   // the listener may not have answered yet when the next load is saved
    for(const [k,o] of old)for(let i=0;i<o.n;i++)Fs.deleteDoc(ref(k+"-"+o.gen+"-"+i)).catch(()=>{});
    toast("Saved for everyone who has this tool.")}
  catch(e){console.error(e);ks.forEach(k=>dirty.add(k));toast(isQuota(e)?QUOTA:e&&e.code==="permission-denied"?"That was not saved: your access does not allow it, or the security rules for this tool have not been published yet.":"That was not saved. Check the network, then load the file again.",9000)}}
async function readSet(k,b){const P=await Promise.all(Array.from({length:b.n},(_,i)=>Fs.getDoc(ref(k+"-"+b.gen+"-"+i))));
  if(P.some(x=>!x.exists()))throw new Error("piece missing");return unpack(P.map(x=>x.data().d).join(""))}
/* the unit costs of the inventory tools, read once; a refusal only means this account may not see cost there */
async function sharedCost(){if(shared)return shared;shared={map:new Map(),file:""};
  try{const s=await Fs.getDoc(Fs.doc(fs,"cost","current"));if(s.exists()){const x=s.data()||{},j=JSON.parse(x.rows);if(j&&j.c){shared.map=new Map(Object.entries(j.c));shared.file=x.file||""}}}
  catch(e){if(isQuota(e))throw e}
  return shared}
async function onMeta(snap){if(snap.metadata.hasPendingWrites)return;const d=snap.exists()?(snap.data()||{}):null;remote=d;
  if(dirty.size)return;
  for(const k in SETS){const b=d&&d.blobs&&d.blobs[k];
    if(b&&b.gen!==have[k]){try{SETS[k].put(await readSet(k,b));have[k]=b.gen}catch(e){if(isQuota(e))throw e;console.error(e)}}
    else if(!b&&have[k]){SETS[k].drop();delete have[k]}}
  S.meta=d?{file:d.file||"",lines:+d.lines||0,skipT:+d.skipT||0,skipL:+d.skipL||0,first:+d.first||0,last:+d.last||0,at:+d.at||0,byName:d.byName||"",cost:d.cost||""}:{};
  if(!have.cost){const c=await sharedCost();S.cost=new Map(c.map);S.meta.cost=c.map.size?"Unit costs of the inventory tools"+(c.file?" ("+c.file+")":""):""}
  S.busy="";build();if(!S.M)S.view="data";render()}
/* a clean start: every saved document of this tool is removed */
async function wipe(){const ids=["meta"];for(const k in (remote&&remote.blobs||{})){const b=remote.blobs[k];for(let i=0;i<b.n;i++)ids.push(k+"-"+b.gen+"-"+i)}
  dirty.clear();await Promise.all(ids.reverse().map(id=>Fs.deleteDoc(ref(id))))}
