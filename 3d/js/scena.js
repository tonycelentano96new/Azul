// Scena 3D: tavolo, piatti, plancia e materiali
window.Scena=(()=>{
const COL=['#1f5fa8','#d99a00','#b8362a','#24262b','#4fa9bd','#f8fbf9'];
const canvas=document.getElementById('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();scene.background=new THREE.Color('#cfe0ef');
const camera=new THREE.PerspectiveCamera(40,1,.1,300);
scene.add(new THREE.HemisphereLight('#ffffff','#8a6a4a',1.8));
const sun=new THREE.DirectionalLight('#fff2d8',1.6);sun.position.set(-7,16,6);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18});scene.add(sun);
const mat=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.5,...o});
function mesh(geo,m,x,y,z,parent=scene){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
const box=(w,h,d,m,x,y,z,p)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,p);
const tex=COL.map((c,i)=>{const cv=document.createElement('canvas');cv.width=cv.height=256;
 const g=cv.getContext('2d');g.fillStyle=c;g.fillRect(0,0,256,256);
 const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;
 if(i<5){const img=new Image();img.onload=()=>{g.drawImage(img,0,0,256,256);tx.needsUpdate=true};img.src=`../assets/t${i}.svg`}
 else{g.fillStyle='#153a63';g.font='bold 170px serif';g.textAlign='center';g.fillText('1',128,188)}
 return tx});
const GEO=new THREE.BoxGeometry(.96,.3,.96),MATS=COL.map((c,i)=>{const s=mat(c),t=mat('#fff',{map:tex[i],roughness:.2});return[s,s,t,s,s,s]});
const tile=(c,pos)=>{const m=mesh(GEO,MATS[c],pos.x,pos.y,pos.z);m.userData.c=c;return m};

box(18,.5,28,mat('#e9e3d3'),0,-.55,-2);
box(12,.3,7.4,mat('#9a5f33'),0,-.2,7.4);
const rowZ=r=>4.6+r*1.1,patX=k=>-.8-k*1.1,wallX=j=>.8+j*1.1,floorPos=i=>[-3.3+i*1.1,rowZ(5)+.1];
const hits=[],ghosts=[],marks=[];
const mark=(w,d,x,z,data)=>{const m=box(w,.04,d,mat('#ffc400',{transparent:true,opacity:0}),x,.02,z);m.castShadow=false;m.userData=data;hits.push(m);marks.push(m)};
for(let r=0;r<5;r++){
 for(let k=0;k<=r;k++)box(1,.06,1,mat('#d8cbb0'),patX(k),-.03,rowZ(r));
 for(let x=0;x<5;x++){
  box(1,.06,1,mat('#d8cbb0'),wallX(x),-.03,rowZ(r));
  const g=box(.94,.02,.94,mat('#fff',{map:tex[(x+5-r)%5],transparent:true,opacity:.35}),wallX(x),.01,rowZ(r));g.castShadow=false;ghosts.push(g);
  mark(1,1,wallX(x),rowZ(r),{row:r,col:x});
 }
 mark(5.5,1.08,-3,rowZ(r),{line:r});
}
for(let i=0;i<7;i++){const[x,z]=floorPos(i);box(1,.06,1,mat('#c96f4a'),x,-.03,z);mark(1,1,x,z,{line:-1})}

let plates=new THREE.Group(),count=0,R=3.9;scene.add(plates);
function layout(n){
 if(n===count)return;count=n;R=n>7?5.5:n>5?4.7:3.9;
 scene.remove(plates);plates=new THREE.Group();scene.add(plates);
 for(let i=0;i<n;i++){const p=plate(i);
  mesh(new THREE.CylinderGeometry(1.6,1.4,.3,40),mat('#fbfaf6',{roughness:.25}),p.x,-.15,p.z,plates);
  mesh(new THREE.TorusGeometry(1.45,.09,10,40),mat('#1f5fa8'),p.x,.02,p.z,plates).rotation.x=Math.PI/2;
 }
 resize();
}
const plate=i=>{const a=i*Math.PI*2/count-Math.PI/2;return{x:Math.cos(a)*R,z:Math.sin(a)*R+2.2-R}};
let zoom=false;
function resize(){
 const w=innerWidth,h=innerHeight,a=w/h,t=Math.tan(camera.fov*Math.PI/360);
 renderer.setSize(w,h);camera.aspect=a;camera.updateProjectionMatrix();
 const top=.6-2*R-2.6,zc=(top+11)/2,d=Math.max(Math.max(6.6,R+1.8)/(t*a),(11-top)/2/t);
 camera.position.set(0,d*.88,zc+d*.48);camera.lookAt(0,0,zc);
 if(zoom){const k=Math.max(6.6/(t*a),5.5/t);camera.position.set(0,k*.9,9+k*.43);camera.lookAt(0,0,a>1?7.6:9)}
}
addEventListener('resize',resize);layout(5);resize();
const ring=p=>{const o=mesh(new THREE.TorusGeometry(.6,.08,8,32),mat('#ffc400',{emissive:'#a87800'}),p.x,.42,p.z);o.rotation.x=Math.PI/2;return o};
const focus=v=>{zoom=v;resize()};
return{ring,focus,renderer,scene,camera,tile,layout,plate,rowZ,patX,wallX,floorPos,hits,ghosts,marks,center:()=>2.2-R};
})();
