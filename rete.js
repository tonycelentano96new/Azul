// Stato, salvataggi e collegamento, condivisi da 2D e 3D
const PFX='fornace-v2-',SYM=['●','▲','■','◆','✚'],$=id=>document.getElementById(id);
const load=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const token=load('fTok')||Math.random().toString(36).slice(2);save('fTok',token);
let peer,conn,isHost,code,players=[],S=null,V=null,sel=null,free=false,msg='',timer;

let local=false,hand=false,seen=0,shown=0,show=null;
/* rete */
function view(seat){
 return{t:'state',me:seat,code,names:players.map(p=>p.name),on:players.map((p,i)=>!i||!!(p.conn&&p.conn.open)),S:S&&{...S,bag:S.bag.length,lid:null}};
}
let bt;
function botTurn(){
 clearTimeout(bt);
 if(S.phase==='end'||!players[S.turn].bot)return;
 bt=setTimeout(()=>{if(show||window.hold)return botTurn();act(S.turn,Bot.move(S,S.turn,players[S.turn].bot));sync()},1500);
}
function sync(){
 if(local){save('fLocal',{free,S,players});const was=V&&V.me,solo=players.some(p=>p.bot);V={me:solo?0:S.turn,code:'locale',names:players.map(p=>p.name),on:players.map(()=>true),S};if(!solo&&was!==S.turn&&S.phase!=='end')hand=true;render();if(solo)botTurn();return}
 save('fHost2',{code,free,S,players:players.map(p=>({token:p.token,name:p.name}))});
 players.forEach((p,i)=>i&&p.conn&&p.conn.open&&p.conn.send(view(i)));
 V=view(0);render();
}
function host(old){
 isHost=true;
 if(old){({code,free,S,players}=old)}
 else{free=$('free').value==='1';code=Array.from({length:5},()=>'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.random()*23|0]).join('');players=[{token,name:myName()}]}
 open();
 function open(){
  peer=new Peer(PFX+code);
  peer.on('open',sync);
  peer.on('disconnected',()=>setTimeout(()=>peer.destroyed||peer.reconnect(),2000));
  peer.on('error',e=>{if(e.type==='unavailable-id'){peer.destroy();setTimeout(open,3000)}else{msg='Rete: '+e.type;render()}});
  peer.on('connection',c=>{
   c.on('data',m=>{
    if(m.t==='join'){
     let i=players.findIndex(p=>p.token===m.token);
     if(i<0){if(S||players.length>3)return c.send({t:'err',text:'Partita piena o già iniziata'});i=players.push({token:m.token,name:String(m.name).slice(0,14)})-1}
     players[i].conn=c;
    }else{const i=players.findIndex(p=>p.conn===c);if(i<1||!S)return;act(i,m)}
    sync();
   });
   c.on('close',sync);
  });
 }
}
function join(){
 code=$('code').value.trim().toUpperCase();if(!code)return;
 const name=myName();save('fGuest',{code});
 msg='Collegamento…';render();
 peer=new Peer();
 const retry=()=>{clearTimeout(timer);timer=setTimeout(link,3000)};
 function link(){
  if(peer.disconnected)peer.reconnect();
  if(conn&&conn.open)return;
  conn=peer.connect(PFX+code,{reliable:true});
  conn.on('open',()=>conn.send({t:'join',token,name}));
  conn.on('data',m=>{if(m.t==='err'){msg=m.text}else{V=m;msg=''}sel=null;render()});
  conn.on('close',()=>{msg='Connessione persa, riprovo…';render();retry()});
 }
 peer.on('open',link);
 peer.on('error',e=>{msg=e.type==='peer-unavailable'?'Stanza non trovata, riprovo…':'Rete: '+e.type;render();retry()});
 document.addEventListener('visibilitychange',()=>document.hidden||retry());
}
const send=m=>{sel=null;if(isHost){act(local?V.me:0,m);sync()}else if(conn&&conn.open){conn.send(m);render()}};
function myName(){const n=$('name').value.trim()||'Giocatore';save('fName',n);navigator.wakeLock?.request('screen').catch(()=>{});return n}


// Mostra l'ultima mossa prima del riepilogo e avvisa dell'ultimo turno
let tenuto=0;
function presenta(disegna){
 const real=V&&V.S;
 if(real&&real.snap&&real.report&&real.report.id!==tenuto&&real.log&&real.log.n!==seen){
  tenuto=real.report.id;window.hold=true;setTimeout(()=>{window.hold=false;render()},2000);
 }
 const h=hand;
 if(window.hold&&real&&real.report&&real.report.id===tenuto){V.S={...real,p:real.snap,fac:real.fac.map(()=>[]),center:[],marker:false,phase:'tile',pending:null,report:null,turn:real.log.seat};hand=false}
 disegna();
 const s=V&&V.S,chi=s&&s.phase!=='end'?ultimo(s):[];
 if(chi.length)document.querySelector('#app>h2')?.insertAdjacentHTML('afterend',`<div style="background:#c62828;color:#fff;text-align:center;font-weight:700;padding:6px;border-radius:8px;margin:4px 0">⚠ Ultimo turno! Riga completa per ${chi.map(i=>esc(V.names[i])).join(', ')}</div>`);
 if(V)V.S=real;hand=h;
}
