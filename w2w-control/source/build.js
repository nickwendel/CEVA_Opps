// Builds the wall to wall count control page from page.tpl.html, two ways.
//   node build.js sandbox <ceva-tools repo> <hub url>   writes ../out/index.html (sample.json from make-sample.py goes beside it)
//   node build.js hosted <CEVA_Opps repo>               writes <CEVA_Opps repo>/w2w-control/index.html
const fs=require("fs"),d=__dirname,[,,mode,repo,hub]=process.argv,rd=f=>fs.readFileSync(d+"/"+f,"utf8");
if(!["sandbox","hosted"].includes(mode)||!repo||(mode==="sandbox"&&!hub))throw new Error("usage: node build.js sandbox <ceva-tools repo> <hub url> | hosted <CEVA_Opps repo>");
const sb=mode==="sandbox";
const P=sb?{STYLE:rd("style.css"),LOGO:"data:image/png;base64,"+fs.readFileSync(repo+"/assets/ceva-logo-whitered.png").toString("base64"),
    META:'<meta name="claude:search" content="Sandbox of a wall to wall inventory control tool for a warehouse. It compares SAP count documents against a frozen stock baseline and shows progress, value, variances and reconciliation opportunities.">',
    TAG:'<span class="devtag">Sandbox</span>',DEVBAR:rd("devbar-sandbox.html").split("__HUB__").join(hub),KEPT:"What you load is kept in this browser until you reload the sample.","/*STORE*/":rd("store-sandbox.js"),"/*BOOT*/":rd("boot-sandbox.js")}
  :{STYLE:rd("style.css"),LOGO:"../assets/ceva-logo-whitered.png",META:'<link rel="icon" href="../assets/ceva-logo.svg" type="image/svg+xml">',TAG:"",DEVBAR:rd("devbar-hosted.html"),
    KEPT:"What you load is saved for everyone who has this tool. Replacing the baseline needs full access.","/*STORE*/":rd("store-hosted.js"),"/*BOOT*/":rd("boot-hosted.js")};
P.LABELLOGO=rd("label-logo.txt").trim();   // the black CEVA logo of the label tools, safe on a thermal printer
let h=rd("page.tpl.html");
for(const k in P){const m=k[0]==="/"?k:"__"+k+"__";if(!h.includes(m))throw new Error("marker missing: "+m);h=h.split(m).join(P[k])}
if(/__[A-Z]+__/.test(h))throw new Error("marker left: "+h.match(/__[A-Z]+__/)[0]);
const out=sb?d+"/../out":repo+"/w2w-control";fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+"/index.html",h);console.log("wrote",out+"/index.html",h.length);
