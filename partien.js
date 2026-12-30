// Aus eigenen Partien lernen: Prüfung, Fehler als Aufgaben, Abgleich mit dem Buch, Muster über mehrere Partien, PGN.
// ST.m: Partien, Zeitpunkt -> {t, elo, f, e, d, z, a}. a = eigene Fehler, sobald geprüft (leer = keine):
//   s: Übung ab einer Stellung, so viele Halbzüge waren vorgegeben. w: [Halbzug, Bewertung], als du zuerst klar besser und am Zug warst.
//   q: [Genauigkeit in %, geschätzte Elo; 0 = zu wenige Züge, null = noch nicht geschätzt], siehe auswertung.js
//   Einträge in a: [Halbzug, Stufe in GUETE, Bewertung davor, danach (Sicht von Weiß), beste Folge, stärkste Antwort]
// ST.f: Aufgaben daraus, id -> {t, p Partie, e Elo von Maia, z Züge bis zur Stellung, u gespielter Zug, s Stufe, v [davor, danach], b beste Folge, r Antwort, x 1 = ausgeblendet}
const partien=()=>Object.values(ST.m).sort((a,b)=>b.t-a.t);
const datum=t=>new Date(t).toLocaleDateString('de',{day:'numeric',month:'numeric'});
function stellungen(p){const c=new Chess(),H=[{fen:c.fen(),last:null}];for(const u of p.z.split(' ')){const m=zieh(c,u);if(!m)break;H.push({fen:c.fen(),last:u,san:m.san})}return H}
const amZugIn=h=>h.fen.split(' ')[1];
// Trägt das Stockfish-Ergebnis für Stellung j ein: W Wert aus Sicht von Weiß, G Güte des Zugs dorthin
function werte({H,W,E,G},j,r){const s=amZugIn(H[j])==='w'?1:-1;let v;if(r)v=s*r.v;else{const x=new Chess(H[j].fen);v=x.in_checkmate()?-s*3000:0}
 W[j]=v;E[j]=r;if(j&&E[j-1]&&E[j-1].z!==H[j].last){const t=amZugIn(H[j-1])==='w'?1:-1,d=t*(chance(W[j-1])-chance(W[j]));G[j]=GUETE.find(q=>d>=q[0])||null}}
// Ergebnis der Prüfung merken und die gröbsten Patzer (höchstens 4 je Partie) zu Aufgaben machen
function ablegen(p,{H,W,E,G}){const q=ST.m[p.t];if(!q||q.a)return;const t=p.f==='w'?1:-1,a=[];
 for(let j=(p.s||0)+1;j<H.length;j++)if(G[j]&&amZugIn(H[j-1])===p.f)a.push([j,GUETE.indexOf(G[j]),W[j-1],W[j],E[j-1].pv.slice(0,4).join(' '),E[j]?.pv[0]||'']);
 const verlust=x=>t*(chance(x[2])-chance(x[3]));q.a=p.a=[...a].sort((x,y)=>verlust(y)-verlust(x)).slice(0,10).sort((x,y)=>x[0]-y[0]);
 if(!p.s){const j=H.findIndex((h,j)=>j&&E[j]&&amZugIn(h)===p.f&&klar(t*W[j]));if(j>0)q.w=p.w=[j,W[j]]}
 const Z=p.z.split(' '),h=tag(),jz=jetzt();let neu=false;
 [...a].filter(x=>x[1]===0&&x[0]>1).sort((x,y)=>verlust(y)-verlust(x)).slice(0,4).forEach(([j,s,v0,v1,b,r])=>{const id='f'+hash(key(H[j-1].fen));if(ST.f[id])return;
  ST.f[id]={t:jz,p:p.t,e:p.elo,z:Z.slice(0,j-1).join(' '),u:Z[j-1],s,v:[v0,v1],b,r};if(!ST.k[id]){ST.k[id]=[h+1,0,2.2,0,0,jz];SP.dirty.add(SP.eimer(id))}neu=true});
 if(neu){SP.stutz();SP.dirty.add('fehler')}SP.sichern('partien');fehlerStand()}

