/* ---------- CEVA Ops: sign-in comes from the app (same site), access from the user group ---------- */
let stop=null;const unlisten=()=>{if(stop){try{stop()}catch(_){}stop=null}};
function gate(text){unlisten();uid="";S.canEdit=false;S.gated=true;S.lines=[];S.cost=new Map();S.meta={};S.M=null;S.busy="";for(const k in have)delete have[k];$("gate").hidden=false;$("gateText").textContent=text;render()}
const failed=e=>gate(isQuota(e)?QUOTA:e&&e.code==="permission-denied"?"The saved posting changes could not be read. Either your user group is not allowed in, or the security rules for this tool have not been published yet.":"The saved posting changes could not be read. Check the network, then reload the page.");
S.sample=false;S.hosted=true;S.canEdit=false;S.busy="Checking your sign-in…";render();
onAuthStateChanged(auth,async u=>{unlisten();
  if(!u){gate("Sign in to CEVA Ops to open this tool.");return}
  try{const a=await loadAccess(Fs,fs,u.uid);if(auth.currentUser!==u)return;level=a.known?a.level("postchg"):"none";
    if(level==="none"){gate("Your user group does not have access to this tool.");return}
    uid=u.uid;S.myName=a.name||u.email||"";S.canEdit=level!=="view";S.gated=false;$("gate").hidden=true;S.busy="Reading the saved posting changes…";render();
    stop=Fs.onSnapshot(ref("meta"),s=>queue(()=>onMeta(s).catch(failed)),failed)}
  catch(e){console.error(e);gate(isQuota(e)?QUOTA:"Your access could not be read. Check the network, then reload the page.")}});
const nb=$("newBtn");setInterval(()=>{nb.hidden=!(level==="full"&&!S.gated&&remote)},1000);
nb.addEventListener("click",async()=>{if(level!=="full")return;
  if(!nb.dataset.sure){nb.dataset.sure="1";nb.textContent="Press again: this removes the saved export and cost file for everyone";setTimeout(()=>{delete nb.dataset.sure;nb.textContent="Remove the saved files"},6000);return}
  delete nb.dataset.sure;nb.textContent="Remove the saved files";
  try{await wipe();toast("The saved files were removed.")}catch(e){toast(isQuota(e)?QUOTA:"It could not all be removed. Try again.",8000)}});
