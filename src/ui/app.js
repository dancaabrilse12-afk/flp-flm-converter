const $=id=>document.getElementById(id),el=(tag,p={},...k)=>{const e=Object.assign(document.createElement(tag),p);e.append(...k);return e};
let lang=(navigator.language||"es").slice(0,2);if(!(lang in L))lang="en";
const t=k=>W[k].split("|")[L[lang]];
const S={file:null,M:null,song:null,choices:[],audio:[],tab:"t1",result:null,error:"",arr:null,busy:false,urls:[],flps:[],zipAudio:[],opt:{release:.18,shift:12,slicexShift:0,rateDiv:1,clips:true,slides:true,allPatterns:false,later:false,light:false}};
const save=(parts,name)=>{const u=URL.createObjectURL(new Blob(parts,{type:"application/octet-stream"})); // sin tipo, Android puede añadir .txt
S.urls.push(u);return el("a",{href:u,download:name,textContent:"↓ "+name})};
function analyze(){S.result=null;S.error="";try{S.song=buildSong(S.M,{arr:S.arr,allPatterns:S.opt.allPatterns});S.choices=S.song.channels.map(c=>({type:c.suggest,file:null}))}catch(e){S.song=null;S.error=e.message}}
const base=n=>n.split("/").pop();
function loadFlp(f){S.file=f;S.arr=null;S.M=S.song=null;S.result=null;S.error="";return f.arrayBuffer().then(b=>{S.M=Flp.model(new Uint8Array(b));analyze();S.tab="t2"}).catch(e=>{S.error=e.message})}
async function openInput(f){S.flps=[];S.audio=[];S.zipAudio=[];S.error="";
 if(!/\.zip$/i.test(f.name))return loadFlp(f);
 try{const files=await unzip(new Uint8Array(await f.arrayBuffer()),n=>/\.(flp|wav|mp3|ogg|flac|aiff?|m4a)$/i.test(n));
  const seen=new Set();
  for(const x of files){const file=new File([x.data],base(x.name));
   if(/\.flp$/i.test(x.name))S.flps.push(file);else{const id=file.name.toLowerCase()+"|"+file.size;if(!seen.has(id)){seen.add(id);S.audio.push(file)}}}
  S.zipAudio=S.audio.map(x=>x.name);
  if(!S.flps.length)throw Error("El ZIP no trae ningún .flp");
  await loadFlp(S.flps[0])}catch(e){S.file=f;S.M=S.song=null;S.error=e.message}}
// el service worker entrega el archivo con su nombre real; sin él se usa un enlace normal
async function flmLink(data,name){
 if(!navigator.serviceWorker?.controller)return null; // render() crea el enlace normal
 const url="dl/"+encodeURIComponent(name),c=await caches.open("flm-dl");
 for(const k of await c.keys())await c.delete(k);
 await c.put(url,new Response(new Blob([data]),{headers:{"Content-Type":"application/octet-stream","Content-Disposition":`attachment; filename="${name.replace(/[^\x20-\x7e]|["\\]/g,"_")}"; filename*=UTF-8''${encodeURIComponent(name)}`}}));
 return el("a",{href:url,textContent:"↓ "+name})}
