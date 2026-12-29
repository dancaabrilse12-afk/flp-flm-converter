/* === 1. BIN: utilidades binarias y bloques FLM === */
const Bin={
 b64:s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),
 join:(...p)=>{const o=new Uint8Array(p.reduce((a,x)=>a+x.length,0));let i=0;for(const x of p){o.set(x,i);i+=x.length}return o},
 u32:v=>{const a=new Uint8Array(4);new DataView(a.buffer).setUint32(0,v,true);return a},
 enc:s=>new TextEncoder().encode(s),
 view:b=>new DataView(b.buffer,b.byteOffset,b.byteLength),
 find(b,tag,from=0){for(let i=from;i<=b.length-4;i++)if(b[i]===tag.charCodeAt(0)&&b[i+1]===tag.charCodeAt(1)&&b[i+2]===tag.charCodeAt(2)&&b[i+3]===tag.charCodeAt(3))return i;throw Error("Falta el bloque "+tag)},
 size:(b,o)=>Bin.view(b).getUint32(o+4,true),
 /* reemplaza el cuerpo de un bloque y ajusta el tamaño de los que lo contienen */
 patch(b,tag,body,parents){const o=Bin.find(b,tag),old=Bin.size(b,o),out=Bin.join(b.subarray(0,o+4),Bin.u32(body.length),body,b.subarray(o+8+old)),v=Bin.view(out);
  for(const p of parents){const at=p===0?0:Bin.find(out,p);v.setUint32(at+4,v.getUint32(at+4,true)+body.length-old,true)}return out},
 text:(b,at,len,s)=>{b.fill(0,at,at+len);b.set(Bin.enc(s).slice(0,len-1),at)}
};
