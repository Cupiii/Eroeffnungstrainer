// Weiterüben mit Maia: ab einer Stellung spielen, Vorteil verwerten, Bilanz pro Eröffnung, Lücken im Repertoire, Schachuhr.

// ---------- Ab einer Stellung gegen Maia ----------
// z: Züge bis dorthin (uci), f: eigene Farbe. o: {innen: laufender Ablauf, der danach weitergeht, zurueck: Funktion nach dem Ende, zurueckText, vorteil: {k, v, weiter}}
// Zählt nie für die Elo. Läuft ohne Uhr.
function abHier(z,f,o={}){const l=o.innen||neu(),c=new Chess(),ms=[];spielfeld(true);if(!o.innen)nav('partie');scrollTo(0,0);SF.start();
 for(const u of z){const m=zieh(c,u);if(!m)break;ms.push([u,deSan(m.san),'',m.san])}
 B.seite(f);B.zeig(c.fen(),ms.at(-1)?.[0]);notation(ms,ms.length);
 return computer(l,c,f,ms,{elo:ST.p.mg||passend(),zaehlt:false,farbe:f,ab:ms.length,...o,nochmal:()=>abHier(z,f,o)})}
const zugNr=n=>Math.floor(n/2)+1; // Zugnummer, wenn schon n Halbzüge gespielt sind

// ---------- Schachuhr ----------
// Läuft nur für dich und erst ab deinem zweiten Zug. [Sekunden, Zugabe pro Zug, Name]
const UHREN=[[0,0,'Ohne Uhr'],[180,2,'3 Minuten + 2 Sekunden pro Zug'],[300,0,'5 Minuten'],[600,0,'10 Minuten'],[600,5,'10 Minuten + 5 Sekunden pro Zug'],[900,10,'15 Minuten + 10 Sekunden pro Zug'],[1800,0,'30 Minuten']];
const uhrText=ms=>{const s=Math.max(0,ms)/1000;if(s<20)return s.toFixed(1).replace('.',',');const g=Math.ceil(s);return`${Math.floor(g/60)}:${String(g%60).padStart(2,'0')}`};
function uhrZeig(ms){const u=$('#uhr');if(u){u.textContent=uhrText(ms);u.classList.toggle('knapp',ms<30000)}}
const uhrKasten=ms=>`<div class="uz"><span>Deine Zeit</span><strong id="uhr" role="timer" aria-live="off" class="${ms<30000?'knapp':''}">${uhrText(ms)}</strong></div>`;
// Startet die Uhr. p wird „zeit“, wenn sie abläuft. halt() gibt die Restzeit zurück.
function uhrLos(rest,lebt){const t0=Date.now(),da=()=>Math.max(0,rest-(Date.now()-t0));let iv;const p=new Promise(r=>{const tick=()=>{if(!lebt())return clearInterval(iv);uhrZeig(da());if(!da()){clearInterval(iv);r('zeit')}};iv=setInterval(tick,100)});return{p,halt(){clearInterval(iv);return da()}}}
const nurKoenig=(c,s)=>!c.SQUARES.some(q=>{const p=c.get(q);return p&&p.color===s&&p.type!=='k'});

// ---------- Vorteil verwerten ----------
// Je Partie eine Stellung, in der du am Zug und klar besser warst (3 bis 29 Bauern, kein Matt). Zuerst die, in denen du den Vorteil verspielt hast.
// ST.p.vg: Schlüssel -> [Versuche, Siege]
const klar=v=>v>=300&&v<2900;
function vorteile(){const r=[];for(const p of partien()){if(p.s||!p.a)continue;const t=p.f==='w'?1:-1,a=p.a.find(x=>klar(t*x[2])),[j,v]=a?[a[0]-1,a[2]]:p.w||[];if(!j)continue;const k=p.t+'.'+j;r.push({k,p,j,v:t*v,fehler:!!a,g:ST.p.vg?.[k]||[0,0]})}
 return r.sort((a,b)=>a.g[1]-b.g[1]||a.g[0]-b.g[0]||(a.p.e===1)-(b.p.e===1)||b.fehler-a.fehler||b.p.t-a.p.t)}