// Prüft gespielte Partien still im Hintergrund, eine nach der anderen. Während einer Partie oder Analyse (ernst) wartet es.
let ernst=0;const LEISE={an:false,nein:new Set()};
const ungeprueft=()=>partien().slice(0,20).find(p=>!p.a&&!LEISE.nein.has(p.t)&&p.z.split(' ').length>=6);
async function leise(){if(LEISE.an)return;LEISE.an=true;try{for(let p;p=ungeprueft();){while(ernst===lauf)await warte(2000);if(SF.tot)return;const l0=()=>ernst!==lauf,H=stellungen(p),d={H,W:[],E:[],G:[]};
  const ok=await SF.pruefe(H.map(h=>h.fen),(j,r)=>{if(l0())werte(d,j,r)},l0);if(!ok){LEISE.nein.add(p.t);continue}if(d.W.length===H.length&&!d.W.includes(undefined))ablegen(p,d)}}finally{LEISE.an=false;fehlerStand()}}

// ---------- Eigene Fehler als Aufgaben ----------
// Nur Patzer (Stufe 0). Früher gemerkte Fehler der Stufe 1 bleiben gespeichert, werden aber nicht abgefragt.
const fehlerAlle=()=>Object.keys(ST.f).filter(i=>!ST.f[i].x&&ST.f[i].s===0),fehlerFaellig=()=>fehlerAlle().filter(faellig);
function fehlerListe(n){const due=mische(fehlerFaellig()),rest=mische(fehlerAlle().filter(i=>!faellig(i))).sort((a,b)=>(ST.k[a]?.[3]||0)-(ST.k[b]?.[3]||0));return[...due,...rest].slice(0,n)}
async function fehlerAufgabe(l,id,zaehler){scrollTo(0,0);const x=ST.f[id],S=stellungen({z:x.z}),{fen,last}=S.at(-1),f=new Chess(fen).turn(),t=f==='w'?1:-1,beste=x.b.split(' '),film_={w:x.z};
 const kopf=`<p class="m s">${zaehler} · Partie vom ${datum(x.p)} gegen Maia ${x.e}</p><h2>Was ist hier besser?</h2>`,zug=()=>{const a=Math.max(1,S.length-4);$('#zug').innerHTML=S.slice(a).map((h,i)=>`<span>${nr(S[a+i-1].fen,h.san,!i)}</span>`).join('')+`<span>· ${FA[f]} am Zug</span>`};
 const san=nr(fen,zieh(new Chess(fen),x.u).san),bs=nr(fen,zieh(new Chess(fen),beste[0]).san);let u;B.seite(f);SF.vor([fen]);
 for(;;){B.zeig(fen,last);zug();tafel(`${kopf}<p>Hier hast du in deiner Partie ${x.s?'einen Fehler gemacht':'gepatzt'}. Finde einen besseren Zug.</p><div class="r"><button class="k" data-w="auf">Auflösen</button><button class="k" data-w="weg">Partie bis hier zeigen</button></div>`);
  u=await gilt(l,Promise.race([B.zug(),knopf(l)]));B.frei=null;if(u!=='weg')break;await vorspielen(l,film_,ani()||400,kopf)}
 let n=0,urteil_='';const c=new Chess(fen),weg=[{fen,last}];
 if(u!=='auf'){const m=zieh(c,u),name=nr(fen,m.san);B.zeig(c.fen(),u);
  if(u.slice(0,4)===beste[0].slice(0,4)||c.in_checkmate())n=2;
  else if(u.slice(0,4)===x.u.slice(0,4))urteil_=`<b>${name}</b> war genau der Fehler aus der Partie. `;
  else{tafel(`${kopf}<p>${name} wird geprüft …</p>`);const r=c.game_over()?{v:0,d:99}:await gilt(l,SF.frag(c.fen(),{tiefe:14,zeit:3500}));
   if(r&&r.d>=7&&chance(t*x.v[0])-chance(-r.v)<5){n=2;urteil_=`<b>${name}</b> ist auch gut. Stockfish bevorzugt ${bs}. `}else urteil_=r&&r.d>=7?`<b>${name}</b> ist nicht gut genug${r.pv?.length?`, darauf folgt ${folge(c.fen(),r.pv.slice(0,2))}`:''}. `:`<b>${name}</b> konnte nicht geprüft werden. `}
  B.blitz(n>0);if(n)weg.push({fen:c.fen(),last:u,san:m.san});await pause(l,n?500:900)}
 if(!n){B.zeig(fen,last);B.pfeil([[beste[0],'g'],...(u!=='auf'?[[u,'r']]:[])])}
 note(id,n);const aus=probiere(l,weg,film_),erg=new Chess(fen);zieh(erg,x.u);
 tafel(`<h2 style="color:var(${n?'--gut':'--weh'})">${n?'Richtig':'Besser wäre '+bs}</h2>${ANA}${sag(`${urteil_}Stark ist <b>${folge(fen,beste)}</b>.`,n?'ja':'nein')}<p>In der Partie kam <b>${san}</b>. Die Bewertung ging von ${wertText(x.v[0])} auf ${Math.abs(x.v[1])===3000?'Matt':wertText(x.v[1])}${x.r?`, denn darauf ist ${nr(erg.fen(),zieh(new Chess(erg.fen()),x.r).san)} stark`:''}.</p><div class="r"><button class="k an" data-w="ok">Weiter</button><button class="k" data-w="spiel">Ab hier gegen Maia</button><button class="k" data-w="nie">Nicht mehr zeigen</button></div>`);
 aus.los();const w=await knopf(l);aus.ende();if(w==='nie'){ST.f[id].x=1;SP.sichern('fehler')}if(w==='spiel')await abHier(x.z.split(' '),f,{innen:l});return n}
