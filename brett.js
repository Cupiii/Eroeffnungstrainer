// Brett: Anzeige, Ziehen per Tippen oder Wischen, Pfeile. Und der Computer (Stockfish im Worker).
const $=s=>document.querySelector(s);
const warte=ms=>new Promise(r=>setTimeout(r,ms));
const DE={N:'S',B:'L',R:'T',Q:'D'};
const NAME={p:'Bauer',n:'Springer',b:'Läufer',r:'Turm',q:'Dame',k:'König'};
const deSan=s=>s.replace(/[NBRQ]/g,c=>DE[c]).replace('O-O-O','0-0-0').replace('O-O','0-0');
const key=fen=>fen.split(' ').slice(0,4).join(' ');
const uci=m=>m.from+m.to+(m.promotion||'');
// En-passant-Feld nur, wenn wirklich geschlagen werden kann (wie in den Heftdaten)
function schluessel(c){const f=c.fen().split(' ');if(f[3]!=='-'&&!c.moves({verbose:true}).some(m=>m.flags.includes('e')))f[3]='-';return f.slice(0,4).join(' ')}
function zieh(c,u){return c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'})}
function nr(fen,san,immer=true){const f=fen.split(' ');return f[1]==='w'?`${f[5]}. ${deSan(san)}`:immer?`${f[5]}… ${deSan(san)}`:deSan(san)}
function folge(fen,ucis){const c=new Chess(fen);return ucis.map((u,i)=>{const f=c.fen(),m=zieh(c,u);return m?nr(f,m.san,i===0):''}).join(' ')}

// rueck: Es wird eine frühere Stellung gezeigt, ziehen geht dann nicht
const B={c:new Chess(),dreh:false,rueck:false,frei:null,sel:null,el:new Map(),
 xy(q){let x=q.charCodeAt(0)-97,y=8-q[1];return B.dreh?[7-x,7-y]:[x,y]},
 feld(x,y){if(B.dreh){x=7-x;y=7-y}return String.fromCharCode(97+x)+(8-y)},
 bau(){let h='';for(let y=0;y<8;y++)for(let x=0;x<8;x++){const q=B.feld(x,y);h+=`<button data-q="${q}" class="${(x+y)%2?'d':''}">${x===0?`<i class=z>${q[1]}</i>`:''}${y===7?`<i class=l>${q[0]}</i>`:''}</button>`}$('#felder').innerHTML=h;B.fe={};document.querySelectorAll('#felder button').forEach(b=>B.fe[b.dataset.q]=b);B.el.forEach((e,q)=>B.leg(e,q))},
 leg(e,q){const[x,y]=B.xy(q);e.style.left=x*12.5+'%';e.style.top=y*12.5+'%'},
 seite(s){const d=s==='b';if(d!==B.dreh||!B.fe){B.dreh=d;B.bau()}},
 zeig(fen,last){B.c=new Chess(fen);const neu={};for(const q of B.c.SQUARES){const p=B.c.get(q);if(p)neu[q]=p.color+p.type}
  const alt=B.el,el=new Map(),rest=[];for(const[q,e]of alt)if(neu[q]===e.dataset.p){el.set(q,e);delete neu[q]}else rest.push([q,e]);
  for(const q in neu){let i=last&&last.slice(2,4)===q?rest.findIndex(([a,e])=>a===last.slice(0,2)&&e.dataset.p===neu[q]):-1;if(i<0)i=rest.findIndex(([a,e])=>e.dataset.p===neu[q]);let e;if(i>=0)e=rest.splice(i,1)[0][1];else{e=document.createElement('div');e.dataset.p=neu[q];e.innerHTML=FIG[neu[q]];$('#figs').append(e)}B.leg(e,q);el.set(q,e)}
  rest.forEach(([,e])=>e.remove());B.el=el;B.mark('last',last?[last.slice(0,2),last.slice(2,4)]:[]);B.mark('tipp');B.mark('key');B.wahl(null);B.pfeil();B.droh();$('#brett').className='';
  for(const q in B.fe){const p=B.c.get(q);B.fe[q].setAttribute('aria-label',q+(p?`, ${p.color==='w'?'weiß':'schwarz'} ${NAME[p.type]}`:''))}},
 mark(k,qs=[]){for(const q in B.fe)B.fe[q].classList.toggle(k,qs.includes(q))},
 wahl(q){B.sel=q;for(const f in B.fe)B.fe[f].classList.remove('sel','ziel','voll');if(!q)return;B.fe[q].classList.add('sel');for(const m of B.c.moves({square:q,verbose:true})){B.fe[m.to].classList.add('ziel');if(m.captured)B.fe[m.to].classList.add('voll')}},
 // Pfeile: [uci, Farbe, Versatz zur Seite, Dicke]
 pfeil(a=[]){const F={w:'#ffd23f',b:'#ff7a59',g:'#1fb585',r:'#e0304e',m0:'#ffe9a3',m1:'#add3ff',m2:'#ffc6df'};$('#pfeile').innerHTML=a.map(([u,f,v=0,k=1],i)=>{const[a1,b1]=B.xy(u.slice(0,2)),[a2,b2]=B.xy(u.slice(2,4));let x=a1*10+5,y=b1*10+5,X=a2*10+5,Y=b2*10+5;const l=Math.hypot(X-x,Y-y)||1,dx=(X-x)/l,dy=(Y-y)/l;x+=dx*2.6-dy*v;y+=dy*2.6+dx*v;X-=dy*v;Y+=dx*v;const hx=X-dx*3.4,hy=Y-dy*3.4,c=F[f]||f;return`<g stroke="#1b1429" stroke-width=".35" fill="${c}" opacity=".92"><path d="M${x-dy*.9*k} ${y+dx*.9*k}L${hx-dy*.9*k} ${hy+dx*.9*k}L${hx-dy*2.2*k} ${hy+dx*2.2*k}L${X-dx*.4} ${Y-dy*.4}L${hx+dy*2.2*k} ${hy-dx*2.2*k}L${hx+dy*.9*k} ${hy-dx*.9*k}L${x+dy*.9*k} ${y-dx*.9*k}Z"/></g>`}).join('')},
 // Drohungen, unter den Figuren: [{ziel, weg:[[von, nach]], farbe}]. Ecken um die bedrohte Figur, dazu eine gestrichelte Linie vom Angreifer.
 droh(a=[]){const m=q=>{const[x,y]=B.xy(q);return[x*10+5,y*10+5]};$('#droh').innerHTML=a.map(({ziel,weg,farbe},i)=>{const[x,y]=m(ziel),v=a.length>1?i?.7:-.7:0,L=weg.map(([p,q])=>{const[a1,b1]=m(p),[a2,b2]=m(q),l=Math.hypot(a2-a1,b2-b1)||1,s=-(b2-b1)/l*v,t=(a2-a1)/l*v;return`M${a1+s} ${b1+t}L${a2+s} ${b2+t}`}).join(''),E=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([p,q])=>`M${x+p*4.4} ${y+q*1.9}V${y+q*4.4}H${x+p*1.9}`).join('');return`<g fill="none"><path d="${L}" stroke="#fff" stroke-width="1.5" opacity=".75"/><path d="${L}" stroke="${farbe}" stroke-width=".9" stroke-dasharray="2 1.2"/><path d="${E}" stroke="#fff" stroke-width="1.9"/><path d="${E}" stroke="${farbe}" stroke-width="1.2"/></g>`}).join('')},
 // Wartet auf einen legalen Zug und gibt ihn als UCI zurück. Der Zug wird noch nicht ausgeführt.
 zug(){return new Promise(r=>B.frei=r)},
 versuch(a,b){const m=B.c.moves({square:a,verbose:true}).find(m=>m.to===b);if(!m||!B.frei||B.rueck)return false;const f=B.frei;B.frei=null;B.wahl(null);f(a+b+(m.promotion?'q':''));return true},
 blitz(ok){$('#brett').className=ok?'ja':'nein';setTimeout(()=>$('#brett').className='',ok?450:900)}};
{const br=$('#brett');let z=null;
 const auf=e=>{const r=br.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*8),y=Math.floor((e.clientY-r.top)/r.height*8);return x<0||y<0||x>7||y>7?null:B.feld(x,y)};
 const eigen=q=>{const p=q&&B.c.get(q);return p&&p.color===B.c.turn()};
 br.addEventListener('pointerdown',e=>{if(!B.frei||B.rueck||e.button)return;const q=auf(e);if(B.sel&&B.sel!==q&&B.versuch(B.sel,q)){z=0;return}if(eigen(q)){const war=B.sel===q;B.wahl(q);z={q,war,x:e.clientX,y:e.clientY,el:B.el.get(q)};br.setPointerCapture(e.pointerId)}else{B.wahl(null);z=0}});
 br.addEventListener('pointermove',e=>{if(!z)return;if(!z.an&&Math.hypot(e.clientX-z.x,e.clientY-z.y)<6)return;z.an=1;const r=br.getBoundingClientRect();z.el.classList.add('zieh');z.el.style.left=(e.clientX-r.left)/r.width*100-6.25+'%';z.el.style.top=(e.clientY-r.top)/r.height*100-6.25+'%'});
 const ende=e=>{if(!z)return;const y=z;z=null;y.el.classList.remove('zieh');if(y.an){const q=e.type==='pointerup'?auf(e):null;if(q&&q!==y.q&&B.versuch(y.q,q))B.leg(y.el,q);else{B.leg(y.el,y.q);if(q!==y.q)B.wahl(null)}}else if(y.war)B.wahl(null)};
 br.addEventListener('pointerup',ende);br.addEventListener('pointercancel',ende);
 // Tastatur: Enter oder Leertaste auf einem Feld
 br.addEventListener('click',e=>{if(e.detail||!B.frei||B.rueck)return;const q=e.target.closest('button')?.dataset.q;if(!q)return;if(B.sel&&B.versuch(B.sel,q))return;B.wahl(eigen(q)?q:null)});
 br.addEventListener('keydown',e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key],q=document.activeElement?.dataset?.q;if(!d||!q)return;e.preventDefault();e.stopPropagation();const[x,y]=B.xy(q);B.fe[B.feld(Math.min(7,Math.max(0,x+d[0])),Math.min(7,Math.max(0,y+d[1])))].focus()})}
