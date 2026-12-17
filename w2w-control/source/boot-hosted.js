/* ---------- CEVA Ops: sign-in comes from the app (same site), access from the user group ---------- */
let stops=[];const unlisten=()=>{stops.forEach(u=>{try{u()}catch(_){}});stops=[]};
function gate(text){unlisten();ready=false;uid="";S.canEdit=false;S.isFull=false;clearAll();S.M=null;S.busy="";document.body.classList.add("gated");$("gate").hidden=false;$("gateText").textContent=text;render()}
const failed=e=>gate(isQuota(e)?QUOTA:e&&e.code==="permission-denied"?"The saved count could not be read. Either your user group is not allowed in, or the security rules for this tool have not been published yet.":"The saved count could not be read. Check the network, then reload the page.");
S.sample=false;S.hosted=true;S.canEdit=false;S.isFull=false;S.busy="Checking your sign-in…";render();
onAuthStateChanged(auth,async u=>{unlisten();
  if(!u){gate("Sign in to CEVA Ops to open this tool.");return}
  try{const a=await loadAccess(Fs,fs,u.uid);if(auth.currentUser!==u)return;level=a.known?a.level("w2wctl"):"none";
    if(level==="none"){gate("Your user group does not have access to this tool.");return}
    uid=u.uid;S.myName=a.name||u.email||"";document.body.classList.remove("gated");$("gate").hidden=true;S.busy="Reading the saved count…";render();
    stops=[Fs.onSnapshot(ref("meta"),s=>queue(()=>onMeta(s)).catch(()=>{}),failed),Fs.onSnapshot(ref("audit"),onAudit,failed)]}
  catch(e){console.error(e);gate(isQuota(e)?QUOTA:"Your access could not be read. Check the network, then reload the page.")}});
const nb=$("newBtn");
const showNew=()=>{nb.hidden=!(S.isFull&&(S.bins.size||S.docs.size||S.base.length))};setInterval(showNew,1000);
nb.addEventListener("click",async()=>{if(!S.isFull)return;
  if(!nb.dataset.sure){nb.dataset.sure="1";nb.textContent="Press again: this removes the baseline, the count documents, the test counts and the sign-offs of both warehouses, for everyone";setTimeout(()=>{delete nb.dataset.sure;nb.textContent="Clear everything for a new count"},6000);return}
  delete nb.dataset.sure;nb.textContent="Clear everything for a new count";
  try{await wipe();const site=S.site;clearAll();S.site=site;for(const k in have)delete have[k];redraw();toast("Everything was removed. Load the baseline for the new count.")}
  catch(e){toast(isQuota(e)?QUOTA:"It could not all be removed. Try again.",8000)}});