function vorteilMerke(k,sieg){const da=new Set(vorteile().map(x=>x.k)),vg={};for(const i in ST.p.vg||{})if(da.has(i))vg[i]=ST.p.vg[i];const g=vg[k]||[0,0];vg[k]=[g[0]+1,g[1]+(sieg?1:0)];setz({vg})}
function vorteilSpielen(){const x=vorteile()[0];if(!x)return zeigPartie();
 return abHier(x.p.z.split(' ').slice(0,x.j),x.p.f,{zurueck:zeigPartie,vorteil:{k:x.k,v:x.v,p:x.p,mehr:vorteile().length>1}})}
const vorteilText=({v,p})=>`<p>Diese Stellung hattest du am ${datum(p.t)} (${ausgang(p).toLowerCase()}). Du stehst klar besser: <b>${wertText(v)}</b> für dich. Hol den Sieg.</p>`;

// ---------- Eröffnungen verbessern: Kasten auf der Seite „Partie“ ----------
const eroeffnungsKasten=()=>`<div class="lern"><h3>Eröffnungen verbessern</h3><p>Sieh nach, welche Eröffnungen dir Punkte bringen und welche häufigen Gegnerzüge dein Repertoire noch nicht beantwortet.</p><div class="r"><button class="k an" data-w="bilanz" ${gezaehlt().length?'':'disabled'}>Bilanz pro Eröffnung</button><button class="k" data-w="luecken" ${aktiv().length?'':'disabled'}>Lücken finden</button></div></div>`;

// ---------- Bilanz pro Eröffnung ----------
// Beendete Partien ab der Grundstellung. Übungen ab einer Stellung zählen nicht.
const gezaehlt=()=>partien().filter(p=>!p.s&&p.e!=null);
const punkte=x=>String(x).replace('.',',');
const BUCH={k:'',m:new Map()}; // Abgleich je Partie merken, solange das Repertoire gleich bleibt
function buchStand(p){const k=JSON.stringify(ST.p.a);if(BUCH.k!==k){BUCH.k=k;BUCH.m.clear()}if(BUCH.m.has(p.t))return BUCH.m.get(p.t);
 const H=stellungen({z:p.z.split(' ').slice(0,30).join(' ')}),R=buchWeg(H,meineSysteme(p.f)),A=buchWeg(H,alleSysteme()),mein=R.j>0&&R.j>=A.j,b=mein?R:A,ops=[...new Set(b.T.map(x=>x[0].o))];
 const zuege=H.slice(1,Math.min(b.j,3)+1).map((h,i)=>nr(H[i].fen,h.san,!i)).join(' '),nx=H[b.j+1],x={mein,j:b.j,sys:b.T.map(x=>x[0]),ab:null};
 if(!b.j){x.k='-';x.n='Nicht im Trainer'}else if(ops.length===1){x.k=ops[0].id;x.n=ops[0].n;x.eine=true}else{x.k=zuege;x.n=zuege}
 // Wer hat das Buch verlassen? Endet das Buch von selbst, niemand.
 if(b.j&&nx&&b.zuege.length)x.ab={ich:amZugIn(H[b.j])===p.f,zug:nr(H[b.j].fen,nx.san),soll:buchSan(H,b)};
 BUCH.m.set(p.t,x);return x}
async function bilanzDaten(l,melde){const P=gezaehlt(),G=new Map();for(let i=0;i<P.length;i++){if(i%5===0){melde(i,P.length);await pause(l,0)}const p=P[i],x=buchStand(p),k=p.f+x.k;
  if(!G.has(k))G.set(k,{f:p.f,n:x.n,eine:!!x.eine,buch:x.k!=='-',P:[],e:0});const g=G.get(k);g.P.push(x);g.e+=p.e}
 return[...G.values()].map(g=>{const zaehl=a=>[...a.reduce((m,x)=>m.set(x,(m.get(x)||0)+1),new Map())].sort((a,b)=>b[1]-a[1])[0],ich=g.P.filter(x=>x.ab?.ich),meins=g.P.filter(x=>x.mein),
  s=g.eine&&zaehl((meins.length?meins:g.P).flatMap(x=>x.sys))?.[0];
  return{...g,z:g.P.length,q:g.e/g.P.length,mein:!!meins.length,s,ich:ich.length,er:g.P.filter(x=>x.ab&&!x.ab.ich).length,meist:zaehl(ich.map(x=>`<b>${x.ab.zug}</b>, im Buch steht ${x.ab.soll}`)),zug:Math.round(g.P.reduce((a,x)=>a+x.j/2,0)/g.P.length)}}).sort((a,b)=>b.z-a.z||a.q-b.q)}
