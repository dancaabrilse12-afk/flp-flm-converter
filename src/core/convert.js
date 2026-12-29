/* === 6. CONVERT: orquesta recursos, instrumentos y escritura === */
async function convertSong(S,name,choices,opt){
 const tracks=[],dwps=[],files=[],renders=[],log=[],warn=[];
 const wavOf=async file=>{if(!file)throw Error("Falta un archivo de audio");const x=await decodeAudio(await file.arrayBuffer());return{x,wav:wavFile(Array.from({length:Math.min(2,x.numberOfChannels)},(_,k)=>x.getChannelData(k)),x.sampleRate)}};
 for(const[i,c]of S.channels.entries()){const{file}=choices[i],type=choices[i].type||(opt.later?"later":"");
  if(!type)throw Error("Elegí un instrumento para "+c.name);
  if(type==="skip"){log.push(["no",c.name+" ✕"]);continue}
  if(type==="render"){const{x,wav}=await wavOf(file),rel=`My Instruments/FLP a FLM/render_${i+1}.wav`;
   files.push({name:rel,data:wav});renders.push({name:c.name,sample:{rel},clips:[{pos:0,len:x.length/x.sampleRate*S.tempo/60}]});log.push(["rendered",c.name]);continue}
  const t={preset:type,name:c.name,level:c.level,release:opt.release};let shift=opt.shift,limit=128;
  if(type==="slicex"||type==="sample"){const wav=type==="slicex"?c.wav:(await wavOf(file)).wav,d=await makeDwp(wav,c.name,opt.progress,opt.light?2:opt.rateDiv,type==="slicex");
   if(dwps.some(x=>x.file===d.file))d.file=d.file.replace(".dwp"," "+(i+1)+".dwp");
   dwps.push(d);t.dwp=d.file;shift=(type==="slicex"?opt.slicexShift:0)+d.base-60;if(d.total>d.regions)limit=d.base+d.regions}
  else if(type==="own"){if(!file)throw Error("Elegí el .dwp de "+c.name);t.dwp=file.name}
  const notes=c.notes.map(n=>({...n,key:n.key+shift})).filter(n=>n.key>=0&&n.key<limit);
  t.notes=mobileNotes(notes,opt.slides);
  const lost=c.notes.length-t.notes.length;if(lost)warn.push(`${c.name}: -${lost} ♪`);
  tracks.push(t);log.push(["adapted",type==="later"?`${c.name} → ♪ (Grand Piano)`:`${c.name} → ${t.dwp||type}`])}
 // modo ligero: los canales de piano comparten una sola pista (un instrumento que cargar en vez de muchos)
 if(opt.light){const same=tracks.filter(t=>(t.preset==="later"||t.preset==="piano")&&!t.notes.some(n=>n.slide));
  if(same.length>1){const one={...same[0],preset:"piano",notes:mobileNotes(same.flatMap(t=>t.notes),false)};
   tracks.splice(tracks.indexOf(same[0]),1,one);for(const t of same.slice(1))tracks.splice(tracks.indexOf(t),1);
   log.push(["adapted",`${same.map(t=>t.name).join(" + ")} → 1 Grand Piano`])}}
 const cut=await sliceAudio(opt.clips?S.audio:[],S.tempo,opt.load);
 const audio=[...cut.tracks,...renders];files.push(...cut.files);
 for(const m of cut.missing)warn.push("✕ "+m);
 // los audios originales que tengamos van al ZIP ya en la carpeta donde el .flm los busca
 const copy=[];
 for(const t of opt.clips?S.audio:[]){const{rel,builtin}=t.sample;if(builtin||files.some(f=>f.name===rel)||copy.includes(rel)||!cut.tracks.some(k=>k.path===t.path&&k.clips.some(c=>!c.sample)))continue;
  const data=opt.raw?await opt.raw(t.path.split(/[\\/]/).pop()):null;if(data)files.push({name:rel,data});else copy.push(rel)}
 const flm=Flm.write(name,S.tempo,tracks,audio);Flm.verify(flm,tracks.length+audio.length);
 return{flm,dwps,zip:files.length?zip(files):null,log,warn,copy}}
