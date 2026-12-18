// Builds the posting change value page from page.tpl.html, two ways.
//   node build.js sandbox <ceva-tools repo> <hub url>   writes ../out/index.html (sample.json from make-sample.py goes beside it)
//   node build.js hosted <CEVA_Opps repo>               writes <CEVA_Opps repo>/posting-changes/index.html
const fs=require("fs"),d=__dirname,[,,mode,repo,hub]=process.argv,rd=f=>fs.readFileSync(d+"/"+f,"utf8");
if(!["sandbox","hosted"].includes(mode)||!repo||(mode==="sandbox"&&!hub))throw new Error("usage: node build.js sandbox <ceva-tools repo> <hub url> | hosted <CEVA_Opps repo>");
const sb=mode==="sandbox";
const P=sb?{STYLE:rd("style.css"),LOGO:"data:image/png;base64,"+fs.readFileSync(repo+"/assets/ceva-logo-whitered.png").toString("base64"),
    META:'<meta name="claude:search" content="Sandbox of a warehouse tool that reads an SAP posting change export, matches the two lines of each posting change, and shows who made it and what it did to stock value. It has charts with trend lines over time, a list by user, a full log and a view of stock that was blocked and later released.">',
    TAG:'<span class="devtag">Sandbox</span>',DEVBAR:rd("devbar-sandbox.html").split("__HUB__").join(hub),KEPT:"Read in this browser only","/*STORE*/":rd("store-sandbox.js"),"/*BOOT*/":rd("boot-sandbox.js")}
  :{STYLE:rd("style.css"),LOGO:"../assets/ceva-logo-whitered.png",META:'<link rel="icon" href="../assets/ceva-logo.svg" type="image/svg+xml">',TAG:"",DEVBAR:rd("devbar-hosted.html"),
    KEPT:"Saved for everyone who has this tool. A new export replaces the saved one.","/*STORE*/":rd("store-hosted.js"),"/*BOOT*/":rd("boot-hosted.js")};
let h=rd("page.tpl.html");
for(const k in P){const m=k[0]==="/"?k:"__"+k+"__";if(!h.includes(m))throw new Error("marker missing: "+m);h=h.split(m).join(P[k])}
if(/__[A-Z]+__/.test(h))throw new Error("marker left: "+h.match(/__[A-Z]+__/)[0]);
const out=sb?d+"/../out":repo+"/posting-changes";fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+"/index.html",h);console.log("wrote",out+"/index.html",h.length);
