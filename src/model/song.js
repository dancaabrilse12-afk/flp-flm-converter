/* === 3. SONG: modelo -> canción plana de un arreglo === */
function buildSong(M,{arr,allPatterns}={}){
 const used=[...M.arrs.values()].filter(a=>a.clips.length),A=(arr!=null&&M.arrs.get(arr))||used.find(a=>a.id===M.current)||used[0]||{id:0,clips:[]};
 const warn=[],notes=[],clips=A.clips.filter(c=>c.pat&&!c.muted),pats=[...M.patterns].filter(p=>p[1].length).sort((a,b)=>a[0]-b[0]);
 if(clips.length)for(const c of clips)for(const n of M.patterns.get(c.pat)||[]){const at=n.pos-c.off;if(at>=0&&at<c.len)notes.push({...n,pos:c.pos+at,len:Math.min(n.len||.25,c.len-at)})}
 else{let at=0;for(const[,l]of allPatterns?pats:pats.slice(0,1)){let end=0;for(const n of l){const len=n.len||.25;notes.push({...n,len,pos:at+n.pos});end=Math.max(end,n.pos+len)}at+=Math.ceil(end/4)*4}}
 const info=id=>M.channels.get(id)||{id,name:"",plugin:"",sample:"",enabled:true,level:null};
 const level=c=>c.level||{pan:6400,vol:10000},by=new Map();
 for(const n of notes.sort((a,b)=>a.pos-b.pos))(by.get(n.ch)||by.set(n.ch,[]).get(n.ch)).push(n);
 for(const c of M.channels.values())if(/slicex/i.test(c.plugin)&&embeddedWav(c.data)&&!by.has(c.id))by.set(c.id,[]);
 const channels=[...by].sort((a,b)=>a[0]-b[0]).map(([id,list])=>{const c=info(id),name=c.name||"Canal "+(id+1),wav=/slicex/i.test(c.plugin)?embeddedWav(c.data):null;
  return{id,name,notes:list,wav,plugin:c.plugin,file:c.sample.split(/[\\/]/).pop(),off:!c.enabled,level:level(c),suggest:Rules.suggest(c,name,wav)}});
 const lanes=[],audioClips=A.clips.filter(c=>!c.pat&&!c.muted).sort((a,b)=>a.ch-b.ch||a.pos-b.pos);
 for(const k of audioClips){const c=info(k.ch);if(!c.sample)continue;
  let l=lanes.find(l=>l.ch===k.ch&&l.end<=k.pos+.001);
  if(!l){const same=lanes.filter(l=>l.ch===k.ch).length;lanes.push(l={ch:k.ch,name:(c.name||"Audio "+k.ch)+(same?" "+(same+1):""),path:c.sample,sample:samplePath(c.sample),level:level(c),clips:[]})}
  l.clips.push({pos:k.pos,len:k.len,startMs:k.startMs});l.end=k.pos+k.len}
 if(!channels.length&&!lanes.length)throw Error("El FLP no tiene notas, audios ni Slicex");
 return{tempo:M.tempo||140,channels,audio:lanes,arr:A.id,arrs:used,patterns:pats.length,warn}}
