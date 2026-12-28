// Allinea il tavolo 3D allo stato della partita e anima gli spostamenti
window.Tavolo=(()=>{
const S3=window.Scena,V3=(x,y,z)=>new THREE.Vector3(x,y,z);
let tiles=new Map(),anims=[],lastP=null,prev=null;
function fly(m,to,{arc=2.5,delay=0,dur=650,spin=0,done}={}){
 anims=anims.filter(a=>a.m!==m);anims.push({m,a:m.position.clone(),b:to,arc,dur,spin,done,t0:performance.now()+delay});
}
function board(s,i){
 const out=[],p=s.p[i];if(!p)return out;
 for(let r=0;r<5;r++){
  p.lines[r].forEach((c,k)=>out.push([`p:l${r}:${k}`,c,V3(S3.patX(k),.16,S3.rowZ(r))]));
  p.wall[r].forEach((c,x)=>c!==null&&out.push([`p:w${r}:${x}`,c,V3(S3.wallX(x),.16,S3.rowZ(r))]));
 }
 p.floor.forEach((c,k)=>{const[x,z]=S3.floorPos(k);out.push([`p:f${k}`,c,V3(x,.17,z)])});
 return out;
}
function market(s){
 const out=[],n={},z0=S3.center();
 s.fac.forEach((f,i)=>{const p=S3.plate(i);f.forEach((c,k)=>out.push([`f${i}:${k}`,c,V3(p.x+(k%2?.55:-.55),.16,p.z+(k<2?-.55:.55)),i]))});
 [...s.center].sort().forEach((c,i)=>{n[c]=(n[c]||0)+1;out.push([`c${c}:${n[c]}`,c,V3((i%5-2)*1.02,.16+Math.floor(i/15)*.3,z0-1+Math.floor(i/5%3)*1.02),-1])});
 if(s.marker)out.push(['m',5,V3(0,.16,z0+2.1)]);
 return out;
}
const remove=(k,o)=>{S3.scene.remove(o.m);tiles.delete(k)};
function show(s,who,sel,glow){
 S3.layout(s.fac.length);
 if(who!==lastP){
  tiles.forEach((o,k)=>k[0]==='p'&&remove(k,o));lastP=who;
  if(prev)board(prev,who).forEach(([k,c,pos])=>tiles.set(k,{m:S3.tile(c,pos),c}));
 }
 const want=[...market(s),...board(s,who)],next=new Map(),pool=[];
 want.forEach(([k,c])=>{const o=tiles.get(k);if(o&&o.c===c){next.set(k,o);tiles.delete(k)}});
 tiles.forEach(o=>pool.push(o));
 let d=0;
 want.forEach(([k,c,pos,src])=>{
  let o=next.get(k);
  if(!o){const i=pool.findIndex(q=>q.c===c);o=i<0?{m:S3.tile(c,V3(8,4,-4)),c}:pool.splice(i,1)[0];next.set(k,o);o.to=null}
  o.src=src;
  const up=sel&&src===sel.src&&c===sel.c,to=up?pos.clone().setY(1.1):pos;
  if(!o.to||!o.to.equals(to)){const small=o.to&&o.to.distanceTo(to)<1.2;o.to=to;fly(o.m,to,{arc:small?0:2.5,delay:small?0:d++*45,dur:small?180:650})}
 });
 pool.forEach(o=>fly(o.m,V3(-11,1,8),{done:()=>S3.scene.remove(o.m)}));
 tiles=next;prev=JSON.parse(JSON.stringify(s));
 S3.ghosts.forEach(g=>g.visible=!s.free);
 S3.marks.forEach(m=>m.material.opacity=glow(m.userData)?.55:0);
}
let timers=[],rings=[];
const later=(ms,f)=>timers.push(setTimeout(f,ms));
function replay(x){
 clear();S3.focus(true);S3.marks.forEach(m=>m.material.opacity=0);
 const bonus=x.txt.startsWith('Bonus'),pen=x.txt.startsWith('Penal'),[r,col]=x.cells[0]||[];
 const wall=x.wall.map(w=>[...w]),lines=(x.lines||[[],[],[],[],[]]).map(l=>[...l]),c=pen||bonus?null:wall[r][col];
 if(c!==null){wall[r][col]=null;lines[r]=Array(r+1).fill(c)}
 board({p:[{wall,lines,floor:x.floor||[]}]},0).forEach(([k,c,pos])=>tiles.set(k,{m:S3.tile(c,pos),c}));
 const at=(i,j)=>V3(S3.wallX(j),.16,S3.rowZ(i));
 const glow=(start)=>x.cells.forEach(([i,j],n)=>later(start+n*220,()=>{
  const o=tiles.get(`p:w${i}:${j}`);if(!o)return;rings.push(S3.ring(at(i,j)));fly(o.m,at(i,j),{arc:.6,dur:300})}));
 if(c!==null&&tiles.has(`p:l${r}:0`)){
  const o=tiles.get(`p:l${r}:0`);tiles.delete(`p:l${r}:0`);tiles.set(`p:w${r}:${col}`,o);
  later(250,()=>{
   if(o)fly(o.m,at(r,col),{arc:3.5,spin:Math.PI*2,dur:850,done:()=>fly(o.m,at(r,col),{arc:.5,dur:220})});
   for(let k=1;k<=r;k++){const e=tiles.get(`p:l${r}:${k}`);if(e)fly(e.m,V3(-11,1,S3.rowZ(r)),{delay:k*70,done:()=>S3.scene.remove(e.m)})}
  });
 }
 if(pen)(x.floor||[]).forEach((_,k)=>later(400+k*180,()=>{const o=tiles.get(`p:f${k}`);if(o)fly(o.m,V3(11,1,9),{done:()=>S3.scene.remove(o.m)})}));
 else glow(c===null?250:1350);
}
function clear(){
 timers.forEach(clearTimeout);timers=[];rings.forEach(o=>S3.scene.remove(o));rings=[];tiles.forEach((o,k)=>remove(k,o));anims.forEach(a=>S3.scene.remove(a.m));anims=[];prev=lastP=null}
const ray=new THREE.Raycaster();
S3.renderer.domElement.addEventListener('pointerdown',e=>{
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},S3.camera);
 const list=[...tiles.values()].filter(o=>o.src!==undefined);
 for(const h of ray.intersectObjects([...list.map(o=>o.m),...S3.hits])){
  const o=list.find(o=>o.m===h.object);
  if(o)return Tavolo.onTile(o.src,o.c);
  if(Tavolo.onSlot(h.object.userData))return;
 }
});
S3.renderer.setAnimationLoop(now=>{
 for(const a of [...anims]){
  const k=Math.min(1,(now-a.t0)/a.dur);if(k<0)continue;
  const e=k<.5?2*k*k:1-2*(1-k)*(1-k);
  a.m.position.lerpVectors(a.a,a.b,e);a.m.position.y+=Math.sin(Math.PI*k)*a.arc;
  if(a.spin)a.m.rotation.x=k<1?e*a.spin:0;
  if(k===1){anims=anims.filter(q=>q!==a);a.done?.()}
 }
 S3.renderer.render(S3.scene,S3.camera);
});
return{show,clear,replay};
})();