async function bilanzSeite(){const l=neu();spielfeld(true);nav('partie');scrollTo(0,0);B.seite('w');B.zeig(new Chess().fen());$('#zug').innerHTML='';
 const melde=(i,n)=>tafel(`<h2>Bilanz pro Eröffnung</h2><p>Partien werden ausgewertet: ${i} von ${n}</p><div class="r"><button class="k" data-w="aus">Zurück</button></div>`);
 T.onclick=e=>{if(e.target.closest('[data-w=aus]'))zeigPartie()};
 const G=await gilt(l,bilanzDaten(l,melde)),P=gezaehlt(),je=f=>{const Q=P.filter(p=>p.f===f);return Q.length?`<b>${FA[f]}:</b> ${punkte(Q.reduce((a,p)=>a+p.e,0))} aus ${Q.length}`:''};
 const schwach=G.filter(g=>g.s&&g.z>=2&&g.q<.5).sort((a,b)=>b.mein-a.mein||a.q-b.q||b.z-a.z)[0],knopfText=g=>g.mein?gelernt(g.s,g.f)?'Üben':'Lernen':'Ansehen';
 const zeile=(g,i)=>`<div class="zl"><span><b>${g.n}</b> <span class="m s">mit ${FA[g.f]}${g.mein||!g.buch?'':' · nicht in deinem Repertoire'}</span></span><span style="text-align:right"><b>${punkte(g.e)}</b> aus ${g.z}</span><div class="bal" role="img" aria-label="${Math.round(g.q*100)} % der Punkte"><i style="width:${g.q*100}%"></i></div>
  <div class="breit s">${!g.buch?'<p class="m">Diese Partien passen zu keiner Eröffnung im Trainer.</p>':`<p class="m">Im Buch im Schnitt bis Zug ${Math.max(1,g.zug)}.${g.ich||g.er?` Zuerst abgewichen: ${g.ich}-mal du, ${g.er}-mal Maia.`:''}</p>${g.meist?`<p>${g.meist[1]>1?`Deine häufigste Abweichung (${g.meist[1]}-mal)`:'Deine Abweichung'}: ${g.meist[0]}.</p>`:''}`}</div>${g.s?`<button class="k breit" data-g="${i}">„${g.s.n}“ ${knopfText(g).toLowerCase()}</button>`:''}</div>`;
 tafel(`<div><p class="m s">${zahl(P.length,'beendete Partie','beendete Partien')} gegen Maia, höchstens die letzten 50</p><h2>Bilanz pro Eröffnung</h2></div><p>${[je('w'),je('b')].filter(Boolean).join(' · ')}</p>${schwach?sag(`<b>Übe als Nächstes: ${schwach.n} mit ${FA[schwach.f]}.</b> Dort hast du nur ${punkte(schwach.e)} aus ${schwach.z} geholt.<div class="r" style="margin-top:10px"><button class="k an" data-g="${G.indexOf(schwach)}">„${schwach.s.n}“ ${knopfText(schwach).toLowerCase()}</button></div>`):sag(G.some(g=>g.z>=2)?'Keine Eröffnung liegt unter der Hälfte der Punkte. Weiter so.':'Für einen Vorschlag brauchst du mindestens zwei Partien mit derselben Eröffnung.')}<div>${G.map(zeile).join('')}</div><div class="r"><button class="k an" data-w="luecken" ${aktiv().length?'':'disabled'}>Lücken finden</button><button class="k" data-w="aus">Zurück</button></div>`);
 T.onclick=e=>{if(l!==lauf)return;const g=G[e.target.closest('[data-g]')?.dataset.g],w=e.target.closest('[data-w]')?.dataset.w;if(g)return buchLos(g.s.id,g.f,g.mein);if(w==='luecken')return lueckenSeite();if(w==='aus')zeigPartie()}}

