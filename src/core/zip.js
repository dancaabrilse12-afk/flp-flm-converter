function zip(files){
  const T=new Uint32Array(256).map((_,n)=>{for(let k=0;k<8;k++)n=(n>>>1)^(0xEDB88320&-(n&1));return n}); // tabla CRC: mucho más rápido con audios grandes
  const crc=d=>{let c=-1;for(let i=0;i<d.length;i++)c=T[(c^d[i])&255]^(c>>>8);return(c^-1)>>>0};
  const rec=(size,fields)=>{const b=new Uint8Array(size),v=new DataView(b.buffer);for(const[o,n,x]of fields)n===2?v.setUint16(o,x,true):v.setUint32(o,x,true);return b};
  const parts=[],dir=[];let at=0;
  for(const f of files){
    const name=new TextEncoder().encode(f.name),c=crc(f.data),len=f.data.length;
    const local=rec(30,[[0,4,0x04034b50],[4,2,20],[6,2,0x800],[14,4,c],[18,4,len],[22,4,len],[26,2,name.length]]);
    const central=rec(46,[[0,4,0x02014b50],[4,2,20],[6,2,20],[8,2,0x800],[16,4,c],[20,4,len],[24,4,len],[28,2,name.length],[42,4,at]]);
    parts.push(local,name,f.data);dir.push(central,name);at+=30+name.length+len;
  }
  const dlen=dir.reduce((a,x)=>a+x.length,0);
  return Bin.join(...parts,...dir,rec(22,[[0,4,0x06054b50],[8,2,files.length],[10,2,files.length],[12,4,dlen],[16,4,at]]));
}
