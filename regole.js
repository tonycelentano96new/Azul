// Regole del gioco, condivise da 2D e 3D
const PEN=[1,1,2,2,2,3,3];
/* regole (eseguite solo da chi ospita) */
const at=(r,x)=>(x+5-r)%5,NOMI=['blu','gialle','rosse','nere','azzurre'];
function cols(free,p,r,c){
 if(p.wall[r].includes(c))return[];
 return[0,1,2,3,4].filter(x=>p.wall[r][x]===null&&(free?p.wall.every(w=>w[x]!==c):at(r,x)===c));
}
function canLine(free,p,r,c){const l=p.lines[r];return l.length<=r&&(!l.length||l[0]===c)&&cols(free,p,r,c).length>0}
function newGame(){
 const bag=[];for(let c=0;c<5;c++)for(let i=0;i<20;i++)bag.push(c);
 S={free,steps:[],bag,lid:[],round:0,turn:Math.random()*players.length|0,start:0,phase:'take',pending:null,winners:null,
 p:players.map(()=>({score:0,lines:[[],[],[],[],[]],wall:[0,1,2,3,4].map(()=>Array(5).fill(null)),floor:[]}))};
 S.start=S.turn;deal();
}
function draw(){
 if(!S.bag.length){S.bag=S.lid;S.lid=[]}
 return S.bag.length?S.bag.splice(Math.random()*S.bag.length|0,1)[0]:null;
}
function deal(){
 S.round++;S.phase='take';S.turn=S.start;S.center=[];S.marker=true;
 S.fac=Array.from({length:players.length*2+1},()=>[0,1,2,3].map(draw).filter(x=>x!==null));
}
function toFloor(p,tiles){for(const c of tiles)p.floor.length<7?p.floor.push(c):S.lid.push(c)}
function take(seat,m){
 if(S.phase!=='take'||seat!==S.turn)return;
 const src=m.src<0?S.center:S.fac[m.src],p=S.p[seat];
 if(!src||!src.includes(m.c)||!(m.line===-1||(p.lines[m.line]&&canLine(S.free,p,m.line,m.c))))return;
 const got=src.filter(x=>x===m.c),rest=src.filter(x=>x!==m.c);
 if(m.src<0){S.center=rest;if(S.marker){S.marker=false;S.start=seat;p.floor.unshift(5);if(p.floor.length>7)S.lid.push(p.floor.pop())}}
 else{S.fac[m.src]=[];S.center.push(...rest)}
 if(m.line>=0){const l=p.lines[m.line];while(got.length&&l.length<=m.line)l.push(got.pop())}
 toFloor(p,got);
 S.log={n:Date.now(),seat,c:m.c,count:src.length-rest.length,src:m.src,line:m.line};
 if(S.center.length||S.fac.some(f=>f.length))S.turn=(S.turn+1)%players.length;
 else{S.phase='tile';S.snap=JSON.parse(JSON.stringify(S.p));tiling()}
}
function step(p,pts,txt,cells){
 const d=Math.max(-p.score,pts);p.score+=d;
 S.steps.push({p:S.p.indexOf(p),d,txt,cells,total:p.score,floor:[...p.floor],lines:p.lines.map(l=>[...l]),wall:p.wall.map(w=>[...w])});
}
function place(p,r,x){
 const c=p.lines[r][0];p.wall[r][x]=c;S.lid.push(...p.lines[r].slice(1));p.lines[r]=[];
 const run=(dr,dc)=>{let n=0,i=r+dr,j=x+dc;while(p.wall[i]&&p.wall[i][j]!=null){n++;i+=dr;j+=dc}return n};
 const a=run(0,-1),h=1+a+run(0,1),b=run(-1,0),v=1+b+run(1,0);
 const cells=[[r,x]];for(let i=0;i<h;i++)cells.push([r,x-a+i]);for(let i=0;i<v;i++)cells.push([r-b+i,x]);
 step(p,h>1||v>1?(h>1?h:0)+(v>1?v:0):1,h>1&&v>1?`Riga da ${h} + colonna da ${v}`:h>1?`Riga da ${h}`:v>1?`Colonna da ${v}`:'Piastrella isolata',h>1||v>1?cells.filter(([i,j])=>(i===r&&h>1)||(j===x&&v>1)):[[r,x]]);
}
function tiling(){
 const n=players.length;
 for(let k=0;k<n;k++){const i=(S.start+k)%n,p=S.p[i];
  for(let r=0;r<5;r++){if(p.lines[r].length!==r+1)continue;
   const o=cols(S.free,p,r,p.lines[r][0]);
   if(!o.length){toFloor(p,p.lines[r]);p.lines[r]=[]}
   else if(S.free){S.pending={p:i,r};S.turn=i;return}
   else place(p,r,o[0]);
  }
  if(p.floor.length)step(p,-p.floor.reduce((a,_,i)=>a+PEN[i],0),'Penalità del pavimento',[]);
  S.lid.push(...p.floor.filter(c=>c<5));p.floor=[];
 }
 S.pending=null;
 const rows=p=>p.wall.filter(w=>w.every(x=>x!==null)).length;
 const report=()=>{S.report={id:Date.now(),steps:S.steps};S.steps=[]};
 if(!S.p.some(rows)){report();return deal()}
 const all=[0,1,2,3,4];
 for(const p of S.p){
  all.forEach(i=>{if(p.wall[i].every(c=>c!==null))step(p,2,'Bonus riga completa',all.map(x=>[i,x]))});
  all.forEach(i=>{if(p.wall.every(w=>w[i]!==null))step(p,7,'Bonus colonna completa',all.map(r=>[r,i]))});
  all.forEach(c=>{const l=[];p.wall.forEach((w,r)=>w.forEach((v,x)=>v===c&&l.push([r,x])));if(l.length===5)step(p,10,'Bonus colore completo',l)});
 }
 report();
 const key=p=>p.score*10+rows(p),best=Math.max(...S.p.map(key));
 S.winners=S.p.map((p,i)=>key(p)===best?i:-1).filter(i=>i>=0);S.phase='end';
}
function act(seat,m){
 if(m.t==='take')take(seat,m);
 if(m.t==='col'&&S.pending&&S.pending.p===seat){
  const p=S.p[seat],r=S.pending.r;
  if(cols(true,p,r,p.lines[r][0]).includes(m.x)){place(p,r,m.x);tiling()}
 }
}


// giocatori che completeranno di sicuro una riga del muro in questo turno
function ultimo(s){
 return s.p.map((_,i)=>i).filter(i=>{const p=s.p[i];return p.wall.some((w,r)=>{
  const l=p.lines[r];if(l.length!==r+1||w.filter(v=>v!==null).length!==4)return false;
  const x=cols(s.free,p,r,l[0])[0];
  // muro libero: non è certo se una riga più in alto dello stesso colore può occupare la colonna
  return x!==undefined&&!(s.free&&p.lines.slice(0,r).some((m,q)=>m[0]===l[0]&&p.wall[q][x]===null&&!p.wall[q].includes(l[0])));
 })});
}
