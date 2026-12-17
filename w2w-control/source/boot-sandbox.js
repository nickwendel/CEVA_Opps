$("resetBtn").addEventListener("click",async()=>{const b=$("resetBtn");
  if(!S.sample&&!b.dataset.sure){b.dataset.sure="1";b.textContent="Press again to drop your loaded files";setTimeout(()=>{delete b.dataset.sure;render()},5000);return}
  delete b.dataset.sure;try{await idb("readwrite",st=>st.delete("state"))}catch(_){}S.offSet=false;loadSample()});
render();restore().then(ok=>{if(!ok)loadSample()});