async function fehlerUeben(l,ids){for(let i=0;i<ids.length;i++)if(ST.f[ids[i]])await fehlerAufgabe(l,ids[i],`Eigener Fehler ${i+1} von ${ids.length}`)}
// Kasten auf der Seite „Partie“
function lernKasten(){const a=fehlerAlle().length,d=fehlerFaellig().length,g=partien().filter(p=>p.a&&!p.s).slice(0,20).length,o=ungeprueft(),v=vorteile(),vs=v.filter(x=>x.g[1]).length;if(!partien().length)return'';
 return`<h3>Aus deinen Partien lernen</h3><p>${a?`${zahl(a,'Stellung','Stellungen')}, in denen du gepatzt hast${d?`, ${d} davon heute fällig`:''}.`:o?'Deine Partien werden geprüft. Danach stehen deine Fehler hier als Aufgaben.':'Noch keine Patzer gefunden.'}${a&&o?' <span class="m s">Weitere Partien werden gerade geprüft.</span>':''}</p><div class="r"><button class="k an" data-w="eigene" ${a?'':'disabled'}>Eigene Fehler üben</button><button class="k" data-w="muster" ${g>=3?'':'disabled'}>Muster erkennen</button><button class="k" data-w="vorteil" ${v.length?'':'disabled'}>Vorteil verwerten</button></div>${v.length?`<p class="m s">Vorteil verwerten: ${zahl(v.length,'Stellung','Stellungen')} aus deinen Partien, in denen du klar besser standest. ${vs} davon schon gewonnen.</p>`:''}${g<3?'<p class="m s">„Muster erkennen“ braucht mindestens drei geprüfte Partien.</p>':''}`}
function fehlerStand(){const k=$('#lern');if(k)k.innerHTML=lernKasten()}

// ---------- Abgleich mit dem Buch ----------
// Wie weit folgt die Partie einem der Systeme? T: [System, Stelle] mit der längsten Übereinstimmung. Zugumstellungen zählen mit.
function buchWeg(H,systeme){const K=H.map(h=>schluessel(new Chess(h.fen)));let j=0,T=[];
 for(const s of systeme)for(let i=K.length-1;i>=Math.max(j,1);i--){const q=s.pos.findIndex(p=>p.k===K[i]);if(q<0)continue;if(i>j){j=i;T=[]}T.push([s,q]);break}
 return{j,T,zuege:[...new Set(T.map(([s,q])=>s.m[q]?.[0]).filter(Boolean))]}}
