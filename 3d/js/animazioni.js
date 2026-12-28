// Animazioni e tocchi (dimostrazione: non è ancora una partita completa)
let tiles=[],lines,wall,floor,center,sel=null;
const anims=[],msg=t=>document.getElementById('msg').textContent=t;
function fly(m,x,y,z,{arc=2,delay=0,dur=700,spin=0,done}={}){
 anims.push({m,a:m.position.clone(),b:new THREE.Vector3(x,y,z),arc,spin,dur,done,t0:performance.now()+delay});
}
function deal(){
 tiles.forEach(t=>scene.remove(t.m));tiles=[];anims.length=0;sel=null;
 lines=[[],[],[],[],[]];wall=lines.map(()=>[]);floor=0;center=0;
 PLATES.forEach((p,n)=>[0,1,2,3].forEach(i=>{
  const c=Math.random()*5|0,m=tile(c,0,6,-1.6);
  tiles.push({m,src:n});
  fly(m,p.x+(i%2?.55:-.55),.16,p.z+(i<2?-.55:.55),{delay:n*120+i*60,spin:Math.PI*2});
 }));
 msg('Tocca una piastrella in un piatto');
}
function pick(t){
 if(sel)sel.forEach(s=>fly(s.m,s.m.position.x,s.y,s.m.position.z,{arc:0,dur:150}));
 sel=tiles.filter(s=>s.src===t.src&&s.m.userData.c===t.m.userData.c);
 sel.forEach(s=>{s.y??=.16;s.y=s.src<0?s.cy:.16;fly(s.m,s.m.position.x,1,s.m.position.z,{arc:0,dur:180})});
 msg('Ora tocca una riga o il pavimento');
}
function drop(r){
 const c=sel[0].m.userData.c,src=sel[0].src;
 if(r>=0&&(lines[r].length>r||wall[r].includes(c)||(lines[r][0]&&lines[r][0].m.userData.c!==c)))return msg('Riga non valida per questo colore');
 sel.forEach((s,i)=>{
  s.src=null;const o={delay:i*110,arc:3,spin:Math.PI};
  if(r>=0&&lines[r].length<=r){fly(s.m,patX(lines[r].length),.16,rowZ(r),o);lines[r].push(s)}
  else if(floor<7){const[x,z]=floorPos(floor++);fly(s.m,x,.18,z,o)}
  else fly(s.m,9,0,12,{...o,done:()=>scene.remove(s.m)});
 });
 if(src>=0)tiles.filter(s=>s.src===src).forEach(s=>{
  const i=center++,x=(i%5-2)*.8+(Math.random()-.5)*.1,z=-2.4+Math.floor(i/5%3)*.8;
  s.src=-1;s.cy=.16+Math.floor(i/15)*.3;fly(s.m,x,s.cy,z,{arc:.8,delay:300});
 });
 sel=null;msg('Mossa fatta: scegli altre piastrelle');
}
function toWall(){
 let n=0;
 lines.forEach((l,r)=>{if(l.length!==r+1)return;
  const c=l[0].m.userData.c;wall[r].push(c);
  l.forEach((s,i)=>i?fly(s.m,-10,0,rowZ(r),{delay:n*400+i*60,arc:2,done:()=>scene.remove(s.m)})
   :fly(s.m,wallX((c+r)%5),.16,rowZ(r),{delay:n*400,arc:3.5,spin:Math.PI*2,dur:900,done:()=>fly(s.m,s.m.position.x,.16,s.m.position.z,{arc:.5,dur:250})}));
  lines[r]=[];n++;
 });
 msg(n?'Piastrelle posate sul muro':'Completa prima almeno una riga');
}
const ray=new THREE.Raycaster();
renderer.domElement.addEventListener('pointerdown',e=>{
 ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera);
 const hit=ray.intersectObjects([...tiles.filter(t=>t.src!==null).map(t=>t.m),...HITS])[0];
 if(!hit)return;
 const t=tiles.find(t=>t.m===hit.object&&t.src!==null);
 if(t)pick(t);else if(sel&&hit.object.userData.line!==undefined)drop(hit.object.userData.line);
});
document.getElementById('reset').onclick=deal;
document.getElementById('wall').onclick=toWall;
renderer.setAnimationLoop(now=>{
 for(let i=anims.length-1;i>=0;i--){
  const a=anims[i],k=Math.min(1,(now-a.t0)/a.dur);if(k<0)continue;
  const e=k<.5?2*k*k:1-2*(1-k)*(1-k);
  a.m.position.lerpVectors(a.a,a.b,e);a.m.position.y+=Math.sin(Math.PI*k)*a.arc;
  if(a.spin)a.m.rotation.x=k<1?e*a.spin*(a.spin>4?1:2):0;
  if(k===1){anims.splice(i,1);a.done?.()}
 }
 renderer.render(scene,camera);
});
deal();
