"""Builds sample.json for the posting change sandbox: one JSON array, one record per line.
python3 -I make-sample.py <posting change export xlsx> <w2w sample.json with ["k",part,cost] records> <label> <out>
Records: ["meta",{..}], ["l",task,"YYYY-MM-DDTHH:MM:SS",user,part,desc,source bin,dest bin,qty,stock type,HU,process type], ["k",part,cost]
Tasks whose lines have no bin and one stock type (the pick linked posting changes) change nothing, so they are counted in meta and left out."""
import sys,json,re,datetime as dt,collections,openpyxl
src,costF,label,out=sys.argv[1:5]
wb=openpyxl.load_workbook(open(src,"rb"),read_only=True,data_only=True);ws=wb[wb.sheetnames[0]];it=ws.iter_rows(values_only=True)
H=[str(h or "").strip() for h in next(it)];c=H.index
s=lambda v:re.sub(r"\s+"," ",str(v if v is not None else "")).strip()
num=lambda v:s(int(v)) if isinstance(v,float) and v==int(v) else s(v)
I=[c(n) for n in ("Warehouse Task","Confirmation Date","Confirmation Time","Confirmed By","Product","Product Short Description","Source Storage Bin","Destination Bin","Act Dest Qty Alt UoM","Stock Type","Source Handling Unit","Whse Process Type")]
T=collections.OrderedDict();n=0
for r in it:
    if r[I[0]] is None:continue
    n+=1;d,t=r[I[1]],r[I[2]]
    w=dt.datetime.combine(d.date(),t if isinstance(t,dt.time) else dt.time()).isoformat() if isinstance(d,dt.datetime) else ""
    q=r[I[8]] or 0
    T.setdefault(num(r[I[0]]),[]).append(["l",num(r[I[0]]),w,s(r[I[3]]).upper(),s(r[I[4]]).upper(),s(r[I[5]])[:50],s(r[I[6]]).upper(),s(r[I[7]]).upper(),int(q) if q==int(q) else q,s(r[I[9]]).upper(),num(r[I[10]]),num(r[I[11]])])
R=[];drop=[0,0];ws_=[]
for k,L in T.items():
    ws_+= [x[2] for x in L if x[2]]
    if all(not x[6] and not x[7] for x in L) and len({x[9] for x in L})==1:drop[0]+=1;drop[1]+=len(L);continue
    R+=L
K=[x for x in json.load(open(costF)) if x[0]=="k"]
meta={"file":label,"cost":"Cost file 12/9/2026","lines":n,"skipT":drop[0],"skipL":drop[1],"first":min(ws_),"last":max(ws_)}
open(out,"w").write("[\n"+",\n".join(json.dumps(x,separators=(",",":")) for x in [["meta",meta]]+R+K)+"\n]\n")
print(meta,"kept lines",len(R),"costs",len(K))