const alleSysteme=()=>OPS.flatMap(o=>o.sys),meineSysteme=f=>[...new Set(reihe(aktiv().filter(a=>a[1]===f)).map(a=>a[0]))];
const buchSan=(H,b)=>b.zuege.slice(0,4).map(u=>nr(H[b.j].fen,zieh(new Chess(H[b.j].fen),u).san)).join(' oder ');
function buchKasten(H,p){const wer=j=>amZugIn(H[j-1])===p.f?'du':'Maia',R=buchWeg(H,meineSysteme(p.f)),A=buchWeg(H,alleSysteme()),mein=R.j>0&&R.j>=A.j,b=mein?R:A;let h='<h3>Eröffnung</h3>';
 const satz=(b,wo)=>{const nx=H[b.j+1],[s,q]=b.T.find(([s,q])=>s.m[q])||b.T[0];if(!nx||!b.zuege.length)return`Du bist „${s.n}“ (${s.o.n}) bis zum Ende gefolgt, bis ${nr(H[b.j-1].fen,H[b.j].san)}.`;
  return`Bis <button data-j="${b.j}">${nr(H[b.j-1].fen,H[b.j].san)}</button> ${wo}. Dann ${wer(b.j+1)==='du'?'hast du':'hat Maia'} <button data-j="${b.j+1}">${nr(H[b.j].fen,nx.san)}</button> gespielt, im Buch steht <b>${buchSan(H,b)}</b>.`};
 if(!A.j)return h+'<p>Diese Eröffnung kommt im Trainer nicht vor.</p>';
 const namen=b.T.map(a=>a[0]),ops=[...new Set(namen.map(s=>s.o.n))],s=(b.T.find(([s,q])=>s.m[q])||b.T[0])[0];
 h+=`<p>${satz(b,mein?'warst du in deinem Repertoire':'steht die Partie im Buch')}</p>`;
 if(!mein)h+=`<p class="m s">${R.j?`Dein Repertoire endete schon nach ${nr(H[R.j-1].fen,H[R.j].san)}.`:`Diese Eröffnung ist mit ${FA[p.f]} nicht in deinem Repertoire.`}</p>`;
 h+=`<p class="m s">${namen.length<=2?namen.map(s=>`${s.o.n}: ${s.n}`).join(' · '):ops.slice(0,4).join(', ')+(ops.length>4?' und andere':'')}</p>`;
 if(!mein&&ops.length>1)return h; // noch zu viele Eröffnungen möglich, um eine vorzuschlagen
 return h+`<div class="r"><button class="k" data-buch="${s.id}">„${s.n}“ ${mein?gelernt(s,p.f)?'üben':'lernen':'ansehen'}</button></div>`}
function buchLos(id,f,mein){const s=SYS[id];scrollTo(0,0);if(!mein)return ansehen(s,f);if(!gelernt(s,f))return starteLernen(s,f);const l=neu();spielfeld(true);nav('systeme');mitEnde(l,linie(l,s,f,{art:'frag',kopf:titel(s,f),werten:true}),s.n)}

// ---------- PGN ----------
function pgn(p,{H,W,G}={H:stellungen(p),W:[],G:[]}){const e=p.e==null?'*':p.e===.5?'1/2-1/2':(p.e===1)===(p.f==='w')?'1-0':'0-1',d=new Date(p.t),z=n=>String(n).padStart(2,'0'),x=(n,v)=>`[${n} "${v}"]`,ew=j=>{const v=W[j];return v==null||Math.abs(v)===3000?'':Math.abs(v)>=2900?` { [%eval #${v<0?'-':''}${3000-Math.abs(v)}] }`:` { [%eval ${(v/100).toFixed(2)}] }`};
 const kopf=[x('Event','Eröffnungstrainer'),x('Site','?'),x('Date',`${d.getFullYear()}.${z(d.getMonth()+1)}.${z(d.getDate())}`),x('Round','-'),x('White',p.f==='w'?'Ich':`Maia ${p.elo}`),x('Black',p.f==='b'?'Ich':`Maia ${p.elo}`),x('Result',e),x(p.f==='w'?'BlackElo':'WhiteElo',p.elo)];
 return`${kopf.join('\n')}\n\n${H.slice(1).map((h,i)=>`${i%2?`${ew(i)?`${(i>>1)+1}... `:''}`:`${i/2+1}. `}${h.san}${G[i+1]?G[i+1][1]:''}${ew(i+1)}`).join(' ')} ${e}\n`}