B.seite('w');B.zeig(new Chess().fen());

// Computer: schnelle Variante (WebAssembly), sonst die langsame aus reinem JavaScript
// Werte ab 2900 bedeuten Matt. Sehr hohe Bewertungen ohne Matt bleiben darunter.
const cpZahl=x=>Math.max(-2800,Math.min(2800,+x));
const SF={w:null,tot:false,kette:Promise.resolve(),merk:new Map(),hg:null,
 probier:(f,ms)=>new Promise(r=>{let w;try{w=new Worker(f)}catch(e){return r(null)}const t=setTimeout(()=>{w.terminate();r(null)},ms),weg=()=>{clearTimeout(t);w.terminate();r(null)};w.onerror=weg;w.onmessage=e=>{const l=String(e.data);if(l.includes('uciok')){clearTimeout(t);w.postMessage('setoption name Contempt value 0');w.postMessage('setoption name Analysis Contempt value Off');r(w)}else if(/abort|not supported/i.test(l))weg()};w.postMessage('uci')}),
 nimm(w){if(!w){SF.tot=true;return false}w.onerror=()=>{SF.tot=true;SF.w=null;SF.los?.(null)};SF.w=w;SF.ersatz=SF.probier(SF.datei,30000);return true},
 start(){return SF.da=SF.da||(async()=>{let w=null;try{await WebAssembly.instantiate(new Uint8Array([0,97,115,109,1,0,0,0]));w=await SF.probier(SF.datei='stockfish-wasm.js',10000)}catch(e){}
   if(!w)w=await SF.probier(SF.datei='stockfish.js',30000);return SF.nimm(w)})()},
 // Tief in der Suche reagiert Stockfish oft erst nach Sekunden auf „stop“. Dann übernimmt der bereitstehende Ersatz.
 stopp(){const f=SF.los;if(!f)return;SF.w?.postMessage('stop');setTimeout(()=>{if(SF.los!==f)return;SF.w?.terminate();SF.w=null;SF.da=SF.ersatz.then(SF.nimm);f(f.bisher())},60)},
 // o.zuege: nur diese Züge betrachten
 // Ergebnis: {z: bester Zug, v: Wert in Hundertstel-Bauern aus Sicht der Seite am Zug, pv, d: Tiefe}
 frag(fen,o={}){if(SF.hg&&!o.hinten){SF.hg.lebt=false;SF.hg=null;SF.stopp()}
  const voll=o.kraft==null&&!o.zuege,lauf=async()=>{await SF.start();if(SF.tot||(o.gilt&&!o.gilt()))return null;return new Promise(r=>{let v=0,pv=[],d=0;const t=setTimeout(()=>SF.stopp(),o.zeit||6000),t2=setTimeout(()=>{SF.tot=true;fertig(null)},(o.zeit||6000)+15000);
   const fertig=x=>{clearTimeout(t);clearTimeout(t2);SF.los=null;r(x)};fertig.bisher=()=>pv.length?{z:pv[0],v,pv,d}:null;SF.los=fertig;
   SF.w.onmessage=e=>{const l=String(e.data);let m;if((m=l.match(/score (cp|mate) (-?\d+)/))&&!/bound/.test(l)){d=+(l.match(/ depth (\d+)/)?.[1]||0);v=m[1]==='cp'?cpZahl(m[2]):(m[2]>0?3000-m[2]:-3000-m[2]);const p=l.match(/ pv (.+)/);if(p)pv=p[1].trim().split(' ');if(pv.length){const x={z:pv[0],v,pv,d};if(voll&&!(SF.merk.get(fen)?.d>=d)){SF.merk.set(fen,x);if(SF.merk.size>400)SF.merk.delete(SF.merk.keys().next().value)}o.live?.(x)}}else if(m=l.match(/^bestmove (\S+)/))fertig(m[1]==='(none)'?null:{z:m[1],v,pv,d})};
   SF.w.postMessage('setoption name Skill Level value '+(o.kraft??20));SF.w.postMessage('position fen '+fen);SF.w.postMessage('go depth '+(o.tiefe||12)+(o.zuege?' searchmoves '+o.zuege.join(' '):''))})};return SF.kette=SF.kette.then(lauf,lauf)},
 // Rechnet Stellungen im Hintergrund vor. Jede echte Anfrage bricht das ab.
 vor(fens){if(SF.hg)SF.hg.lebt=false;const h=SF.hg={lebt:true};SF.stopp();fens.forEach(f=>{if(!(SF.merk.get(f)?.d>=16))SF.frag(f,{tiefe:18,zeit:3000,hinten:true,gilt:()=>h.lebt})})},
 // Prüft eine ganze Partie in einem eigenen Worker, damit das Analysebrett daneben frei bleibt. je(i, Ergebnis) nach jeder Stellung.
 async pruefe(fens,je,lebt){await SF.start();const w=SF.datei&&!SF.tot&&await SF.probier(SF.datei,30000);if(!w)return false;
  // Zwei Varianten je Stellung: v2 ist der Wert des zweitbesten Zugs, null bei nur einem legalen Zug
  w.postMessage('setoption name MultiPV value 2');try{for(let i=0;i<fens.length;i++){if(!lebt())return true;if(new Chess(fens[i]).game_over()){je(i,null);continue}const da=SF.merk.get(fens[i]);if(da?.d>=14&&'v2'in da){je(i,da);continue}
   const r=await new Promise(ok=>{let x=null,v2=null;const t=setTimeout(()=>ok(undefined),15000);w.onerror=()=>{clearTimeout(t);ok(undefined)};
    w.onmessage=e=>{const l=String(e.data);const m=l.match(/score (cp|mate) (-?\d+)/),p=l.match(/ pv (.+)/);if(m&&/ multipv 2 /.test(l)){if(!/bound/.test(l))v2=m[1]==='cp'?cpZahl(m[2]):m[2]>0?3000-m[2]:-3000-m[2]}else if(m&&p&&!/bound/.test(l)){const pv=p[1].trim().split(' ');x={z:pv[0],v:m[1]==='cp'?cpZahl(m[2]):m[2]>0?3000-m[2]:-3000-m[2],pv,d:+(l.match(/ depth (\d+)/)?.[1]||0)}}else if(/^bestmove/.test(l)){clearTimeout(t);if(x)x.v2=v2;ok(x)}};
    w.postMessage('position fen '+fens[i]);w.postMessage('go depth 14 movetime 1000')});
   if(r===undefined)return false;if(r&&!(SF.merk.get(fens[i])?.d>=r.d))SF.merk.set(fens[i],r);je(i,r)}return true}finally{w.terminate()}}};

