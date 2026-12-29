// Mobile no abre el proyecto con slides como los permite FL: se dejan solo como los escribe él mismo
function mobileNotes(list,slides){
  const q=list.map(n=>({...n,a:Math.round(n.pos*TICKS),z:Math.round((n.pos+n.len)*TICKS),vel:Math.max(1,n.vel)})).sort((x,y)=>x.a-y.a);
  // dos notas en la misma tecla no se pueden pisar
  const last=new Map(),base=[];
  for(const n of q.filter(n=>!n.slide)){const p=last.get(n.key);if(p&&p.z>n.a)p.z=n.a;last.set(n.key,n);base.push(n)}
  const notes=base.filter(n=>n.z>n.a),kept=[];
  if(slides){let from=0;const on=[];let prev=null,k=0;
    for(const s of q.filter(n=>n.slide)){
      let at=prev?Math.max(s.a,prev.a+1):s.a; // dos slides no pueden empezar juntos
      for(;;){ // tiene que empezar después de la nota de abajo
        while(k<notes.length&&notes[k].a<=at)on.push(notes[k++]);
        if(!on.some(n=>n.a===at&&n.z>at))break;at++}
      for(let i=on.length-1;i>=0;i--)if(on[i].z<=at)on.splice(i,1);
      if(!on.length)continue; // sin nota debajo no suena ni en FL
      s.a=at;s.z=Math.min(Math.max(s.z,at+1),Math.max(...on.map(n=>n.z))); // los muy cortos duran lo mínimo
      if(prev&&prev.z>at)prev.z=at; // un slide a la vez
      kept.push(s);prev=s}}
  return[...notes,...kept].sort((x,y)=>x.a-y.a).map(({a,z,...n})=>({...n,pos:a/TICKS,len:(z-a)/TICKS}));
}
