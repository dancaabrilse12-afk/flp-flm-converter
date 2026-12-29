// FLP sintéticos: no sustituyen a proyectos reales
const le=(v,n)=>Array.from({length:n},(_,i)=>(v>>>8*i)&255),txt=t=>[...Buffer.from(t+'\0','utf16le')];
const ev=(id,d)=>{if(id<192)return[id,...d];const h=[id];let n=d.length;do{h.push(n%128|(n>127?128:0));n=Math.floor(n/128)}while(n);return[...h,...d]};
const note=(p,ch,k)=>[...le(p,4),...le(0x4000,2),...le(ch,2),...le(48,4),...le(k,2),0,0,120,0,64,0,64,100,128,128];
const item=(p,id)=>[...le(p,4),...le(20480,2),...le(id,2),...le(384,4),...le(0,12),...le(0xbf800000,4),...le(0xbf800000,4)];
function flp(){const body=[...ev(156,le(128000,4)),...ev(64,le(0,2)),...ev(203,txt('Bass')),...ev(64,le(1,2)),...ev(203,txt('Piano')),...ev(64,le(2,2)),...ev(196,txt('C:\\a\\loop.wav')),
...ev(65,le(1,2)),...ev(224,[...note(0,0,36),...note(96,1,60)]),...ev(233,[...item(0,20481),...item(384,2)])];
return new Uint8Array([...Buffer.from('FLhd'),...le(6,4),0,0,3,0,96,0,...Buffer.from('FLdt'),...le(body.length,4),...body])}
module.exports={flp,note,item,ev,le,txt};