// Menschliche Züge: Maia-3 im Worker, wird erst bei Bedarf geladen
const MAIA={w:null,p:0,tot:false,bereit:false,grund:'',merk:new Map(),wartet:new Map(),nr:0,horch:null,
 start(){if(MAIA.w||MAIA.tot)return;const aus=g=>{MAIA.tot=true;MAIA.bereit=false;MAIA.grund=String(g?.message||g||'Das Rechenmodul ist abgebrochen.');MAIA.w?.terminate();MAIA.w=null;MAIA.wartet.forEach(f=>f(null));MAIA.wartet.clear();MAIA.horch?.()};
  try{MAIA.w=new Worker('maia-arbeiter.js?v=2',{type:'module'})}catch(e){return aus(e)}
  MAIA.w.onerror=aus;MAIA.w.onmessage=({data:d})=>{if(d.fehler)return aus(d.fehler);if(d.p!=null){MAIA.p=d.p;MAIA.horch?.()}if(d.bereit){MAIA.bereit=true;MAIA.horch?.()}if(d.id!=null){MAIA.wartet.get(d.id)?.(d.r);MAIA.wartet.delete(d.id)}}},
 nochmal(){MAIA.tot=false;MAIA.p=0;MAIA.start()},
 // Alle legalen Züge und je Stufe ihre Wahrscheinlichkeiten in Prozent
 async rechne(fen,stufen={}){MAIA.start();if(MAIA.tot)return null;
  const c=new Chess(fen),s=c.turn(),um=u=>s==='w'?u:u.replace(/\d/g,x=>9-x),z=c.moves({verbose:true}).map(uci);if(!z.length)return null;
  // Das Netz sieht jede Stellung aus Sicht der Seite am Zug: bei Schwarz wird das Brett gespiegelt
  const figuren=[];for(const q of c.SQUARES){const p=c.get(q);if(p){const r=s==='w'?q[1]-1:8-q[1];figuren.push(((q.charCodeAt(0)-97)+r*8)*12+'pnbrqk'.indexOf(p.type)+(p.color===s?0:6))}}
  const id=++MAIA.nr,r=await new Promise(f=>{MAIA.wartet.set(id,f);MAIA.w.postMessage({id,figuren,z:z.map(um),...stufen})});return r&&{z,r}},
 // Ergebnis: für 1000, 1500, 2000 je [uci, Prozent] des wahrscheinlichsten Zugs
 async frag(fen){if(MAIA.merk.has(fen))return MAIA.merk.get(fen);const a=await MAIA.rechne(fen);if(!a)return null;const{z,r}=a;
  const e=r.map(w=>{const i=w.indexOf(Math.max(...w));return[z[i],w[i]]});MAIA.merk.set(fen,e);return e},
 // Ein Zug wie von einem Menschen mit dieser Elo: zufällig nach Maias Wahrscheinlichkeiten (Temperatur 1).
 // Nur die seltensten Züge, zusammen höchstens 5 %, fallen weg (Top-p 0,95).
 waehle(z,w,zufall=Math.random()){const o=z.map((u,i)=>[u,w[i]]).sort((a,b)=>b[1]-a[1]),k=[];let s=0;for(const x of o){k.push(x);s+=x[1];if(s>=95)break}let r=zufall*s;return(k.find(x=>(r-=x[1])<0)||k[0])[0]},
 async zug(fen,elo,gegner=elo){const a=await MAIA.rechne(fen,{selbst:[elo],gegner:[gegner]});return a&&MAIA.waehle(a.z,a.r[0])}};
