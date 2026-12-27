// Avversari del computer: valutano ogni mossa valida. Livelli: 1 facile, 2 medio, 3 difficile
window.Bot=(()=>{
const I=[0,1,2,3,4];
function cell(p,r,x,c){ // punti immediati + avvicinamento ai bonus
 const full=(i,j)=>p.wall[i]&&p.wall[i][j]!=null;
 const run=(a,b)=>{let n=0,i=r+a,j=x+b;while(full(i,j)){n++;i+=a;j+=b}return n};
 const h=1+run(0,1)+run(0,-1),v=1+run(1,0)+run(-1,0);
 const row=p.wall[r].filter(y=>y!==null).length,col=p.wall.filter(w=>w[x]!==null).length,same=p.wall.flat().filter(y=>y===c).length;
 return(h>1||v>1?(h>1?h:0)+(v>1?v:0):1)+row*.2+col*col*.3+same*same*.2+(2-Math.abs(x-2))*.2;
}
const best=(S,p,r,c)=>Math.max(0,...cols(S.free,p,r,c).map(x=>cell(p,r,x,c)));
function value(S,p,m,got,marker){
 let over=got+(marker?1:0),v=marker?.6:0;
 if(m.line>=0){
  const r=m.line,have=p.lines[r].length,put=Math.min(got,r+1-have),done=(have+put)/(r+1);
  over-=put;
  v+=best(S,p,r,m.c)*(done===1?1:done*.6);
  if(done<1)v-=(1-done)*r*.35;
 }
 for(let i=p.floor.length;i<Math.min(7,p.floor.length+over);i++)v-=PEN[i];
 return v-(m.line<0?.5:0);
}
function moves(S,p){
 const out=[];
 [S.center,...S.fac].forEach((list,k)=>new Set(list).forEach(c=>{
  const got=list.filter(y=>y===c).length;
  [-1,...I].forEach(line=>{
   if(line>=0&&!canLine(S.free,p,line,c))return;
   const m={t:'take',src:k-1,c,line};
   out.push({m,v:value(S,p,m,got,k===0&&S.marker)});
  });
 }));
 return out.sort((a,b)=>b.v-a.v);
}
function move(S,seat,level){
 const p=S.p[seat];
 if(S.pending){const r=S.pending.r,c=p.lines[r][0];
  return{t:'col',x:cols(true,p,r,c).sort((a,b)=>cell(p,r,b,c)-cell(p,r,a,c))[0]}}
 const all=moves(S,p);
 if(level===1)return(Math.random()<.2?all[Math.random()*all.length|0]:all[Math.random()*Math.min(4,all.length)|0]).m;
 if(level===3){
  const opp=S.p[(seat+1)%S.p.length];
  for(const o of all.slice(0,20)){
   const m=o.m,src=m.src<0?S.center:S.fac[m.src],rest=src.filter(y=>y!==m.c);
   const next={...S,marker:S.marker&&m.src>=0,center:m.src<0?rest:[...S.center,...rest],fac:S.fac.map((f,i)=>i===m.src?[]:f)};
   const reply=moves(next,opp)[0];
   o.h=o.v-(reply?reply.v*.6:0);
  }
  return all.slice(0,20).sort((a,b)=>b.h-a.h)[0].m;
 }
 return all[0].m;
}
return{move};
})();
