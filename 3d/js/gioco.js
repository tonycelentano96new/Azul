let shownKey=null;
/* interfaccia */
const tile=(c,attr='',cls='')=>c===5?'<span class="tile first">1</span>':`<button class="tile c${c} ${cls}" aria-label="${NOMI[c]}" ${attr}></button>`;
const slot=(attr='',cls='')=>`<button class="tile slot ${cls}" ${attr}></button>`;
function board(i){
 const s=V.S,p=s.p[i],mine=i===V.me,choosing=mine&&sel&&s.turn===i&&s.phase==='take';
 let h=`<section class="board ${s.turn===i&&s.phase!=='end'?'turn':''} ${mine?'':'other'}"><h2>${esc(V.names[i])}${mine?' (tu)':''}: ${p.score} punti ${V.on[i]?'':'(scollegato)'}</h2>`;
 for(let r=0;r<5;r++){
  const ok=choosing&&canLine(s.free,p,r,sel.c),a=ok?`data-line="${r}"`:'';
  const L=s.log,last=L&&L.seat===i&&L.line===r;
  h+=`<div class="row"><div class="pat ${ok?'ok':last?'last':''}" data-row="${i}-${r}" ${a}>`;
  for(let k=r;k>=0;k--)h+=k<p.lines[r].length?tile(p.lines[r][k],a):slot(a);
  h+='</div>';
  const P=s.pending,opts=mine&&P&&P.p===i&&P.r===r?cols(true,p,r,p.lines[r][0]):[];
  for(let x=0;x<5;x++){const c=p.wall[r][x];
   h+=c!==null?tile(c):opts.includes(x)?slot(`data-col="${x}"`,'ok'):s.free?slot():tile(at(r,x),'','ghost');
  }
  h+='</div>';
 }
 const fa=choosing?'data-line="-1"':'';
 h+=`<div class="row ${choosing?'ok':''}" data-row="${i}--1" ${fa}>`;
 for(let k=0;k<7;k++)h+=`<span>${k<p.floor.length?tile(p.floor[k],fa):slot(fa)}<br><small>−${PEN[k]}</small></span>`;
 return h+'</div></section>';
}
function overlay(){
 const end=V?.S?.phase==='end';if(!end)party=false;else if(!show&&!party){party=true;setTimeout(confetti)}
 let o=$('over');
 if(!show&&!hand){o?.remove();if(shownKey){shownKey=null;Tavolo.clear();Scena.focus(false);render()}return}
 if(!o){o=document.createElement('div');o.id='over';o.className='over';document.body.append(o)}
 o.className=show?'panel':'over';
 if(show){const x=show.steps[show.i],k=render.id+':'+show.i;
  if(k!==shownKey){shownKey=k;Tavolo.replay(x);
   const wait=(x.txt.startsWith('Penal')?.6:x.txt.startsWith('Bonus')?1.3:2.2)+'s';
   o.innerHTML=`<b>${esc(V.names[x.p])}</b><span>${x.txt}</span><div class="pt" style="animation-delay:${wait}"><h1 class="${x.d>0?'up':'down'}">${x.d>0?'+':''}${x.d}</h1><b class="tot ${x.d>0?'gu':'rd'}" style="animation-delay:${wait}">Totale: ${x.total}</b></div><div><button data-do="next">Avanti</button> <button data-do="skip">Salta</button></div>`}
 }else o.innerHTML=`<h1>Passa il telefono a ${esc(V.names[V.me])}</h1><button data-do="ready">Sono pronto</button>`;
}
function advance(){clearTimeout(shown);if(!show)return;if(++show.i>=show.steps.length)show=null;else shown=setTimeout(advance,4200);overlay()}
function fly(from,L){
 const to=document.querySelector(`[data-row="${L.seat}-${L.line}"]`)?.getBoundingClientRect();if(!to)return;
 from.forEach(([el,r],k)=>{const g=el.cloneNode();g.removeAttribute('data-src');g.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;margin:0;z-index:4;pointer-events:none`;document.body.append(g);
  g.animate([{},{transform:`translate(${to.left+to.width/2-r.left}px,${to.top-r.top}px)`}],{duration:700,delay:k*80,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>g.remove()});
}
let ac,party=false;
function clack(){
 if(!ac||load('fMute'))return;
 [0,.07].forEach(w=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+w;o.type='triangle';o.frequency.setValueAtTime(2100,t);o.frequency.exponentialRampToValueAtTime(700,t+.05);g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.001,t+.08);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.09)});
}
function confetti(){
 for(let i=0;i<40;i++){const e=document.createElement('span');e.className='tile conf c'+i%5;e.style.left=Math.random()*95+'vw';document.body.append(e);
  e.animate([{},{transform:`translateY(110vh) rotate(${Math.random()*720}deg)`}],{duration:2000+Math.random()*2000,delay:Math.random()*800}).onfinish=()=>e.remove()}
}
function render(){presenta(disegnaTutto)}
function disegnaTutto(){
 const L=V?.S?.log,move=L&&L.n!==seen;
 const from=move?[...document.querySelectorAll(`[data-src="${L.src}"][data-c="${L.c}"]`)].map(e=>[e,e.getBoundingClientRect()]):[];
 draw_();
 if(move){seen=L.n;fly(from,L);clack()}
 const P=V?.S?.report;
 if(P&&P.id!==render.id){render.id=P.id;if(P.steps.length){show={steps:P.steps,i:0};clearTimeout(shown);shown=setTimeout(advance,4200)}}
 overlay();
}
function draw_(){
 if(!V?.S)Tavolo.clear();
 const a=$('app');
 if(!V){
  if($('name')){$('msg').textContent=msg;return}
  const h=load('fHost2'),g=load('fGuest');
  const inv=location.hash.slice(1);
  a.innerHTML=`<div class="lobby"><div class="frieze">${[0,1,2,3,4].map(c=>tile(c,`style="animation-delay:${c*.12}s"`)).join('')}</div><h1 class="title">Fornace</h1>
  <input id="name" maxlength="14" placeholder="Il tuo nome" value="${esc(load('fName')||'')}">
  <select id="free"><option value="0">Muro colorato</option><option value="1">Muro libero</option></select>
  <details name="m"><summary>Crea stanza</summary><div><button data-do="host">Crea</button>${h?'<button data-do="resume">Riprendi la partita che ospitavi</button>':''}</div></details>
  <details name="m" ${inv?'open':''}><summary>Entra</summary><div><input id="code" maxlength="5" placeholder="Codice stanza" value="${esc(inv||g?.code||'')}"><button data-do="join">Entra nella stanza</button></div></details>
  <details name="m"><summary>Contro il computer</summary><div><select id="nbot"><option value="1">1 avversario</option><option value="2">2 avversari</option><option value="3">3 avversari</option></select><select id="level"><option value="1">Facile</option><option value="2" selected>Medio</option><option value="3">Difficile</option></select><button data-do="bots">Gioca</button>${load('fLocal')?'<button data-do="relocal">Riprendi la partita</button>':''}</div></details>
  <details name="m"><summary>Stesso telefono</summary><div><input id="locals" placeholder="Nomi: Anna, Marco"><button data-do="local">Gioca</button>${load('fLocal')?'<button data-do="relocal">Riprendi la partita</button>':''}</div></details>
  <a href="../index.html">Versione 2D</a><p id="msg">${esc(msg)}</p></div>`;return;
 }
 const s=V.S;
 if(!s){a.innerHTML=`<div class="lobby"><h1>Stanza ${esc(V.code)}</h1><p>${V.names.map(esc).join('<br>')}</p>${isHost?`<button data-do="start" ${V.names.length<2?'disabled':''}>Inizia la partita</button>`:'<p>Attendi che inizi la partita.</p>'}${location.protocol.startsWith('http')?'<button data-do="copy">Copia il link di invito</button>':''}<p>${esc(msg)}</p></div>`;return}
 const L2=s.log;
 if(L2&&L2.n!==lastN){lastN=L2.n;manual=null;clearTimeout(back);temp=L2.seat!==V.me?L2.seat:null;if(temp!==null)back=setTimeout(()=>{temp=null;render()},2600)}
 const who=manual??temp??V.me,mio=s.turn===V.me&&who===V.me&&s.phase!=='end';
 if(!mio||(sel&&s.phase!=='take'))sel=null;
 const status=window.hold?'Ultima mossa del turno…':s.phase==='end'?'Vince '+s.winners.map(i=>esc(V.names[i])).join(' e '):s.turn===V.me?(s.pending?'Tocca la casella sul muro':sel?'Ora tocca una riga o il pavimento':'Tocca a te: scegli un colore'):'Tocca a '+esc(V.names[s.turn]);
 a.innerHTML=`<h2>${status}</h2><p>${L2?`${esc(V.names[L2.seat])}: ${L2.count} ${NOMI[L2.c]} → ${L2.line<0?'pavimento':'riga '+(L2.line+1)}`:'Turno '+s.round} ${esc(msg)}</p><div class="chips">${s.p.map((p,i)=>`<button class="${i===who?'on':''}" data-do="view" data-i="${i}">${esc(V.names[i])}: ${p.score}${V.on[i]?'':' ⚠'}</button>`).join('')}</div><div class="bar"><span>Stanza ${esc(V.code)} · sacchetto ${s.bag.length??s.bag}</span>${s.phase==='end'&&isHost?'<button data-do="start">Gioca ancora</button>':''}<button data-do="mute">${load('fMute')?'Suoni: no':'Suoni: sì'}</button><button data-do="exit">Esci</button></div>`;
 const P=s.pending,p=s.p[V.me];
 const glow=d=>mio&&(d.col!==undefined?!!P&&P.p===V.me&&d.row===P.r&&cols(true,p,P.r,p.lines[P.r][0]).includes(d.col):!!sel&&(d.line<0||canLine(s.free,p,d.line,sel.c)));
 if(!show)Tavolo.show(s,who,sel,glow);
 Tavolo.onTile=(src,c)=>{if(mio&&s.phase==='take'&&c<5){sel={src,c};render()}};
 Tavolo.onSlot=d=>{if(!glow(d))return false;send(d.col!==undefined?{t:'col',x:d.col}:{t:'take',...sel,line:d.line});return true};
}
let lastN=0,manual=null,temp=null,back;
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-do],[data-src],[data-line],[data-col]');if(!t)return;
 const d=t.dataset;
 ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume();
 if(d.do==='view'){manual=+d.i;render()}
 else if(d.do==='mute'){save('fMute',!load('fMute'));render()}
 else if(d.do==='next')advance();
 else if(d.do==='skip'){show=null;clearTimeout(shown);overlay()}
 else if(d.do==='ready'){hand=false;overlay()}
 else if(d.do==='local'){const n=$('locals').value.split(',').map(x=>x.trim().slice(0,14)).filter(Boolean);if(n.length<2||n.length>4){$('msg').textContent='Scrivi da 2 a 4 nomi separati da virgole';return}free=$('free').value==='1';players=n.map(name=>({name}));local=isHost=true;newGame();sync()}
 else if(d.do==='bots'){free=$('free').value==='1';const lv=+$('level').value;players=[{name:myName()},...Array.from({length:+$('nbot').value},(_,i)=>({name:'Bot '+(i+1),bot:lv}))];local=isHost=true;newGame();sync()}
 else if(d.do==='relocal'){({free,S,players}=load('fLocal'));local=isHost=true;sync()}
 else if(d.do==='host'){msg='Creo la stanza…';host();render()}
 else if(d.do==='join')join();
 else if(d.do==='resume'){myName();host(load('fHost2'))}
 else if(d.do==='start'){newGame();sync()}
 else if(d.do==='copy'){navigator.clipboard?.writeText(location.href.split('#')[0]+'#'+V.code);t.textContent='Link copiato'}
 else if(d.do==='exit'){location.hash='';location.reload()}
 else if(d.src!==undefined){if(V.S.phase==='take'&&V.S.turn===V.me){sel={src:+d.src,c:+d.c};render()}}
 else if(d.line!==undefined)send({t:'take',...sel,line:+d.line});
 else send({t:'col',x:+d.col});
});
render();
