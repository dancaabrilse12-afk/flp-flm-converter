/* === 4. RULES: equivalencias e informe === */
const Rules={
 suggest(c,name,wav){const s=name+" "+c.plugin;return!c.enabled?"skip":wav?"slicex":/bass|bajo|808/i.test(s)?"bass":/e-?key|electric|rhodes/i.test(s)?"electric":c.sample?"sample":/piano|keys|teclado/i.test(s)?"piano":""},
 report(M,S){const out=[["ok","rNotes",S.channels.reduce((a,c)=>a+c.notes.length,0)]],notes=S.channels.flatMap(c=>c.notes),add=(k,key,v)=>out.push([k,key,v]);
  if(S.audio.length)add("ok","rAudio",S.audio.reduce((a,t)=>a+t.clips.length,0));
  for(const c of S.channels)add(c.suggest&&c.suggest!=="skip"?"adapted":"unknown",c.suggest==="skip"?"rOff":c.suggest?"rSub":"rPick",c.name+(c.plugin?" ("+c.plugin+")":""));
  for(const[key,f]of[["rPan",n=>n.pan!==64],["rRel",n=>n.rel!==64],["rFine",n=>n.fine!==120]]){const n=notes.filter(f).length;if(n)add("no",key,n)}
  if(M.sig+""!=="4,4")add("no","rSig",M.sig.join("/"));
  if(M.fx.size)add("no","rFx",[...M.fx].join(", "));
  if(M.automation||[...M.channels.values()].some(c=>c.type===5))add("no","rAuto","");
  add("no","rMix","");return out}
};
