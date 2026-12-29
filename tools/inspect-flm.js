// node tools/inspect-flm.js a.flm [b.flm]  -> bloques y diferencias (para descubrir campos)
const fs=require('fs');const [A,B]=process.argv.slice(2).map(f=>fs.readFileSync(f));
if(!A){console.log('Uso: node tools/inspect-flm.js a.flm [b.flm]');process.exit(1)}
const blocks=f=>{const out=[];for(let o=4708;o+8<=f.length;){const n=f.readUInt32LE(o+4);out.push({tag:f.toString('latin1',o,o+4),o,n});o+=8+n}return out};
for(const b of blocks(A))console.log(b.tag,'offset',b.o,'tamaño',b.n);
if(B){if(A.length!==B.length)console.log('Tamaños distintos:',A.length,B.length);let shown=0;
 for(let i=0;i<Math.min(A.length,B.length)&&shown<80;i++)if(A[i]!==B[i]){const k=blocks(A).filter(x=>x.o<=i).pop(),e=A.lastIndexOf('EVN2',i);shown++;
  console.log(`byte ${i} ${k?k.tag+'+'+(i-k.o):'cabecera'}${e>0&&i-e<400?' EVN2+'+(i-e):''}: ${A[i]} -> ${B[i]}`)}}