async function kopiere(t,status,feld){try{await navigator.clipboard.writeText(t);status.textContent='Kopiert.';return true}catch(e){feld.hidden=false;feld.value=t;feld.select();status.textContent='Kopieren ist hier gesperrt. Der Text steht im Feld, bitte von Hand kopieren.';return false}}

// ---------- Muster über mehrere Partien ----------
function musterDaten(){const L=partien().filter(p=>p.a&&!p.s).slice(0,20).map((p,i)=>({p,n:i+1,H:stellungen(p)})),F=[];
 for(const g of L)for(const a of g.p.a){const[j,s,v0,v1,b,r]=a,H=g.H,vor=new Chess(H[j-1].fen),nach=new Chess(H[j].fen),offiz=H[j-1].fen.split(' ')[0].replace(/[^nbrq]/gi,'').length,bz=vor.moves({verbose:true}).find(m=>uci(m)===b.split(' ')[0]),rz=nach.moves({verbose:true}).find(m=>uci(m)===r),t=g.p.f==='w'?1:-1;
  F.push({g,j,s,v0,v1,b,r,ph:offiz<=6?2:j<=20?0:1,schlaegt:!!rz?.captured,haette:!!bz?.captured,matt:t*v1<=-2900,mattWeg:t*v0>=2900&&t*v1<2900})}
 return{L,F}}
