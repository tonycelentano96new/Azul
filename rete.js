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
 bt=setTimeout(()=>{if(show)return botTurn();act(S.turn,Bot.move(S,S.turn,players[S.turn].bot));sync()},1500);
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
  diag('creo stanza '+code+', libreria '+typeof window.Peer);
  peer=new Peer(PFX+code);
  peer.on('open',()=>diag('collegato al servizio'));
  peer.on('error',e=>diag('errore rete: '+e.type+' '+e.message));
  peer.on('disconnected',()=>diag('scollegato dal servizio'));
  peer.on('close',()=>diag('collegamento chiuso'));
  const wait=setTimeout(()=>{msg='Il servizio di collegamento non risponde (server: '+(peer.disconnected?'scollegato':'in attesa')+'). Controlla la rete e riprova.';render()},10000);
  peer.on('open',()=>{clearTimeout(wait);msg='';try{sync();diag('schermata stanza mostrata')}catch(x){diag('ERRORE in sync: '+x.message)}});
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


// diagnostica temporanea
function diag(t){
 if(!document.body)return;
 let d=document.getElementById('diag');
 if(!d){d=document.createElement('pre');d.id='diag';d.style.cssText='position:fixed;left:4px;right:4px;bottom:4px;max-height:35vh;overflow:auto;margin:0;padding:6px;background:#000d;color:#7f7;font-size:11px;white-space:pre-wrap;z-index:99';document.body.append(d)}
 d.textContent+=new Date().toLocaleTimeString()+' '+t+'\n';
}
if(window.addEventListener){
 addEventListener('error',e=>diag('ERRORE '+e.message+' '+(e.filename||'').split('/').pop()+':'+e.lineno));
 addEventListener('unhandledrejection',e=>diag('ERRORE '+e.reason));
}
