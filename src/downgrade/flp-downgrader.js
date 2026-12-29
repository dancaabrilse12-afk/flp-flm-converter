// SPDX-License-Identifier: GPL-3.0-or-later
/* Downgrader FLP -> FL 20.9. Reglas de conversión adaptadas de FLPKit (https://github.com/LexonBlackzz/FLPKit),
   (c) sus autores, licencia GPL-3.0-or-later. Esta parte se distribuye bajo la misma licencia. */
function dgDowngrade(buf){
  const src=new Uint8Array(buf),dv=new DataView(src.buffer,src.byteOffset,src.byteLength),tag=o=>String.fromCharCode(...src.subarray(o,o+4));
  if(src.length<22||tag(0)!=="FLhd"||tag(14)!=="FLdt")throw Error("No parece un archivo .flp");
  const ev=[];let o=22;
  while(o<src.length){const id=src[o++];let n=id<64?1:id<128?2:id===172?3:id<192?4:0;
    if(id>=192){let s=0,b;do{b=src[o++];n+=(b&127)*2**s;s+=7}while(b&128)}
    if(o+n>src.length)throw Error("El .flp está cortado o dañado");
    ev.push({id,d:src.slice(o,o+n)});o+=n}
  const ascii=d=>String.fromCharCode(...d).replace(/\0+$/,"");
  const text=d=>(d.length>1&&d[1]===0?new TextDecoder("utf-16le").decode(d):ascii(d)).replace(/\0+$/,"");
  const verStr=ev[0]&&ev[0].id===199?ascii(ev[0].d):"";
  const sv=verStr.split(".").map(Number);
  const ge=(a,b)=>{for(let i=0;i<4;i++)if((a[i]||0)!==(b[i]||0))return (a[i]||0)>(b[i]||0);return true};
  if(!verStr)throw Error("No pude leer la versión del proyecto");
  if(!ge(sv,[21]))return{version:verStr,same:true};
  /* IDs de evento que existen en FL 20.9; el resto se descarta */
  const known=new Set([0,9,10,11,12,15,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,64,65,66,67,69,70,71,72,73,74,75,76,77,80,83,84,85,86,87,88,89,91,92,93,94,95,97,98,99,100,128,129,131,132,133,135,138,139,140,142,143,144,145,146,147,148,149,150,151,152,154,155,156,157,158,159,162,164,165,166,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,209,210,211,212,213,215,216,217,218,219,221,223,224,225,226,227,228,229,230,231,233,234,235,236,237,238,239,241]);
  const newPlugins=new Set(["Fruity Voltage Controller","Hyper Chorus","Spreader","Kepler","LuxeVerb","Luxeverb","Low Lifter","Transporter","Emphasis","Emphasizer","Fruity HTML NoteBook","Vintage Phaser"]);
  const warn=new Set(),tooNew=new Set(),u32=(d,p)=>new DataView(d.buffer,d.byteOffset).getUint32(p,true),
    put32=(d,p,v)=>new DataView(d.buffer,d.byteOffset).setUint32(p,v,true),f32=(d,p)=>new DataView(d.buffer,d.byteOffset).getFloat32(p,true);
  const join=a=>{const r=new Uint8Array(a.reduce((s,x)=>s+x.length,0));let p=0;for(const x of a){r.set(x,p);p+=x.length}return r};
  const records=b=>{const r=[];let p=0;while(p<b.length){if(p+12>b.length)return null;const id=u32(b,p),n=u32(b,p+4)+u32(b,p+8)*4294967296;if(p+12+n>b.length)return null;r.push([id,b.slice(p+12,p+12+n)]);p+=12+n}return r};
  const putRecords=r=>join(r.map(([id,d])=>{const h=new Uint8Array(12);put32(h,0,id);put32(h,4,d.length);return join([h,d])}));
  function wrapper(d){
    if(d.length<4||(u32(d,0)!==12&&u32(d,0)!==13))return null;
    const recs=records(d.subarray(4));if(!recs)return null;
    for(const r of recs){const[id,b]=r;
      if(id===2&&b.length>9)b[9]&=254;
      else if((id===31||id===32)&&b[0]===1&&!b[1]&&!b[2]&&b[3]===128)b.fill(0,0,4);
      else if(id===53){
        if(b[0]===1&&!b[1]&&!b[2]&&!b[3]){const s=records(b.subarray(4));if(!s)return null;r[1]=join([b.slice(0,4),putRecords(s.filter(x=>x[0]!==4))])}
        else if(b[0]===247&&b[1]===255&&b[2]===255&&b[3]===255&&b.length>4)b[4]&=254;
        else return null}}
    const h=new Uint8Array(4);put32(h,0,10);return join([h,putRecords(recs)]);
  }
  function midiOut(d){
    if(d.length<=322)return null;const out=[d.slice(0,322)];out[0][0]=6;let p=322;
    while(p<d.length&&d[p]!==255){const cc=d[p+1];if(p+25>=d.length)return null;out.push(d.slice(p,p+21));p+=25;
      const str=()=>{const n=d[p],t=d.slice(p+1,p+1+n);p+=1+n;return t};
      let name=str(),label=str();if(ascii(name)==="Controller")name=new Uint8Array(0);
      if(ascii(label)==="CC"&&(cc===7||cc===10))label=new TextEncoder().encode(cc===7?"Volume":"Pan");
      for(const t of[name,label])out.push(Uint8Array.of(t.length),t)}
    if(p>=d.length)return null;out.push(d.slice(p));return join(out);
  }
  /* direcciones de parámetros del mixer: [id][tipo][destino u16] */
  function addr(a){
    const t=a[2]|a[3]<<8;
    if(t>=0x7000){let track=(t-0x7000)>>6;const slot=t&63;
      if(track===501)track=126;else if(track>=126)return false;
      if(a[1]===0x20&&a[0]>=126)return false;
      const n=0x2000+(track<<6)+slot;a[2]=n&255;a[3]=n>>8;
      if(a[1]===0x20){a[1]=0x1f;a[0]=(a[0]+64)&255}}
    else if(a[1]===0x80&&(a[0]===0x6e||a[0]===0x6f)){a[0]-=0x6c;a[1]=0}
    return true;
  }
  const convertRecords=(d,w,at)=>{const keep=[];let lost=0;for(let p=0;p+w<=d.length;p+=w){const r=d.slice(p,p+w);if(at.map(x=>addr(r.subarray(x,x+4))).every(Boolean))keep.push(r);else lost++}
    if(lost)warn.add("Se quitaron controles o automatizaciones de pistas del mixer 126 en adelante (FL 20 no las tiene).");return join(keep)};
  let bpm=140,ppq=dv.getUint16(12,true),plugin="",last=-1;const out=[];
  function playlist(d){
    if(!d.length)return d;
    /* tamaño de cada clip: 32 (FL 20), 60 (FL 21), 80 (FL 25) u 88 (FL 26) */
    const sizes=ge(sv,[26])?[88,80,60]:ge(sv,[25])?[80,88,60]:[60,80,32];
    const w=sizes.find(w=>d.length%w===0&&Array.from({length:d.length/w},(_,i)=>(d[i*w+4]|d[i*w+5]<<8)===20480).every(Boolean));
    if(!w)throw Error("No reconozco el formato de la playlist de esta versión ("+verStr+")");
    const n=d.length/w,res=new Uint8Array(n*32),clips=[];
    for(let i=0;i<n;i++){const r=d.subarray(i*w,(i+1)*w);res.set(r.subarray(0,32),i*32);
      const item=r[6]|r[7]<<8;
      if(item<=20480){clips.push({i,track:r[12]|r[13]<<8,pos:u32(r,0),len:u32(r,8),r});
        if(w>=80){const g=f32(r,52);if(f32(r,36)>0||f32(r,44)>0||(g>0&&Math.abs(g-1)>.001))warn.add("Los fades y la ganancia propios de cada clip no existen en FL 20: se pierden.")}}}
    if(w>=80){ /* FL 25+ no superpone clips: el siguiente corta al anterior */
      clips.sort((a,b)=>a.track-b.track||a.pos-b.pos);
      for(let k=0;k+1<clips.length;k++){const a=clips[k],b=clips[k+1];
        if(a.track!==b.track||b.pos<=a.pos||b.pos>=a.pos+a.len)continue;
        const over=(a.pos+a.len-b.pos)/ppq/bpm*60000-1;
        if(f32(a.r,44)>=over||f32(b.r,36)>=over)continue;
        const q=res.subarray(a.i*32,a.i*32+32),len=b.pos-a.pos;put32(q,8,len);
        const s=f32(q,24),e=f32(q,28);if(s>=0&&e>s)new DataView(q.buffer,q.byteOffset).setFloat32(28,s+(e-s)*len/a.len,true);
        warn.add("Había clips superpuestos: se recortaron como los reproduce tu FL nuevo.")}}
    return res;
  }
  for(const e of ev){
    let id=e.id,d=e.d;const prev=last;last=id;
    if(id===172||(id===0&&prev===172)||id===192)continue;
    if(id===21)plugin="";
    if(id===201){plugin=text(d);if(newPlugins.has(plugin))tooNew.add(plugin)}
    if(id===156&&d.length>=4)bpm=u32(d,0)/1000;
    if(id===104){id=22;d=d.slice(0,1)}
    else if(id===213){
      if(plugin==="MIDI Out"&&d[0]===7){const n=midiOut(d);if(n)d=n;else warn.add("Un MIDI Out no se pudo convertir.")}
      else if(plugin==="Fruity Wrapper"){if(u32(d,0)!==10){const n=wrapper(d);if(n)d=n;else warn.add("Algún VST usa un formato que no sé convertir: puede no cargar.")}}
      else if(plugin==="FPC"&&d.length>=48&&d[0]===3&&d[1]===0xe5&&d[2]===0x84&&d[3]===0x1e){d[1]=0xe4;if(d[44]===1&&d[47]===128)d.fill(0,44,48)}
      else if(plugin==="Fruity Parametric EQ 2"&&d.length===354&&d[0]>=7){d=d.slice(0,350);d[0]=6;d[292]&=1}
      else if(plugin==="3x Osc"&&d[0]===14&&d.length===460){d=d.slice(0,93);d[0]=13}
      else if(plugin==="Fruity Compressor"&&d[0]===3&&d.length===36){d=d.slice(0,32);d[0]=2}
      else if(plugin==="Gross Beat"&&d[2]===9){d=d.slice(0,-1);d[2]=8}
      else if(plugin&&!["Fruity Limiter","Soundgoodizer","Gross Beat","Fruity Parametric EQ 2","3x Osc","Fruity Compressor","Fruity Free Filter","Fruity Delay 3","Fruity Reeverb 2","Transient Processor","Harmless","Wave Candy","Maximus","MIDI Out"].includes(plugin))
        warn.add(`Los ajustes de "${plugin}" se copian tal cual: revisá que suene igual.`)}
    else if(id===233)d=playlist(d);
    else if(id===235){const n=new Uint8Array(127);n.set(d.subarray(0,127));d=n}
    else if(id===215){d=d.slice(0,168);
      if(ge(sv,[24,2,99])&&d.length>=100)put32(d,96,Math.max(0,Math.round(f32(d,96)))>>>0);
      if(d.length>=112&&u32(d,108)===0xfffffffe)put32(d,108,0xffffffff)}
    else if(id===212){if(d.length>=4&&u32(d,0)===501)put32(d,0,126);if(d.length>=52)d.fill(0,44,52)}
    else if(id===238)d=d.slice(0,66);
    else if(id===216&&!d.length)continue;
    else if(id===225||id===216||id===223)d=convertRecords(d,12,[4]);
    else if(id===227){d=convertRecords(d,20,[0,8]);if(!d.length)continue}
    else if((id===165||id===166)&&d.length===4&&!u32(d,0))d=Uint8Array.of(id===165?3:1,0,0,0);
    else if(id===199)d=new TextEncoder().encode("20.9.2.2963\0");
    else if(id===159){d=new Uint8Array(4);put32(d,0,2963)}
    if(!known.has(id))continue;
    out.push({id,d});
  }
  const body=[];
  for(const{id,d}of out){const h=[id];if(id>=192){let n=d.length;do{h.push((n%128)|(n>127?128:0));n=Math.floor(n/128)}while(n)}body.push(Uint8Array.from(h),d)}
  const data=join(body),head=src.slice(0,22);put32(head,18,data.length);
  const list=[...warn];
  if(tooNew.size)list.unshift(`Plugins que no existen en FL 20.9 y no van a cargar: ${[...tooNew].join(", ")}.`);
  return{version:verStr,data:join([head,data]),warnings:list};
}