const filePick=(label,accept,multiple,fn)=>el("label",{className:"file"},label,el("input",{type:"file",accept,multiple,onchange:e=>fn([...e.target.files])}));
function select(label,options,value,fn){const s=el("select",{onchange:()=>{fn(s.value);S.result=null;render()}});for(const[v,x]of options)s.add(new Option(x,v));s.value=value;return el("label",{},label,s)}
function render(){const m=$("app");m.textContent="";S.urls.forEach(URL.revokeObjectURL);S.urls=[];
 $("sub").textContent=t("sub");$("dgt").textContent=t("dg");
 m.append(filePick(S.file?S.file.name:t("pick"),".flp,.zip,application/zip",false,async([f])=>{if(!f)return;await openInput(f);render()}));
 if(S.flps.length>1)m.append(select("FLP",S.flps.map((f,i)=>[i,f.name]),S.flps.indexOf(S.file),async v=>{await loadFlp(S.flps[v]);render()}));
 if(S.zipAudio.length)m.append(el("small",{textContent:`ZIP: ${S.zipAudio.length} audio(s): ${S.zipAudio.join(", ")}`}));
 if(S.error)m.append(el("p",{className:"warn",textContent:S.error}));
 const s=S.song;if(!s)return;
 m.append(el("nav",{},...["t1","t2","t3","t4"].map(k=>el("button",{className:S.tab===k?"on":"",textContent:t(k),onclick:()=>{S.tab=k;render()}}))));
 const box=el("section");m.append(box);
 if(S.tab==="t1"){box.append(el("p",{textContent:`${S.M.title||S.file.name} · FL ${S.M.version||"?"} · ${s.tempo} BPM · ${S.M.sig.join("/")} · ${s.patterns} pat · ${s.channels.length} ch`}));
  if(s.arrs.length>1)box.append(select(t("arr"),s.arrs.map(a=>[a.id,a.name||"#"+(a.id+1)]),s.arr,v=>{S.arr=+v;analyze()}));
  if(s.audio.length)box.append(filePick(`${t("audio")} (${S.audio.length})`,"audio/*,.wav,.mp3,.ogg,.flac",true,f=>{S.audio=f;render()}),el("small",{textContent:[...new Set(s.audio.map(a=>a.path.split(/[\\/]/).pop()))].join(", ")}))}
 if(S.tab==="t2")box.append(el("label",{},el("input",{type:"checkbox",checked:S.opt.later,onchange:e=>{S.opt.later=e.target.checked;S.result=null;render()}})," "+t("laterAll")));
 if(S.tab==="t2")box.append(el("label",{},el("input",{type:"checkbox",checked:S.opt.light,onchange:e=>{S.opt.light=e.target.checked;S.result=null;render()}})," "+t("light")));
 if(S.tab==="t2")s.channels.forEach((c,i)=>{const ch=S.choices[i],types=["","later","piano","electric","bass","own","sample","render","skip"];if(c.wav)types.push("slicex");if(S.opt.later)types.splice(1,1);
  const row=el("div",{className:"row"},select(`${c.name} (${c.notes.length} ♪)`,types.map(v=>[v,t(v||(S.opt.later?"later":"none"))]),ch.type,v=>{ch.type=v;ch.file=null}));
  if(["own","sample","render"].includes(ch.type))row.append(filePick(ch.file?ch.file.name:ch.type==="own"?".dwp":c.file||"audio",ch.type==="own"?".dwp":"audio/*",false,([f])=>{ch.file=f;S.result=null;render()}));
  if(c.wav)row.append(el("button",{textContent:t("extract"),onclick:()=>{const a=save([c.wav],c.name+".wav");a.click()}}));box.append(row)});
 if(S.tab==="t3")box.append(el("ul",{},...Rules.report(S.M,s).map(([k,key,v])=>el("li",{className:k,textContent:`${t(k)}: ${v} · ${t(key)}`}))));
 if(S.tab==="t4"){for(const[k,key,vals]of[["rel","release",[.18,.05,-1]],["oct","shift",[12,0,-12]],["soct","slicexShift",[0,12,-12]],["q","rateDiv",[1,2]]])box.append(select(t(k),vals.map(v=>[v,v]),S.opt[key],v=>S.opt[key]=+v));
  for(const[k,key]of[["clips","clips"],["slides","slides"],["all","allPatterns"]])box.append(select(t(k),[[1,"✓"],[0,"✕"]],+S.opt[key],v=>{S.opt[key]=v==="1";if(key==="allPatterns")analyze()}))}
 m.append(el("button",{id:"go",disabled:S.busy,textContent:t("go"),onclick:run}));
 const r=S.result;if(!r)return;const name=S.file.name.replace(/\.flp$/i,"");
 m.append(el("section",{id:"out"},r.link||save([r.flm],name+".flm"),save([zip([{name:name+".flm",data:r.flm}])],name+" FLM.zip"),...r.dwps.map(d=>save(d.parts,d.file)),...(r.zip?[save([r.zip],name+" audios.zip")]:[]),el("p",{textContent:t("where")}),...(r.copy.length?[el("p",{textContent:t("copy")+" "+[...new Set(r.copy)].join(", ")})]:[]),
  el("ul",{},...r.log.map(([k,x])=>el("li",{className:k,textContent:t(k)+": "+x})),...r.warn.map(x=>el("li",{className:"warn",textContent:x})))))}
async function run(){S.busy=true;S.error="";S.result=null;render();
 const key=x=>x.normalize("NFC").toLowerCase(),find=n=>S.audio.filter(f=>key(f.name)===key(n));
 const choices=S.choices.map((c,i)=>({type:c.type,file:c.file||(c.type==="sample"?find(S.song.channels[i].file)[0]:null)}));
 try{S.result=await convertSong(S.song,S.file.name.replace(/\.flp$/i,""),choices,{...S.opt,load:async n=>{const f=find(n);if(f.length>1)throw Error("nombre duplicado");return f[0]?decodeAudio(await f[0].arrayBuffer()):null},raw:async n=>{const f=find(n);return f.length===1?new Uint8Array(await f[0].arrayBuffer()):null},progress:p=>{$("go").textContent=`.dwp ${Math.round(p*100)}%`}});
  S.result.link=await flmLink(S.result.flm,S.file.name.replace(/\.flp$/i,"")+".flm")}catch(e){S.error=e.message}
 S.busy=false;render();
 if(S.result)document.querySelector("#out a").click()} // descarga directa del .flm
$("lang").value=lang;$("lang").onchange=e=>{lang=e.target.value;render()};
$("dgf").onchange=async e=>{const f=e.target.files[0],o=$("dgout");if(!f)return;o.textContent="";
 try{const r=dgDowngrade(await f.arrayBuffer());if(r.same){o.textContent="FL "+r.version+" ✓";return}o.append(save([r.data],f.name.replace(/\.flp$/i,"")+" FL20.flp"),...r.warnings.map(w=>el("p",{textContent:"⚠ "+w})))}catch(x){o.textContent=x.message}};
render();

if('serviceWorker' in navigator&&isSecureContext&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js');