// ---------- Lücken im Repertoire ----------
// Geht das Repertoire Zug für Zug durch. An jeder Stelle, an der der Gegner am Zug ist, sagt Maia, wie oft Menschen deiner Stärke welchen Zug spielen.
// Anteil = wie oft die Stellung in deinen Partien mit dieser Farbe vorkommt, wenn du dein Repertoire spielst. Eigene Buchzüge zählen gleich oft.
const LUECKE={k:'',erg:null},MINDEST=.01;
async function lueckenSuche(l,f,elo,melde){const N=new Map();
 for(const s of meineSysteme(f))s.m.forEach((m,i)=>{const p=s.pos[i];if(!N.has(p.k))N.set(p.k,{fen:p.fen,w:s.m.slice(0,i).map(x=>x[0]),z:new Map()});N.get(p.k).z.set(m[0],s.pos[i+1].k)});
 const L=[];let ebene=new Map([[schluessel(new Chess()),1]]),n=0;
 while(ebene.size&&n<120){const naechste=new Map(),dazu=(k,a)=>{if(N.has(k))naechste.set(k,(naechste.get(k)||0)+a)};
  for(const[k,a]of[...ebene].sort((x,y)=>y[1]-x[1])){const x=N.get(k);if(!x||a<MINDEST)continue;
   if(x.fen.split(' ')[1]===f){for(const k2 of x.z.values())dazu(k2,a/x.z.size);continue}
   const r=await gilt(l,MAIA.rechne(x.fen,{selbst:[elo],gegner:[elo]}));if(!r)return null;melde(++n);
   r.z.forEach((u,i)=>{const b=a*r.r[0][i]/100;if(x.z.has(u))return dazu(x.z.get(u),b);if(b<MINDEST)return;
    // Zugumstellung: Die Stellung danach kann trotzdem im Repertoire stehen
    const c=new Chess(x.fen),m=zieh(c,u),k2=schluessel(c);if(N.has(k2))return dazu(k2,b);L.push({f,u,san:m.san,vor:x.fen,fen:c.fen(),w:[...x.w,u],a:b,k:k,k2})})}
  ebene=naechste}
 return L.sort((x,y)=>y.a-x.a).slice(0,8)}
const prozent=a=>`${a<.095?(a*100).toFixed(1).replace('.',','):Math.round(a*100)}\u00a0%`;
async function lueckenSeite(){const l=neu();spielfeld(true);nav('partie');scrollTo(0,0);B.seite('w');B.zeig(new Chess().fen());$('#zug').innerHTML='';
 const elo=meineElo(),k=JSON.stringify([ST.p.a,elo]),farben=['w','b'].filter(f=>meineSysteme(f).length),zurueck='<div class="r"><button class="k" data-w="aus">Zurück</button></div>';T.onclick=e=>{const w=e.target.closest('[data-w]')?.dataset.w;if(w==='aus')zeigPartie();if(w==='neu'){MAIA.nochmal();lueckenSeite()}};
 if(LUECKE.k!==k){let n=0;const steht=()=>{const t=$('#lst');if(t&&l===lauf)t.textContent=MAIA.bereit?`Geprüfte Stellungen: ${n}`:`Maia wird geladen: ${MAIA.p}\u00a0%`};
  tafel(`<h2>Lücken im Repertoire</h2><p>Maia geht dein Repertoire durch und schätzt, welche Antworten Spieler mit Elo ${elo} wählen.</p><p id="lst" class="m"></p>${zurueck}`);MAIA.horch=steht;steht();const erg={};
  for(const f of farben){const vor=n;erg[f]=await gilt(l,lueckenSuche(l,f,elo,i=>{n=vor+i;steht()}));if(!erg[f]){tafel(`<h2>Lücken im Repertoire</h2>${sag(`Maia ist gerade ausgefallen: ${esc(MAIA.grund)}`,'nein')}<div class="r"><button class="k an" data-w="neu">Nochmal versuchen</button><button class="k" data-w="aus">Zurück</button></div>`);return}}
  LUECKE.k=k;LUECKE.erg=erg}
 const E=LUECKE.erg,zeile=(x,i)=>`<div class="zl"><span><b>${nr(x.vor,x.san)}</b> · ${prozent(x.a)}<br><span class="m s">${x.w.length>1?`nach ${folge(new Chess().fen(),x.w.slice(0,-1))}`:'im ersten Zug'}</span></span><button class="k" data-l="${x.f}${i}">Antwort</button></div>`;
 tafel(`<div><p class="m s">Gegnerzüge bei Elo ${elo}, geschätzt von Maia</p><h2>Lücken im Repertoire</h2></div><p>Auf diese Züge hat dein Repertoire noch keine Antwort. Die Zahl sagt, in wie vielen deiner Partien mit dieser Farbe du ihnen etwa begegnest.</p>${farben.map(f=>`<div><h3>Mit ${FA[f]}</h3>${E[f].map(zeile).join('')||'<p class="m">Keine Lücke, die in mindestens 1 % deiner Partien vorkommt.</p>'}</div>`).join('')}${farben.length<2?`<p class="m">Mit ${FA[farben[0]==='w'?'b':'w']} hast du noch kein Repertoire. Unter „Systeme“ kannst du eins wählen.</p>`:''}${zurueck}`);
 T.onclick=e=>{if(l!==lauf)return;const d=e.target.closest('[data-l]')?.dataset.l;if(d)return lueckeZeigen(E[d[0]][d.slice(1)]);if(e.target.closest('[data-w=aus]'))zeigPartie()}}
