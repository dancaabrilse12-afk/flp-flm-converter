/* === 2. FLP: eventos -> modelo intermedio === */
const Flp={
 events(b){const d=Bin.view(b),tag=o=>String.fromCharCode(...b.subarray(o,o+4));
  if(b.length<22||tag(0)!=="FLhd"||tag(14)!=="FLdt")throw Error("No es un FLP");
  const list=[];let i=22;
  while(i<b.length){const id=b[i++];let n=id<64?1:id<128?2:id===172?3:id<192?4:0;
   if(id>=192){let s=0,c;do{c=b[i++];n+=(c&127)*2**s;s+=7}while(c&128)}
   if(i+n>b.length)throw Error("El FLP está cortado o dañado");
   list.push({id,data:b.subarray(i,i+n)});i+=n}
  return{ppq:d.getUint16(12,true),list}},
 model(bytes){const{ppq,list}=Flp.events(bytes);
  const M={version:"",title:"",tempo:null,sig:[4,4],channels:new Map(),patterns:new Map(),arrs:new Map(),current:0,fx:new Set(),automation:0};
  const str=d=>new TextDecoder("utf-16le").decode(d).replace(/\0/g,"");
  const chan=id=>M.channels.get(id)||M.channels.set(id,{id,name:"",plugin:"",sample:"",data:null,level:null,enabled:true,type:0}).get(id);
  const arr=id=>M.arrs.get(id)||M.arrs.set(id,{id,name:"",clips:[]}).get(id);
  let ch=null,pat=1,a=0,mixer=false;
  for(const{id,data:x}of list){const v=Bin.view(x),n=x.length;
   if(id===64){ch=chan(v.getUint16(0,true));mixer=false}
   else if(id===65)pat=v.getUint16(0,true);
   else if(id===236){mixer=true;ch=null}
   else if(id===199)M.version=String.fromCharCode(...x).replace(/\0/g,"");
   else if(id===194)M.title=str(x);
   else if(id===17)M.sig[0]=x[0];else if(id===18)M.sig[1]=x[0];
   else if(id===156)M.tempo=v.getUint32(0,true)/1000;
   else if(id===66&&M.tempo===null)M.tempo=v.getUint16(0,true);
   else if(id===99)a=v.getUint16(0,true);
   else if(id===241)arr(a).name=str(x);
   else if(id===100)M.current=v.getUint16(0,true);
   else if(id===223||id===225||id===227)M.automation++;
   else if(id===201&&mixer){if(str(x))M.fx.add(str(x))}
   else if(ch&&id===0)ch.enabled=!!x[0];
   else if(ch&&id===21)ch.type=x[0];
   else if(ch&&id===203){if(!ch.name)ch.name=str(x)}
   else if(ch&&id===201){if(!ch.plugin)ch.plugin=str(x)}
   else if(ch&&id===196){if(!ch.sample)ch.sample=str(x)}
   else if(ch&&id===213){if(!ch.data)ch.data=x}
   else if(ch&&id===219&&n>=8){if(!ch.level)ch.level={pan:v.getInt32(0,true),vol:v.getUint32(4,true)}}
   else if(id===224){const l=M.patterns.get(pat)||M.patterns.set(pat,[]).get(pat);
    for(let p=0;p+24<=n;p+=24)l.push({pos:v.getUint32(p,true)/ppq,slide:!!(v.getUint16(p+4,true)&8),ch:v.getUint16(p+6,true),len:v.getUint32(p+8,true)/ppq,key:v.getUint16(p+12,true),fine:x[p+16],rel:x[p+18],pan:x[p+20],vel:x[p+21]})}
   else if(id===233&&n){const w=[88,80,60,32,...Array.from({length:25},(_,i)=>32+i*4)].find(z=>n%z===0&&Array.from({length:n/z},(_,k)=>v.getUint16(k*z+4,true)).every(m=>m===20480));
    if(!w)throw Error("Formato de playlist no reconocido");
    for(let p=0;p<n;p+=w){const item=v.getUint16(p+6,true),isPat=item>20480,off=v.getFloat32(p+24,true);
     arr(a).clips.push({pat:isPat?item-20480:null,ch:isPat?null:item,pos:v.getUint32(p,true)/ppq,len:v.getUint32(p+8,true)/ppq,muted:!!(v.getUint16(p+18,true)&0x2000),
      off:Math.max(0,v.getInt32(p+24,true))/ppq,startMs:!isPat&&off>0?off:0})}}
  }
  return M}
};