const PHASE=['Eröffnung (bis Zug 10)','Mittelspiel','Endspiel'];
function musterFrage({L,F},marken){const z=f=>F.filter(f).length,grob=F.filter(x=>x.s<2);
 return`Du bist mein Schachcoach. Finde Muster in meinen letzten ${L.length} Partien gegen Maia, eine KI, die wie ein Mensch der angegebenen Stärke spielt. Schreib auf Deutsch, sprich mich mit „du“ an, freundlich, ehrlich und konkret. Ich habe etwa Elo ${meineElo()}: Passe Sprache und Tiefe daran an.

GEZÄHLT (nur meine Fehler, je Partie die höchstens 10 größten)
Patzer ${z(x=>x.s===0)}, Fehler ${z(x=>x.s===1)}, Ungenauigkeiten ${z(x=>x.s===2)}.
Patzer und Fehler nach Phase: ${PHASE.map((n,i)=>`${n} ${grob.filter(x=>x.ph===i).length}`).join(', ')}.
Von ${grob.length} Patzern und Fehlern: Bei ${grob.filter(x=>x.schlaegt).length} war Maias stärkste Antwort ein Schlagzug. Bei ${grob.filter(x=>x.haette).length} wäre für mich selbst ein Schlagzug am besten gewesen. ${grob.filter(x=>x.matt).length}-mal ließ ich ein erzwungenes Matt zu, ${grob.filter(x=>x.mattWeg).length}-mal verpasste ich eins.

PARTIEN, 1 ist die neueste (Bewertungen von Stockfish in Bauern, Plus ist gut für Weiß)
${L.map(({p,n,H})=>{const b=buchWeg(H,alleSysteme()),sch=F.filter(x=>x.g.p===p&&x.s<2).sort((a,b)=>Math.abs(chance(b.v0)-chance(b.v1))-Math.abs(chance(a.v0)-chance(a.v1))).slice(0,4).sort((a,b)=>a.j-b.j);
 return`Partie ${n}: ${datum(p.t)}, ich ${FA[p.f]}, Maia ${p.elo}, ${ausgang(p)}, ${Math.ceil((H.length-1)/2)} Züge${b.j?`, Eröffnung ${b.T[0][0].o.n}, im Buch bis ${nr(H[b.j-1].fen,H[b.j].san)}`:''}\n${sch.map(x=>`- Halbzug ${x.j}: ${nr(H[x.j-1].fen,H[x.j].san)} | ${GUETE[x.s][2]} | von ${wertText(x.v0)} auf ${Math.abs(x.v1)===3000?'Matt':wertText(x.v1)} | besser ${folge(H[x.j-1].fen,x.b.split(' ').slice(0,3))}${x.r?` | starke Antwort ${folge(H[x.j].fen,[x.r])}`:''} | Stellung davor ${H[x.j-1].fen}`).join('\n')||'- keine groben Fehler'}`}).join('\n')}
Figuren: S Springer, L Läufer, T Turm, D Dame, K König.

REGELN
- Nenne nur Muster, die sich in mindestens zwei Partien zeigen, und belege jedes mit Beispielen. Sind die Daten dünn, sag das offen.
- Bewertungen und Varianten nur aus den Daten oben, nichts erfinden.
${marken?'- Für ein Beispiel schreibst du Partie und Halbzug in doppelten eckigen Klammern, zum Beispiel [[3.24]] für Partie 3, Halbzug 24. Die Seite macht daraus einen Knopf mit dem Zug.\n':'- Nenne bei Beispielen Partie und Zug, zum Beispiel Partie 3, 12… Sf6.\n'}- Höchstens 350 Wörter. Kein Vorspann, keine Tabellen.

AUFBAU, mit genau diesen Überschriften
## Dein häufigstes Muster
## Was noch auffällt
## Das machst du gut
## Dein Trainingsplan
Drei kurze, konkrete Punkte für die nächste Woche.`}
function muster(){const l=neu(),d=musterDaten(),{L,F}=d,grob=F.filter(x=>x.s<2),mx=Math.max(1,...[0,1,2].map(i=>grob.filter(x=>x.ph===i).length));spielfeld(true);nav('partie');scrollTo(0,0);B.seite('w');B.zeig(new Chess().fen());$('#zug').innerHTML='';
 const D={id:'muster',stand:L[0]?.p.t,frage:m=>musterFrage(d,m),knopf:n=>{const[a,b]=n.split('.').map(Number),g=L[a-1];return g&&b>0&&g.H[b]?`<button data-p="${g.p.t}" data-pj="${b}">Partie ${a}: ${nr(g.H[b-1].fen,g.H[b].san)}</button>`:''},hinweis:'Tippe auf ein Beispiel, um die Partie dort zu öffnen.'},lebt=()=>l===lauf;
 tafel(`<div><p class="m s">Deine letzten ${L.length} geprüften Partien</p><h2>Muster in deinen Partien</h2></div><div><h3>Patzer und Fehler nach Phase</h3>${PHASE.map((n,i)=>{const k=grob.filter(x=>x.ph===i).length;return`<div class="zl"><span>${n}</span><span style="text-align:right">${k}</span><div class="bal"><i style="width:${k/mx*100}%"></i></div></div>`}).join('')}</div><ul><li>Bei <b>${grob.filter(x=>x.schlaegt).length} von ${grob.length}</b> konnte Maia danach am besten etwas schlagen.</li><li>Bei <b>${grob.filter(x=>x.haette).length} von ${grob.length}</b> wäre für dich selbst ein Schlagzug am besten gewesen.</li></ul><section id="coach" aria-live="off" hidden></section><div class="r"><button class="k an" data-w="coach">KI-Coach</button><button class="k" data-w="eigene" ${fehlerAlle().length?'':'disabled'}>Eigene Fehler üben</button><button class="k" data-w="aus">Zurück</button></div>`);
 const alt=COACH.lies('muster');if(alt)COACH.zeig(D,alt);
 T.onclick=e=>{if(!lebt())return;const b=e.target.closest('[data-p]'),w=e.target.closest('[data-w]')?.dataset.w;if(b&&ST.m[b.dataset.p])return analyse(ST.m[b.dataset.p],false,+b.dataset.pj);
  if(w==='coach'){if($('#coach').hidden)COACH.frag(D,lebt);$('#coach').scrollIntoView({block:'start',behavior:'smooth'})}else if(w==='eigene')eigeneUeben();else if(w==='aus')zeigPartie();else if(w)COACH.klick(w,D,lebt)}}
function eigeneUeben(){const l=neu();spielfeld(true);nav('partie');mitEnde(l,fehlerUeben(l,fehlerListe(10)),'Eigene Fehler geübt')}
