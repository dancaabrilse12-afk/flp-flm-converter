function samplePath(path){
  const p=path.replace(/\\/g,"/"),file=p.split("/").pop();
  if(/FLStudioFactoryData/i.test(p)&&/^909 Ride\.wav$/i.test(file))return{rel:"Drum Samples/Cymbal/FL 909 Ride.wav",builtin:true};
  const i=p.toLowerCase().lastIndexOf("/my instruments/");
  return{rel:i>=0?"My Instruments/"+p.slice(i+16):"My Instruments/FLP a FLM/"+file,builtin:false};
}
function embeddedWav(d){
  if(!d)return null;
  for(let i=0;i+12<d.length;i++)if(d[i]===82&&d[i+1]===73&&d[i+2]===70&&d[i+3]===70&&d[i+8]===87&&d[i+9]===65){
    const size=8+new DataView(d.buffer,d.byteOffset+i+4,4).getUint32(0,true);return d.slice(i,i+Math.min(size,d.length-i))}
  return null;
}
async function makeDwp(wav,name,onProgress,rateDiv){
  const info=W2D.parseWav(wav.buffer.slice(wav.byteOffset,wav.byteOffset+wav.byteLength));
  const out=await W2D.buildDwp(info,name,DWPTPL,onProgress,{yield:true,trim:true,loop:false,rateDiv:rateDiv||1,loopBits:16});
  const m=info.markers,total=!m.length?1:m.length+(info.includeIntro&&m[0]>0?1:0);
  return{file:out.name+".dwp",parts:out.parts,regions:out.regions.length,base:out.regions[0].note,total};
}
function wavFile(chans,rate){
  const n=chans[0].length,ch=chans.length,out=new Uint8Array(44+n*ch*2),v=new DataView(out.buffer);
  const tag=(o,t)=>{for(let i=0;i<4;i++)out[o+i]=t.charCodeAt(i)};
  tag(0,"RIFF");v.setUint32(4,out.length-8,true);tag(8,"WAVE");tag(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,ch,true);
  v.setUint32(24,rate,true);v.setUint32(28,rate*ch*2,true);v.setUint16(32,ch*2,true);v.setUint16(34,16,true);tag(36,"data");v.setUint32(40,n*ch*2,true);
  for(let i=0;i<n;i++)for(let c=0;c<ch;c++)v.setInt16(44+(i*ch+c)*2,Math.max(-32768,Math.min(32767,Math.round(chans[c][i]*32767))),true);
  return out;
}
// genera un .wav por cada trozo que no empieza al principio del audio
async function sliceAudio(audio,tempo,load){
  const slices=new Map(),missing=new Set();
  const tracks=[];
  for(const t of audio){
    const file=t.path.replace(/\\/g,"/").split("/").pop(),clips=[];
    let buf=null;
    let problem=null;
    if(t.clips.some(c=>c.startMs))try{buf=load?await load(file):null}catch(e){problem=e.message}
    for(const c of t.clips){
      if(!c.startMs){clips.push(c);continue}
      if(!buf){missing.add(problem?`${file} (${problem})`:file);clips.push(c);continue}
      const ms=c.len*60000/tempo,base=file.replace(/\.[^.]+$/,"").replace(/[^\p{L}\p{N} _.-]/gu,"").slice(0,40);
      const wav=`${base}_${Math.round(c.startMs)}_${Math.round(ms)}.wav`,rel="My Instruments/FLP a FLM/"+wav;
      if(!slices.has(rel)){
        const a=Math.min(buf.length-1,Math.round(c.startMs/1000*buf.sampleRate)),z=Math.min(buf.length,a+Math.max(1,Math.round(ms/1000*buf.sampleRate)));
        const chans=Array.from({length:Math.min(2,buf.numberOfChannels)},(_,k)=>buf.getChannelData(k).slice(a,z));
        const fade=Math.min(64,chans[0].length>>1); // evita el clic en los bordes
        for(const d of chans)for(let i=0;i<fade;i++){d[i]*=i/fade;d[d.length-1-i]*=i/fade}
        slices.set(rel,wavFile(chans,buf.sampleRate));
      }
      clips.push({...c,sample:{rel,builtin:false}});
    }
    tracks.push({...t,clips});
  }
  return{tracks,files:[...slices].map(([name,data])=>({name,data})),missing:[...missing]};
}
// lee WAV (PCM, float o con Ogg/MP3 adentro) y, si no, lo que entienda el navegador
async function decodeAudio(buf){
  const u=new Uint8Array(buf),v=new DataView(buf),tag=o=>String.fromCharCode(...u.subarray(o,o+4));
  const browser=b=>new OfflineAudioContext(2,1,44100).decodeAudioData(b);
  if(u.length>12&&tag(0)==="RIFF"&&tag(8)==="WAVE"){
    let fmt=null,data=null;
    for(let o=12;o+8<=u.length;){const n=v.getUint32(o+4,true);
      if(tag(o)==="fmt ")fmt=v.getUint16(o+8,true);if(tag(o)==="data")data=[o+8,Math.min(n,u.length-o-8)];o+=8+n+(n&1)}
    if([1,3,0xfffe].includes(fmt)){
      const w=W2D.parseWav(buf),scale=1/32768;
      return{sampleRate:w.fmt.rate,length:w.frames,numberOfChannels:w.fmt.channels,
        getChannelData:c=>{const d=new Float32Array(w.frames);for(let i=0;i<w.frames;i++)d[i]=w.read(i,c)*scale;return d}};
    }
    try{if(data)return await browser(buf.slice(data[0],data[0]+data[1]))}catch(e){}
    try{return await browser(buf.slice(0))}catch(e){throw Error("WAV comprimido (tipo "+fmt+") que el navegador no puede leer")}
  }
  return browser(buf.slice(0));
}
