/* === 5. FLM: escritor y verificador === */
const Flm={
 R1:4708,
 instrument(rack,full,rel,wd){const{u32,enc,join}=Bin;
  let r=Bin.patch(rack,"PRST",join(u32(enc(full).length),enc(full),u32(enc(rel).length),enc(rel)),[0,"RMOd"]);
  const c=Bin.find(r,"CSTM"),body=r.slice(c+8,c+8+Bin.size(r,c)),inner=Bin.view(body).getUint32(8,true),w=enc(wd);
  const mid=join(u32(w.length+4),new Uint8Array([64,full[0]==="/"?76:82,64,0]),w);
  return Bin.patch(r,"CSTM",join(body.subarray(0,8),u32(mid.length+8),mid,body.subarray(12+inner-8)),[0,"RMOd"])},
 rack(base,t){let r=base;
  if(t.dwp){const rel="My SoundFonts/"+t.dwp;r=Flm.instrument(base,"/storage/emulated/0/FLM User Files/"+rel,rel,rel).slice();
   if(t.release>=0){const v=Bin.view(r);v.setFloat32(Bin.find(r,"PRMS")+16,t.release,true);const c=Bin.find(r,"CSTM")+8;v.setFloat32(c+12+v.getUint32(c+8,true)-4,t.release,true)}}
  else if(t.preset==="electric"||t.preset==="bass"){const p=PRESETS[t.preset]||"Keyboard/Electric";if(PRESETS[t.preset])r=Flm.instrument(base,"Resources/DirectWave Samples/"+p+".dwp",p,"DirectWave Samples/"+p+".dwp")}
  return Flm.level(r,t.level)},
 level(rack,l){if(!l)return rack;const r=rack.slice(),o=Bin.find(r,"RPRM"),v=Bin.view(r);
  v.setFloat32(o+8,Math.min(1,.8531*l.vol/10000),true);v.setFloat32(o+12,Math.max(0,Math.min(1,l.pan/12800)),true);return r},
 channel(src,t,id,bars,reuse){const clip=Bin.find(src,"CLIP"),data=new Uint8Array(2+20*t.notes.length),d=Bin.view(data);d.setUint16(0,20,true);
  t.notes.forEach((n,k)=>{const o=2+20*k;d.setUint32(o,Math.round(n.pos*TICKS),true);d.setFloat64(o+4,n.len,true);
   data.set([n.key,0,Math.min(255,Math.round(n.vel*2.04)),127,255,127,0,n.slide?1:0],o+12)});
  const out=Bin.patch(src,"EVN2",data,[0,"TRKH","CLIP"]),v=Bin.view(out),ev=Bin.find(out,"EVN2",clip);
  let i=clip+8;while(i<ev-7&&v.getFloat64(i,true)!==8)i++;
  if(i>=ev-7)throw Error("No encontré el largo del clip");v.setFloat64(i,bars,true);
  if(t.preset==="later"){const trk=Bin.find(out,"TRKH");Bin.text(out,24,64,t.name);Bin.text(out,trk+44,64,t.name)} // nombre del canal FL para reconocerlo en Mobile
  if(reuse)crypto.getRandomValues(out.subarray(1088,1104));v.setUint8(1104,id);return out},
 audioClip(clip,sample,index,link){const{u32,enc,join}=Bin,{rel,builtin}=sample,cut=rel.lastIndexOf("/");
  let c=Bin.b64(ACLIP);const ride=Bin.b64(ASTRC),full=(builtin?"Resources/":"/storage/emulated/0/FLM User Files/")+rel;
  Bin.text(c,133,200,rel.slice(cut+1).replace(/\.[^.]+$/,""));Bin.text(c,645,400,rel.slice(0,cut));
  for(const tag of["STRC","STR1"]){const a=Bin.find(c,tag),b=Bin.find(ride,tag);c.set(ride.slice(b+8,b+8+Bin.size(c,a)),a+8)}
  const n=enc(rel).length+4;
  c=Bin.patch(c,"PTH1",join(new Uint8Array([n&255,n>>8,64,builtin?82:76,64,0]),enc(rel)),[0,"CLSm"]);
  c=Bin.patch(c,"PRST",join(u32(enc(full).length),enc(full),u32(enc(rel).length),enc(rel)),[0,"CLSm"]);
  const v=Bin.view(c);v.setUint32(8,Math.round(clip.pos*TICKS),true);v.setUint32(48,index,true);v.setFloat64(52,clip.len,true);v.setFloat64(24,clip.len,true);
  v.setUint32(Bin.find(c,"LINk")+8,link,true);return c},
 audioTrack(t,id,link){const out=Bin.join(Bin.b64(AHEAD),...t.clips.map((c,i)=>Flm.audioClip(c,c.sample||t.sample,i+1,link+i))),v=Bin.view(out),trk=Bin.find(out,"TRKH");
  v.setUint32(4,out.length-8,true);v.setUint32(trk+4,out.length-trk-8,true);crypto.getRandomValues(out.subarray(1088,1104));v.setUint8(1104,id);
  Bin.text(out,24,64,t.name);Bin.text(out,trk+44,64,t.name);v.setUint32(trk+36,t.clips.length,true);v.setUint32(trk+40,1,true);return out},
 write(name,tempo,tracks,audio){const t=Bin.b64(TPL),block=o=>t.slice(o,o+8+Bin.size(t,o));
  const rp=block(Flm.R1),rb=block(Flm.R1+rp.length),mo=Flm.R1+rp.length+rb.length,master=block(mo),cp=block(mo+master.length),cb=block(mo+master.length+cp.length);
  const head=t.slice(0,Flm.R1),h=Bin.view(head),total=tracks.length+audio.length;
  head.fill(0,20,148);head.set(Bin.enc(name).slice(0,100),20);h.setFloat64(276,tempo,true);h.setUint32(12,total,true);h.setUint32(366,total+1,true);
  const bars=Math.ceil(tracks.reduce((m,k)=>k.notes.reduce((a,n)=>Math.max(a,n.pos+n.len),m),4)/4)*4,seen=new Set();
  const chans=tracks.map((k,i)=>{const src=k.preset==="bass"?cb:cp,o=Flm.channel(src,k,i+1,bars,seen.has(src));seen.add(src);return o});
  let link=1;const ac=audio.map((a,i)=>{const o=Flm.audioTrack(a,tracks.length+i+1,link);link+=a.clips.length;return o});
  return Bin.join(head,...tracks.map(k=>Flm.rack(k.preset==="bass"?rb:rp,k)),...audio.map(a=>Flm.level(Bin.b64(ARACK),a.level)),master,...chans,...ac)},
 verify(f,count){let o=Flm.R1,n=0;while(o+8<=f.length){o+=8+Bin.size(f,o);n++}
  if(o!==f.length||n!==count*2+1)throw Error("El FLM generado no pasó la verificación de bloques");return n}
};
