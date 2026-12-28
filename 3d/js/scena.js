// Scena: tavolo, piatti, plancia e piastrelle
const COL=['#1f5fa8','#d99a00','#b8362a','#24262b','#4fa9bd'];
const renderer=new THREE.WebGLRenderer({canvas:document.getElementById('c'),antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();scene.background=new THREE.Color('#cfe0ef');
const camera=new THREE.PerspectiveCamera(40,1,.1,200);
scene.add(new THREE.HemisphereLight('#ffffff','#8a6a4a',1.8));
const sun=new THREE.DirectionalLight('#fff2d8',1.6);sun.position.set(-7,16,6);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16});scene.add(sun);
const mat=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.6,...o});
function mesh(geo,m,x,y,z){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;scene.add(o);return o}
const box=(w,h,d,c,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),mat(c),x,y,z);

box(16,.5,20,'#e9e3d3',0,-.55,2);
const PLATES=[0,1,2,3,4].map(i=>{const a=i*Math.PI*.4-Math.PI/2,x=Math.cos(a)*3.9,z=Math.sin(a)*3.9-1.6;
 mesh(new THREE.CylinderGeometry(1.6,1.4,.3,48),mat('#fbfaf6',{roughness:.25}),x,-.15,z);
 const ring=mesh(new THREE.TorusGeometry(1.45,.09,12,48),mat('#1f5fa8',{roughness:.25}),x,.02,z);ring.rotation.x=Math.PI/2;
 return{x,z}});
// plancia
box(12,.3,7.2,'#9a5f33',0,-.2,7.4);
const rowZ=r=>4.6+r*1.1,patX=k=>-.8-k*1.1,wallX=j=>.8+j*1.1,floorPos=i=>[-3.3+i*1.1,rowZ(5)+.1];
const HITS=[];
for(let r=0;r<5;r++){
 for(let k=0;k<=r;k++)box(1,.06,1,'#d8cbb0',patX(k),-.03,rowZ(r));
 for(let j=0;j<5;j++){const t=box(1,.06,1,COL[(j+5-r)%5],wallX(j),-.03,rowZ(r));t.material.transparent=true;t.material.opacity=.3}
 const h=box(5.5,.1,1.08,'#fff',-3,.02,rowZ(r));h.userData.line=r;HITS.push(h);
}
for(let i=0;i<7;i++){const h=box(1,.08,1,'#c96f4a',floorPos(i)[0],-.02,floorPos(i)[1]);h.userData.line=-1;HITS.push(h)}
HITS.slice(0,5).forEach(h=>{h.material.transparent=true;h.material.opacity=0;h.castShadow=false});
// piastrelle: l'SVG viene ridisegnato su canvas per funzionare anche su iPhone
const TOP=COL.map((c,i)=>{const cv=document.createElement('canvas');cv.width=cv.height=256;
 const g=cv.getContext('2d');g.fillStyle=c;g.fillRect(0,0,256,256);
 const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;
 const img=new Image();img.onload=()=>{g.drawImage(img,0,0,256,256);tx.needsUpdate=true};img.src=`../assets/t${i}.svg`;
 return mat('#fff',{map:tx,roughness:.2})});
const SIDE=COL.map(c=>mat(c,{roughness:.3})),TILE=new THREE.BoxGeometry(.96,.3,.96);
const tile=(c,x,y,z)=>{const s=SIDE[c],m=mesh(TILE,[s,s,TOP[c],s,s,s],x,y,z);m.userData.c=c;return m};

function resize(){
 const w=innerWidth,h=innerHeight,a=w/h,t=Math.tan(camera.fov*Math.PI/360);
 renderer.setSize(w,h);camera.aspect=a;camera.updateProjectionMatrix();
 const d=Math.max(6.8/(t*a),9.5/t);
 camera.position.set(0,d*.86,2.2+d*.52);camera.lookAt(0,0,2.2);
}
addEventListener('resize',resize);resize();