async function lueckeZeigen(x){const l=neu();spielfeld(true);nav('partie');scrollTo(0,0);SF.start();B.seite(x.f);B.zeig(x.fen,x.u);{const c=new Chess(),M=x.w.map(u=>[u,deSan(zieh(c,u).san)]);notation(M,M.length)}
 // Passt der Zug zu einem System im Trainer, das noch nicht im Repertoire ist?
 const s=reihe(alleSysteme().map(s=>[s,x.f])).map(a=>a[0]).find(s=>s.pos.some((p,i)=>p.k===x.k2&&i<s.m.length)),d=ZUG[x.k]?.[1]?.[x.u],over=new Chess(x.fen).game_over();
 const seite=t=>tafel(`<div><p class="m s">Lücke im Repertoire · du spielst ${FA[x.f]} · in etwa ${prozent(x.a)} deiner Partien</p><h2>Was tun gegen ${nr(x.vor,x.san)}?</h2></div>${sag(t)}${s?`<p>Im Trainer führt das zu „${s.n}“ (${s.o.n}).</p>`:'<p class="m">Dafür gibt es im Trainer kein System. Die Stellung kannst du gegen Maia üben.</p>'}<div class="r">${over?'':'<button class="k an" data-w="spiel">Ab hier gegen Maia</button>'}${s?'<button class="k" data-w="lern">Ins Repertoire und lernen</button>':''}<button class="k" data-w="aus">Zurück zur Liste</button></div>`);
 T.onclick=e=>{if(l!==lauf)return;const w=e.target.closest('[data-w]')?.dataset.w;if(w==='spiel')abHier(x.w,x.f,{zurueck:()=>lueckeZeigen(x),zurueckText:'Zurück zur Lücke'});if(w==='lern')starteLernen(s,x.f);if(w==='aus')lueckenSeite()};
 seite('Stockfish sucht die beste Antwort …');let pv=d?.[1]?.split(' '),v=null;if(!pv?.length){const r=await gilt(l,SF.frag(x.fen,{tiefe:14,zeit:4000}));if(r){pv=r.pv.slice(0,3);v=r.v}}
 if(!pv?.length)return seite('Stockfish konnte hier keine Antwort finden.');
 seite(`Gut ist <b>${folge(x.fen,pv)}</b>.${d&&d[0]>=60?` ${nr(x.vor,x.san)} ist ein Fehler und kostet ${bauern(d[0])}.`:v!=null&&v>=100?` Du stehst dann besser (${wertText(v)}).`:''}`);B.pfeil([[pv[0],'g']])}
