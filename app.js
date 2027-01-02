// Ablauf: Heute, Systeme, Aufgaben, Partie, Statistik, Einstellungen
let OPS=[],SYS={},ZUG={},AUF={},lauf=0;
const T=$('#tafel'),LI=$('#liste');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FA={w:'Weiß',b:'Schwarz'},anders=s=>s==='w'?'b':'w';
const lade=async f=>{const r=await fetch(f);if(!r.ok)throw Error(f);return r.json()};
const mische=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const zahl=(n,e,m)=>`${n} ${n===1?e:m}`;
// Ein neuer Ablauf beendet den alten: alte Versprechen werden nie mehr eingelöst
const neu=()=>{B.frei=null;return++lauf};
const gilt=async(l,p)=>{const r=await p;if(l!==lauf)await new Promise(()=>{});return r};
const pause=(l,ms)=>gilt(l,warte(ms));

// ---------- Daten ----------
function vorbereiten(){for(const o of OPS)for(const s of o.sys){s.o=o;SYS[s.id]=s;const c=new Chess();s.pos=[{fen:c.fen(),k:schluessel(c)}];s.m.forEach(m=>{zieh(c,m[0]);s.pos.push({fen:c.fen(),k:schluessel(c)})});s.kid=s.pos.map(p=>'p'+hash(p.k))}}
// aktive Systeme als [System, Farbe]
function aktiv(){const r=[];for(const a in ST.p.a){const[oid,f]=a.split(':'),o=OPS.find(o=>o.id===oid);if(!o)continue;const w=ST.p.a[a];o.sys.forEach(s=>{if(w===1||w.includes(s.id))r.push([s,f])})}return r}
const gelernt=(s,f)=>!!ST.g[s.id+':'+f];
const eigene=(s,f)=>s.m.map((_,i)=>i).filter(i=>(i%2===0?'w':'b')===f);
const reihe=a=>[...a].sort(([s],[t])=>t.h-s.h||(t.q?.[ST.p.elo]||0)-(s.q?.[ST.p.elo]||0));
// Anteil gefestigter Züge, 0..1
function sicher(s,f){const e=eigene(s,f);return e.reduce((a,i)=>{const c=ST.k[s.kid[i]];return a+(c?Math.min(1,(c[1]+1)/22):0)},0)/e.length}
function buchzuege(k,f){const r={};for(const[s,g]of aktiv())if(g===f){const i=s.pos.findIndex(p=>p.k===k);if(i>=0&&i<s.m.length)(r[s.m[i][0]]=r[s.m[i][0]]||[]).push(s)}return r}

// ---------- Anzeige ----------
function tafel(h){T.innerHTML=h}
const sag=(t,art='')=>`<div class="sag ${art}">${t}</div>`;
function knopf(l,namen){return gilt(l,new Promise(r=>{T.onclick=e=>{const b=e.target.closest('[data-w]');if(b&&(!namen||namen.includes(b.dataset.w))){T.onclick=null;r(b.dataset.w)}}}))}
function notation(ms,n,start=0){BL.aus();$('#zug').innerHTML=ms.slice(0,n).map((m,i)=>`<span>${i%2===0?`${i/2+1}. `:''}${i===n-1?`<b>${m[1]}</b>`:m[1]}</span>`).join('')}
const planPfeile=(s,wer)=>s.h?[...(wer!=='b'?s.W.a.map(a=>[a,'w']):[]),...(wer!=='w'?s.S.a.map(a=>[a,'b']):[])]:s.arr.map(a=>[a.slice(1),a[0]]);
const planFelder=(s,wer)=>s.h?[...new Set([...(wer!=='b'?s.W.f:[]),...(wer!=='w'?s.S.f:[])])]:s.f||[];
function plaene(s){if(!s.h)return`<div class="plan"><h3 style="--p:#ffd23f">So geht es weiter</h3><ul>${s.x.map(x=>`<li>${x}</li>`).join('')}</ul></div>`;return[['W','w','#ffd23f'],['S','b','#ff7a59']].map(([k,f,c])=>`<div class="plan"><h3 style="--p:${c}">${FA[f]}: ${s[k].t}</h3><ul>${s[k].x.map(x=>`<li>${x}</li>`).join('')}</ul></div>`).join('')}
const titel=(s,f)=>`<div><p class="m s">${s.o.n} · du spielst ${FA[f]}</p><h2>${s.n}</h2></div>`;

// ---------- Rückmeldung zu falschen Zügen ----------
const bauern=v=>v>=2500?'die Partie (Matt droht)':v>=900?'eine Dame oder mehr':`etwa ${(v/100).toFixed(1).replace('.',',')} Bauern`;
async function urteil(fen,u){const c=new Chess(fen),k=schluessel(c),d=ZUG[k]?.[1]?.[u];
 if(d)return{v:d[0],pv:d[1]?d[1].split(' '):[]};
 const m=zieh(c,u);if(!m||c.game_over())return null;
 let best=ZUG[k]?.[0];if(best==null){const r=await SF.frag(fen,{tiefe:11,zeit:2500});if(!r||r.d<7)return null;best=r.v}
 const r=await SF.frag(c.fen(),{tiefe:11,zeit:2500});return r&&r.d>=7?{v:Math.max(0,best+r.v),pv:r.pv.slice(0,3)}:null}

// ---------- Eine Stellung abfragen ----------
// o: fen, soll [uci], text (Frage), zug (Texte), kopf, auch {uci: Name}, still
async function frage(l,o){scrollTo(0,0);let hilfe=0,falsch=0,leicht=0;B.zeig(o.fen,o.last);if(o.pfeil)B.pfeil([[o.soll[0],'g']]);
 const seite=(m='')=>tafel(`${o.kopf||''}<p>${o.text}</p>${m}<div class="r">${o.pfeil?'':`<button class="k" data-t="1" ${hilfe?'disabled':''}>Tipp</button><button class="k" data-t="2">Zug zeigen</button>`}</div>`);
 T.onclick=e=>{const b=e.target.closest('[data-t]');if(!b||l!==lauf||!B.frei)return;if(b.dataset.t==='1'){hilfe=Math.max(hilfe,1);B.mark('tipp',[o.soll[0].slice(0,2)]);b.disabled=true}else{hilfe=2;B.pfeil([[o.soll[0],'g']]);b.disabled=true}};
 seite();
 for(;;){const u=await gilt(l,B.zug());
  if(o.soll.some(s=>s.slice(0,4)===u.slice(0,4))){T.onclick=null;const s=o.soll.find(s=>s.slice(0,4)===u.slice(0,4)),c=new Chess(o.fen);zieh(c,s);B.zeig(c.fen(),s);B.blitz(true);return{n:falsch||hilfe===2?0:hilfe||leicht?1:2,u:s,fen:c.fen()}}
  const c=new Chess(o.fen),m=zieh(c,u);B.zeig(c.fen(),u);
  if(o.auch?.[u]){seite(sag(`<b>${deSan(m.san)}</b> ist auch ein Buchzug und führt zu „${o.auch[u]}“. Gesucht ist hier der andere Weg.`));await pause(l,1100);B.zeig(o.fen,o.last);continue}
  B.blitz(false);seite(sag(`<b>${deSan(m.san)}</b> wird geprüft …`));
  const j=await gilt(l,Promise.race([urteil(o.fen,u),warte(9000)])),gutgenug=j&&j.v<35;
  if(gutgenug)leicht=1;else falsch++;
  let t;if(gutgenug)t=`<b>${deSan(m.san)}</b> ist spielbar und kaum schlechter, gehört aber nicht zu diesem System. Probier es noch einmal.`;
  else if(j){t=`<b>${deSan(m.san)}</b> kostet ${bauern(j.v)}.`;if(j.pv.length)t+=` Die Antwort wäre ${folge(c.fen(),j.pv)}.`;B.pfeil(j.pv[0]?[[j.pv[0],'r']]:[])}
  else t=`<b>${deSan(m.san)}</b> ist hier nicht der gesuchte Zug.`;
  seite(sag(t,gutgenug?'':'nein'));await pause(l,gutgenug?1200:1900);B.zeig(o.fen,o.last);
  if(falsch>=2||o.pfeil){B.pfeil([[o.soll[0],'g']])}}}

// ---------- Eine Linie spielen ----------
// art: 'zeig' (mit Pfeil und Erklärung) oder 'frag'; nur: Menge der Halbzüge, die gefragt werden; werten: Karten benoten
async function linie(l,s,f,o){const E=eigene(s,f),nur=o.nur||new Set(E),letzte=Math.max(...nur),erste=Math.min(...nur);let i=o.art==='zeig'?0:Math.max(0,erste-1),fehl=[];
 B.seite(f);B.zeig(s.pos[i].fen,i?s.m[i-1][0]:null);notation(s.m,i);if(i<erste)await pause(l,450);
 for(;i<=letzte&&i<s.m.length;i++){const m=s.m[i],p=s.pos[i],last=i?s.m[i-1][0]:null;
  if(!E.includes(i)||!nur.has(i)){B.zeig(s.pos[i+1].fen,m[0]);notation(s.m,i+1);if(o.art==='zeig'){tafel(`${o.kopf}${sag(`${FA[i%2?'b':'w']} spielt <b>${nr(p.fen,s.san[i])}</b>. ${m[2]?m[2]+'.':''}${m[3]?`<br>${m[3]}.`:''}`)}<div class="r"><button class="k an" data-w="ok">Weiter</button></div>`);await knopf(l)}else await pause(l,500);continue}
  const b=buchzuege(p.k,f),auch={};for(const u in b)if(u!==m[0])auch[u]=b[u][0].n;
  const mehr=Object.keys(auch).length,gegner=i?`${FA[anders(f)]} hat ${nr(s.pos[i-1].fen,s.san[i-1])} gespielt. `:'';
  const text=o.art==='zeig'?`Spiele <b>${nr(p.fen,s.san[i])}</b>.`:`${gegner}${mehr?`Welcher Zug führt zu „${s.n}“?`:'Was spielst du?'}`;
  const e=await frage(l,{fen:p.fen,last,soll:[m[0]],text,kopf:o.kopf+(o.art==='zeig'&&(m[2]||m[3])?sag(`${m[2]?`<b>${m[2]}.</b>`:''}${m[3]?`<br>${m[3]}.`:''}`):''),auch,pfeil:o.art==='zeig'});
  notation(s.m,i+1);if(o.werten)note(s.kid[i],e.n);if(!e.n)fehl.push(i);
  if(o.art!=='zeig'){tafel(o.kopf+sag(`<b>${nr(p.fen,s.san[i])}</b> ${m[2]?`${m[2]}.`:'ist richtig.'}${m[3]?`<br>${m[3]}.`:''}`,'ja')+(e.n?'':`<div class="r"><button class="k an" data-w="ok">Verstanden, weiter</button></div>`));if(e.n)await pause(l,m[2].length+(m[3]||'').length>60?1700:1000);else await knopf(l)}}
 return fehl}

// ---------- System lernen ----------
const schritt=(n)=>`<div class="bal" role="img" aria-label="Schritt ${n} von 4"><i style="width:${n*25}%"></i></div>`;
async function lerne(l,s,f){SF.start();
 const kopf=n=>schritt(n)+titel(s,f);
 B.seite(f);B.zeig(s.fen,s.m.at(-1)[0]);B.pfeil(planPfeile(s));B.mark('key',planFelder(s));notation(s.m,s.m.length);
 tafel(`${kopf(1)}<p>${s.k.replace(/([^.!?])$/,'$1.')}</p><p class="m">Das ist das Ziel. Schau dir an, wohin beide Seiten wollen, dann spielen wir den Weg dorthin.</p>${plaene(s)}<div class="r"><button class="k los" data-w="ok">Weg lernen</button><button class="k" data-w="kenn">Kenne ich, gleich abfragen</button></div>`);
 if(await knopf(l)==='ok')await linie(l,s,f,{art:'zeig',kopf:kopf(2)});
 let runde=0,fehl;do{runde++;B.pfeil();
  tafel(`${kopf(3)}<p>${runde===1?'Jetzt ohne Hilfe: Spiele die Züge aus dem Kopf.':`${zahl(fehl.length,'Zug saß','Züge saßen')} noch nicht. Noch einmal.`}</p><div class="r"><button class="k los" data-w="ok">Los</button></div>`);await knopf(l);
  fehl=await linie(l,s,f,{art:'frag',kopf:kopf(3),werten:true,nur:runde>1?new Set(eigene(s,f).filter(i=>i>=Math.min(...fehl)-2)):null})}while(fehl.length&&runde<4);
 const w=s.h?await planfrage(l,s,f,kopf(4)):'';
 ST.g[s.id+':'+f]=jetzt();SP.sichern('gelernt');if(w==='spiel')await abHier(s.m.map(m=>m[0]),f,{innen:l})}
async function planfrage(l,s,f,kopf){const K=f==='w'?'W':'S',P=s[K],andere=mische(s.o.sys.filter(t=>t.h&&t!==s&&t[K].t!==P.t).map(t=>t[K].t)).filter((t,i,a)=>a.indexOf(t)===i).slice(0,2),w=mische([P.t,...andere]);
 B.zeig(s.fen,s.m.at(-1)[0]);notation(s.m,s.m.length);
 tafel(`${kopf}<p>Die Züge sitzen. Welcher Plan passt für ${FA[f]} zu dieser Stellung?</p><div class="r">${w.map((t,i)=>`<button class="k" data-w="${i}">${t}</button>`).join('')}</div>`);
 const a=w[await knopf(l)];B.pfeil(planPfeile(s,f));B.mark('key',planFelder(s,f));
 tafel(`${kopf}${sag(a===P.t?`<b>Genau.</b> ${P.t}.`:`<b>Hier passt: ${P.t}.</b>`,a===P.t?'ja':'nein')}<ul>${P.x.map(x=>`<li>${x}</li>`).join('')}</ul>${s.str?`<p class="m s">${s.str.slice(0,2).join(' ')}</p>`:''}<div class="r"><button class="k an" data-w="ok">Weiter</button><button class="k" data-w="spiel">Gegen Maia weiterspielen</button></div>`);return knopf(l)}

// ---------- Wiederholen ----------
function faelligeListe(){const r=new Map();for(const[s,f]of aktiv())for(const i of eigene(s,f))if(faellig(s.kid[i]))r.set(s.kid[i],1);return r}
async function wiederhole(l,max=30){const offen=faelligeListe(),ges=Math.min(max,offen.size);let fertig=0;const patzer=[];
 while(offen.size&&fertig<max){let best=null,bn=0;for(const[s,f]of mische(aktiv())){const d=eigene(s,f).filter(i=>offen.has(s.kid[i]));if(d.length>bn){bn=d.length;best=[s,f,d]}}
  const[s,f,d]=best,kopf=`<div class="bal"><i style="width:${fertig/ges*100}%"></i></div><p class="m s">Wiederholung ${Math.min(fertig+1,ges)} von ${ges} · du spielst ${FA[f]}<br>${s.o.n} · <b>${s.n}</b></p>`;
  const fe=await linie(l,s,f,{art:'frag',kopf,werten:true,nur:new Set(d)});d.forEach(i=>offen.delete(s.kid[i]));fertig+=d.length;if(fe.length)patzer.push([s,f,fe])}
 for(const[s,f,fe]of patzer)await linie(l,s,f,{art:'frag',kopf:`<p class="m s">Noch einmal, was eben nicht saß<br>${s.o.n} · <b>${s.n}</b></p>`,werten:true,nur:new Set(fe)});
 return fertig}

// ---------- Weg zur Aufgabe ----------
// Spielt die Züge von der Grundstellung bis zur Aufgabe vor. ST.p.ani: Millisekunden pro Zug, 0 = aus
const TEMPO=[[0,'Aus'],[200,'0,2 s'],[400,'0,4 s'],[700,'0,7 s'],[1000,'1 s'],[1500,'1,5 s'],[2000,'2 s']],ani=()=>ST.p.ani??400;
const tempoWahl=()=>TEMPO.map(([v,t])=>`<option value="${v}" ${v===ani()?'selected':''}>${t}</option>`).join('');
function film(l,x,ms){let halt=false,los=null;const c=new Chess(),S=[[c.fen(),null]],Z=x.w.split(' ').map(u=>{const m=zieh(c,u);S.push([c.fen(),u]);return[u,deSan(m.san)]}),br=$('#brett');
 const stopp=()=>{halt=true;los?.()},p=(async()=>{br.addEventListener('pointerdown',stopp);br.style.setProperty('--zug',Math.min(400,ms*.6)+'ms');for(let i=0;i<S.length&&!halt&&l===lauf;i++){B.zeig(...S[i]);notation(Z,i);await Promise.race([warte(i===0?Math.max(ms,350):ms),new Promise(r=>los=r)])}br.removeEventListener('pointerdown',stopp);br.style.removeProperty('--zug')})();
 return{p,stopp}}
function wegText(x){const c=new Chess(),Z=x.w.split(' ').map(u=>[u,deSan(zieh(c,u).san)]);notation(Z,Z.length);$('#zug').insertAdjacentHTML('beforeend',`<span>· ${FA[c.turn()]} am Zug</span>`)}
async function vorspielen(l,x,ms,kopf){tafel(`${kopf}<p class="m">So kam es zu der Stellung.</p><div class="r"><button class="k" data-f>Überspringen</button></div>`);const f=film(l,x,ms);T.onclick=e=>{if(e.target.closest('[data-f]'))f.stopp()};await gilt(l,f.p);T.onclick=null}
const wegKnoepfe=()=>`<button class="k" data-w="weg">${ani()?'Nochmal zeigen':'Weg zeigen'}</button><select id="at2" aria-label="Animation pro Zug" title="Animation pro Zug">${tempoWahl()}</select>`;

// ---------- Analysebrett nach einer Aufgabe ----------
// weg: Stellungen ab der Aufgabe [{fen,last,san}]. Man darf für beide Seiten ziehen und vor- und zurückgehen.
const ANA=`<div id="ana" aria-live="off"><div class="r"><button class="k" data-an="0" title="Zur Ausgangsstellung der Aufgabe">Aufgabe</button><button class="k" data-an="-" aria-label="Einen Zug zurück">‹</button><button class="k" data-an="+" aria-label="Einen Zug vor">›</button><button class="k" data-an="p" aria-pressed="false">Bester Zug</button><button class="k" data-an="w">Weg</button></div><div id="leg" hidden></div><div class="wert"><strong id="anw">…</strong><div class="waage" role="img" aria-label="Bewertung"><i id="anb"></i></div></div><p class="s" id="anl">Stockfish rechnet …</p></div>`;
const wertText=v=>Math.abs(v)<5?'0,0':Math.abs(v)>=2900?`${v>0?'+':'−'}M${3000-Math.abs(v)}`:`${v>0?'+':v<0?'−':''}${(Math.abs(v)/100).toFixed(1).replace('.',',')}`;
// o: für ganze Partien {haupt: Stellungen der Partie, i: Start, notiz(weg,i), ich: eigene Farbe, dann mit Drohungen}
function probiere(l,weg,x,o={}){weg=[...weg];let kino=null,i=o.i??weg.length-1,lebt=true,mal=0,pfeilAn=false,best=null;const an=()=>lebt&&l===lauf;
 const notiz=()=>{if(o.notiz)return o.notiz(weg,i);$('#zug').innerHTML=`<button data-i="0" class="${i?'':'an'}">Aufgabe</button>`+weg.slice(1).map((w,j)=>`<button data-i="${j+1}" class="${j+1===i?'an':''}">${nr(weg[j].fen,w.san,j===0)}</button>`).join('')};
 const knoepfe=()=>{const A=$('#ana');if(!A)return;A.querySelector('[data-an="0"]').disabled=A.querySelector('[data-an="-"]').disabled=!i;A.querySelector('[data-an="+"]').disabled=i===weg.length-1;const p=A.querySelector('[data-an="p"]');p.classList.toggle('an',pfeilAn);p.setAttribute('aria-pressed',pfeilAn);const d=A.querySelector('[data-an="d"]');if(d){d.classList.toggle('an',drohAn());d.setAttribute('aria-pressed',drohAn())}};
 // Drohungen: dran = Seite am Zug, frei = die andere Seite, wenn der Gegner aussetzen würde. undefined = noch nicht gerechnet
 const drohAn=()=>!!o.ich&&ST.p.droh!==0;let dr={};
 const drohZeig=()=>{const k=$('#dr');if(!k)return;const c=new Chess(weg[i].fen);k.hidden=!drohAn()||c.game_over();if(k.hidden)return B.droh();const ich=c.turn()===o.ich,X=ich?{ich:dr.dran,er:dr.frei}:{ich:dr.frei,er:dr.dran};
  k.innerHTML=DROH.zeile(X.ich,'ich',ich)+DROH.zeile(X.er,'er',!ich);B.droh(['ich','er'].filter(w=>X[w]).map(w=>({...X[w],farbe:DROH.FARBE[w]})))};
 let mensch=null;
 // Pfeile: Stockfish und die wahrscheinlichsten Züge bei Elo 1000, 1500, 2000. Gleiche Züge liegen nebeneinander.
 const pfeil=()=>{const L=$('#leg');if(!L)return;L.hidden=!pfeilAn;if(!pfeilAn||kino)return B.pfeil();
  const fen=weg[i].fen,san=u=>deSan(zieh(new Chess(fen),u)?.san||''),A=[...(best?[[best,'g']]:[]),...(mensch||[]).map(([u],j)=>[u,'m'+j])];
  B.pfeil(A.map(([u,f],j)=>{const g=A.filter(a=>a[0]===u),n=g.length,k=[.9,.62,.52,.44][n-1];return[u,f,(g.findIndex(a=>a[1]===f)-(n-1)/2)*4.7*k,k]}));
  const zu=new Chess(fen).game_over(),leer=zu?'–':MAIA.tot?'geht hier nicht':MAIA.bereit?'…':`lädt ${MAIA.p}\u00a0%`;
  L.innerHTML=[['g','Stockfish',best?`<b>${san(best)}</b>`:'<b>…</b>','bester Zug'],...[1000,1500,2000].map((e,j)=>['m'+j,'Elo '+e,mensch?`<b>${san(mensch[j][0])}</b>`:'<b>–</b>',mensch?`${Math.round(mensch[j][1])}\u00a0%`:leer])].map(([f,n,z,p])=>`<div class="${f}"><span>${n}</span>${z}<span>${p}</span></div>`).join('')+(MAIA.tot?`<p class="s">Maia startet nicht: ${esc(MAIA.grund)} <button class="k" data-an="neu">Nochmal versuchen</button></p>`:'')};
 const menschen=()=>{mensch=null;if(!pfeilAn)return;const fen=weg[i].fen;MAIA.horch=()=>{if(an()&&!mensch)pfeil()};mensch=MAIA.merk.get(fen)||null;pfeil();if(!mensch)MAIA.frag(fen).then(r=>{if(an()&&pfeilAn&&weg[i].fen===fen&&r){mensch=r;pfeil()}})};
 function rechne(){const m=++mal,{fen}=weg[i],c=new Chess(fen),s=c.turn()==='w'?1:-1;best=null;SF.stopp();
  const balken=v=>{$('#anw').textContent=wertText(v);$('#anb').style.width=Math.max(3,Math.min(97,100/(1+Math.exp(-v/250))))+'%'};
  if(c.game_over()){if(o.ich)drohZeig();$('#anl').textContent=c.in_checkmate()?`Matt. ${FA[anders(c.turn())]} hat gewonnen.`:'Remis.';if(c.in_checkmate()){$('#anw').textContent='Matt';$('#anb').style.width=s<0?'100%':'0%'}else balken(0);return}
  $('#anl').textContent='Stockfish rechnet …';const gilt=()=>an()&&m===mal;dr={};
  // Zuerst die Drohungen, kurz. Danach rechnet Stockfish an der Stellung weiter.
  const drohen=async()=>{if(!drohAn())return;drohZeig();const f=DROH.pass(fen),l1=i&&/x/.test(weg[i].san||'')?material(weg[i-1].fen,c.turn())-material(fen,c.turn()):0;
   const r=f?await DROH.suche(f,0,gilt):null;if(!gilt())return;dr.frei=r;drohZeig();const q=await DROH.suche(fen,l1,gilt);if(!gilt())return;dr.dran=q;drohZeig()};
  const zeige=r=>{if(!gilt()||r.d<6||r.d<tiefste)return;tiefste=r.d;balken(s*r.v);$('#anl').textContent=`${folge(fen,r.pv.slice(0,5))} · Tiefe ${r.d}`;if(best!==r.z){best=r.z;if(pfeilAn)pfeil()}};
  let tiefste=0;
  // War es der beste Zug, gilt die Bewertung der Stellung davor weiter, bis tiefer gerechnet ist
  const v=i&&SF.merk.get(weg[i-1].fen);if(v&&v.z===weg[i].last&&v.pv.length>1&&!(SF.merk.get(fen)?.d>=v.d-1))SF.merk.set(fen,{z:v.pv[1],v:-v.v,pv:v.pv.slice(1),d:v.d-1});
  const schon=SF.merk.get(fen);if(schon)zeige(schon);
  const weiter=()=>{if(!gilt()||schon?.d>=25)return;SF.frag(fen,{tiefe:25,zeit:120000,gilt,live:zeige}).then(r=>{if(!gilt())return;if(r)zeige(r);else if(SF.tot){$('#anw').textContent='–';$('#anl').textContent='Stockfish lässt sich auf diesem Gerät nicht starten. Ziehen kannst du trotzdem.'}})};
  drohen().then(weiter,weiter)}
 // leicht: nur Brett und Texte, ohne Rechnen, solange in der Kurve gezogen wird
 function geh(j,leicht){if(kino){const k=kino;kino=null;k.stopp()}i=Math.max(0,Math.min(weg.length-1,j));if(o.haupt&&weg[i]===o.haupt[i])weg=[...o.haupt];B.zeig(weg[i].fen,weg[i].last);notiz();knoepfe();if(leicht){mal++;best=mensch=null;const k=$('#dr');if(k)k.innerHTML='<span>&nbsp;</span><span>&nbsp;</span>';return SF.stopp()}rechne();menschen();if(!pfeilAn)pfeil()}
 async function ziehen(){while(an()){const u=await gilt(l,B.zug());if(!an())return;const c=new Chess(weg[i].fen),m=zieh(c,u);if(!m)continue;
   // Gleicher Zug wie in der Folge: einfach weitergehen, sonst neuer Weg ab hier
   if(weg[i+1]?.fen!==c.fen())weg=[...weg.slice(0,i+1),{fen:c.fen(),last:u,san:m.san}];geh(i+1)}}
 return{haupt(j,leicht){weg=[...o.haupt];geh(j,leicht)},los(){notiz();knoepfe();rechne();taste=d=>an()&&geh(i+d);$('#zug').onclick=e=>{const b=e.target.closest('[data-i]');if(b&&an())geh(+b.dataset.i)};
   $('#ana').onclick=e=>{const w=e.target.closest('[data-an]')?.dataset.an;if(!w||!an())return;if(w==='neu'){MAIA.nochmal();return menschen()}if(w==='w'){if(kino)return geh(i);const f=B.frei,k=kino=film(l,x,ani()||400);B.frei=null;k.p.then(()=>{if(!an())return;B.frei=f;if(kino===k){kino=null;geh(i)}});return}if(w==='p'){pfeilAn=!pfeilAn;knoepfe();pfeil();menschen()}else if(w==='d'){setz({droh:drohAn()?0:1});knoepfe();drohZeig();rechne()}else geh(w==='0'?0:w==='-'?i-1:i+1)};ziehen()},
  ende(){lebt=false;kino?.stopp();mal++;B.frei=null;taste=null;$('#zug').onclick=null;SF.hg=null;SF.stopp()}}}

// ---------- Aufgaben ----------
async function aufg(oid){if(!AUF[oid]){const a=await lade(`aufgaben-${oid}.json`),o=OPS.find(o=>o.id===oid);a.forEach(x=>{x.id='a'+hash(x.fen+x.t+x.a);x.o=oid});o.fallen.forEach(x=>a.push({...x,t:'F',o:oid,id:'a'+hash(x.id)}));AUF[oid]=a}return AUF[oid]}
async function auswahl(l,ops,n,nurSys){let a=[];for(const o of ops)a.push(...await gilt(l,aufg(o)));if(nurSys)a=a.filter(x=>x.t==='F'?false:nurSys.has(x.s));a=mische(a);
 const due=a.filter(x=>faellig(x.id)),frisch=a.filter(x=>!ST.k[x.id]);const r=[...due.slice(0,n)];
 // neue Aufgaben gemischt nach Art, damit nicht nur ein Typ kommt
 const typen={};frisch.forEach(x=>(typen[x.t]=typen[x.t]||[]).push(x));while(r.length<n&&Object.values(typen).some(t=>t.length))for(const t of mische(Object.keys(typen)))if(typen[t].length&&r.length<n)r.push(typen[t].pop());
 if(r.length<n)r.push(...a.filter(x=>!r.includes(x)).slice(0,n-r.length));return mische(r)}
const ART={T:'Finde den Zug',A:'Bestrafe den Fehler',E:'Entscheide',C:'Verbessere',P:'Finde Ideen',F:'Falle'};
// Was hätte statt des letzten Zugs gespielt werden sollen? Steht die Stellung davor in einem System, der Buchzug (das eigene System zuerst), sonst der bessere Zug aus der Erklärung
let BUCHZUG=null;
function stattdessenVor(){if(!BUCHZUG){BUCHZUG=new Map();for(const s of alleSysteme())s.m.forEach((m,i)=>{const k=s.pos[i].k;if(!BUCHZUG.has(k))BUCHZUG.set(k,[]);BUCHZUG.get(k).push([s.id,m[0]])})}}
function stattdessen(x){stattdessenVor();const c=new Chess();for(const u of x.w.split(' ').slice(0,-1))zieh(c,u);const A=(BUCHZUG.get(schluessel(c))||[]).filter(a=>a[1].slice(0,4)!==x.last.slice(0,4)),b=(A.find(a=>a[0]===x.s)||A[0])?.[1];
 if(b){const fen=c.fen();return`<b>${nr(fen,zieh(c,b).san)}</b> (Buchzug)`}const t=x.g.match(/Besser war (\d+(?:\.|…)\s\S+?)\.?$/)?.[1];return t?`<b>${t}</b>`:''}
async function aufgabe(l,x,zaehler){scrollTo(0,0);const c=new Chess(x.fen),f=c.turn(),wo=x.t==='F'?x.n:SYS[x.s].n,kopf=`<p class="m s">${zaehler} · ${OPS.find(o=>o.id===x.o).n} · ${wo}</p><h2>${ART[x.t]}</h2>`;
 B.seite(f);B.zeig(x.fen,x.last);wegText(x);const weiter=`<div class="r"><button class="k an" data-w="ok">Weiter</button></div>`;
 const zeigen=async ms=>{await vorspielen(l,x,ms,kopf);B.zeig(x.fen,x.last);wegText(x)};
 if(x.t==='P'){SF.vor([x.fen]);if(ani())await zeigen(ani());for(;;){tafel(`${kopf}<p>${x.q}</p><p class="m">Überlege erst, dann aufdecken.</p><div class="r"><button class="k an" data-w="a">Aufdecken</button>${wegKnoepfe()}</div>`);if(await knopf(l)==='a')break;await zeigen(ani()||400)}const s=SYS[x.s];if(s.h&&s.fen.split(' ')[0]===x.fen.split(' ')[0]){B.pfeil(planPfeile(s,f));B.mark('key',planFelder(s,f))}const aus=probiere(l,[{fen:x.fen,last:x.last}],x);tafel(`<h2>Vergleiche deine Ideen</h2>${ANA}<p>${x.q}</p>${sag(`<b>${x.a}</b> ${x.g}`)}<div class="r"><button class="k" data-w="0">Hatte ich nicht</button><button class="k" data-w="1">Teilweise</button><button class="k an" data-w="2">Hatte ich</button></div>`);aus.los();const n=+await knopf(l);aus.ende();note(x.id,n);return n}
 const falle=x.t==='F',frageText=falle?`${x.err}. Wie nutzt ${FA[f]} das aus?`:x.t==='A'?(st=>st?x.q.replace(' gespielt.',` anstatt ${st} gespielt.`):x.q)(stattdessen(x)):x.q;let fen=x.fen,last=x.last,ok=true;const weg=[{fen,last}];{const nach=u=>{const c=new Chess(x.fen);return zieh(c,u)?c.fen():null};const g=falle?[x.seq[0][0]]:x.ok;SF.vor([nach(g[0]),x.fen,g[1]&&nach(g[1])].filter(Boolean))}const loes=falle?x.seq:[[null]];
 for(let i=0;i<loes.length;i+=2){const soll=falle?[loes[i][0]]:x.ok;let u;if(!i&&ani())await zeigen(ani());
  for(;;){B.zeig(fen,last);tafel(`${kopf}<p>${i?`${FA[anders(f)]} antwortet ${nr(vor,loes[i-1][2])}. Wie geht es weiter?`:frageText}</p><div class="r"><button class="k" data-w="auf">Auflösen</button>${i?'':wegKnoepfe()}</div>`);
  u=await gilt(l,Promise.race([B.zug(),knopf(l)]));B.frei=null;if(u!=='weg')break;await zeigen(ani()||400)}
  const t=soll.find(s=>s.slice(0,4)===u.slice(0,4));const cc=new Chess(fen);
  if(t){const san=zieh(cc,t).san;fen=cc.fen();last=t;weg.push({fen,last,san});B.zeig(fen,t);B.blitz(true);if(falle&&loes[i+1]){await pause(l,600);var vor=fen;const m=zieh(cc,loes[i+1][0]);loes[i+1][2]=m.san;fen=cc.fen();last=loes[i+1][0];weg.push({fen,last,san:m.san});B.zeig(fen,last);await pause(l,350)}}
  else{ok=false;let sp='';if(u!=='auf'){const m=zieh(cc,u);B.zeig(cc.fen(),u);B.blitz(false);sp=`Du hast ${deSan(m.san)} gespielt. `;await pause(l,900)}B.zeig(fen,last);B.pfeil([[soll[0],'g'],...(u!=='auf'?[[u,'r']]:[])]);const san=zieh(new Chess(fen),soll[0]).san;note(x.id,0);
   const aus=probiere(l,weg,x);tafel(`<h2 style="color:var(--weh)">Richtig wäre ${falle?nr(fen,san):x.a}</h2>${ANA}<p class="m s">${zaehler} · ${wo}</p><p>${frageText}</p>${sag(`${sp}Richtig ist <b>${falle?nr(fen,san):x.a}</b>.${falle?'':' '+x.g}`,'nein')}${falle?`<ul>${x.x.map(y=>`<li>${y}</li>`).join('')}</ul>`:''}${weiter}`);aus.los();await knopf(l);aus.ende();return 0}}
 note(x.id,2);const aus=probiere(l,weg,x);tafel(`<h2 style="color:var(--gut)">Richtig${falle?', Falle gelöst':': '+x.a}</h2>${ANA}<p class="m s">${zaehler} · ${wo}</p><p>${frageText}</p>${sag(`<b>Richtig${falle?'':': '+x.a}.</b> ${falle?x.k+'.':x.g}`,'ja')}${falle?`<ul>${x.x.map(y=>`<li>${y}</li>`).join('')}</ul>`:''}${weiter}`);aus.los();await knopf(l);aus.ende();return 2}
async function aufgaben(l,liste){let r=0;for(let i=0;i<liste.length;i++)r+=await aufgabe(l,liste[i],`Aufgabe ${i+1} von ${liste.length}`)>0;return r}

// ---------- Partie ----------
const KRAFT=[['Leicht',0,2],['Mittel',5,5],['Stark',12,10]];
// Gegen Maia. ST.p.me: eigene Elo, mn: gewertete Partien, mg: feste Stärke des Gegners oder 0 = passend zur eigenen Elo
const MAIA_VON=300,MAIA_BIS=2600,meineElo=()=>ST.p.me??300;
const passend=()=>meineElo()+Math.floor(Math.random()*81)-40; // gleichverteilt von -40 bis +40
// Neue Elo nach der üblichen Formel. Am Anfang große Schritte, damit die Zahl schnell passt. e: 1 Sieg, 0.5 Remis, 0 Niederlage
const neueElo=(ich,geg,e,n)=>Math.min(MAIA_BIS,Math.max(MAIA_VON,Math.round(ich+(n<10?80:n<30?40:20)*(e-1/(1+10**((geg-ich)/400))))));
async function partie(l,wahl){const A=aktiv().filter(([s,f])=>!wahl||s.o.id+':'+f===wahl);if(!A.length)return zeigPartie();const farben=[...new Set(A.map(a=>a[1]))],f=farben[Math.random()*farben.length|0],S=A.filter(a=>a[1]===f).map(a=>a[0]);SF.start();
 const c=new Chess(),ms=[];B.seite(f);B.zeig(c.fen());notation(ms,0);const kopf=`<p class="m s">Partie aus dem Kopf · du spielst ${FA[f]}</p>`;let da=S,abw=false,statt='',richtig=0,falsch=0;
 // Bei Weiß die Eröffnung nennen, damit klar ist, womit es losgeht
 const op=S[Math.random()*S.length|0].o;let S1=S.filter(s=>s.o===op);da=S1;
 for(;;){const i=ms.length,fen=c.fen(),k=schluessel(c),passt=da.filter(s=>s.pos[i]?.k===k&&s.m[i]);if(!passt.length)break;const Z=[...new Set(passt.map(s=>s.m[i][0]))],last=ms.at(-1)?.[0];
  if(c.turn()===f){const kid='p'+hash(k),war=faellig(kid),t0=passt[0].m[i];
   const auch={};const e=await frage(l,{fen,last,soll:Z,auch,text:`${i?`${FA[anders(f)]} hat ${nr(vorFen,ms[i-1][3])} gespielt. `:`Eröffnung: <b>${op.n}</b>. `}Dein Zug.`,kopf});
   if(war||!e.n)note(kid,e.n);e.n?richtig++:falsch++;var vorFen=fen;const m=zieh(c,e.u);ms.push([e.u,deSan(m.san),'',m.san]);notation(ms,ms.length);await pause(l,350)}
  else{await pause(l,450);const G=ZUG[k]?.[2]||{},R=ZUG[k]?.[1]||{};let u;const pf=Object.entries(R).filter(([,d])=>d[2]);
   if(i>=op.root.length&&pf.length&&Math.random()<.16){let x=Math.random()*pf.reduce((a,[,d])=>a+d[2],0);u=pf.find(([,d])=>(x-=d[2])<=0)?.[0]||pf[0][0];abw=R[u];statt=Z.map(z=>`<b>${nr(fen,zieh(new Chess(fen),z).san)}</b>`).join(' oder ')}
   else{const g=Z.map(z=>Math.max(1.5,G[z]?.[ST.p.elo]||0));let x=Math.random()*g.reduce((a,b)=>a+b,0);u=Z.find((z,j)=>(x-=g[j])<=0)||Z[0]}
   vorFen=fen;const m=zieh(c,u);ms.push([u,deSan(m.san),'',m.san]);B.zeig(c.fen(),u);notation(ms,ms.length);if(abw)break}}
 const ende=da.filter(s=>s.pos[ms.length]?.k===schluessel(c)),sys=ende[0]||da.find(s=>ms.every((m,i)=>s.m[i]&&s.m[i][0]===m[0]));
 if(abw){const m=ms.at(-1),fen=c.fen(),soll=abw[1].split(' ')[0];let e;
  tafel(kopf+sag(`${FA[anders(f)]} hat <b>${nr(vorFen,m[3])}</b> anstatt ${statt} (Buchzug) gespielt. Das ist ein häufiger Fehler.`));await pause(l,900);
  e=await frage(l,{fen,last:m[0],soll:[soll],kopf,text:`${FA[anders(f)]} hat <b>${nr(vorFen,m[3])}</b> anstatt ${statt} (Buchzug) gespielt. Das ist ein Fehler. Wie bestrafst du ihn?`});const z=zieh(c,e.u);
  tafel(`${kopf}${sag(`<b>${nr(fen,z.san)}</b> ist die beste Antwort. Der Fehler hat ${bauern(abw[0])} gekostet. Weiter ginge es mit ${folge(fen,abw[1].split(' '))}.`,'ja')}<p>Buchzüge aus dem Kopf: ${richtig} richtig, ${falsch} mit Fehler.</p><div class="r"><button class="k los" data-w="com">Gegen den Computer weiterspielen</button><button class="k" data-w="neu">Neue Partie</button><button class="k" data-w="aus">Beenden</button></div>`);
  ms.push([e.u,deSan(z.san),'',z.san]);notation(ms,ms.length)}
 else{if(sys&&ende[0]){B.pfeil(planPfeile(sys));B.mark('key',planFelder(sys))}
  tafel(`${kopf}<div><p class="m s">Ende der Buchzüge</p><h2>${sys?sys.n:op.n}</h2></div>${sys?plaene(sys):''}<p>Aus dem Kopf: ${richtig} richtig, ${falsch} mit Fehler.</p><div class="r"><button class="k los" data-w="com">Gegen den Computer weiterspielen</button><button class="k" data-w="neu">Neue Partie</button><button class="k" data-w="aus">Beenden</button></div>`)}
 const w=await knopf(l);if(w==='neu')return partie(neu(),wahl);if(w==='aus')return zeig();return computer(l,c,f,ms,ST.p.kraft===3?{elo:ST.p.mg||passend()}:null)}
function gegenMaia(farbe){const l=neu(),f=farbe||(Math.random()<.5?'w':'b'),c=new Chess();spielfeld(true);SF.start();B.seite(f);B.zeig(c.fen());notation([],0);return computer(l,c,f,[],{elo:ST.p.mg||passend(),zaehlt:!ST.p.mg,farbe,uhr:UHREN[ST.p.uhr||0]})}
// g: Gegner Maia {elo, zaehlt: Partie wird gewertet, farbe: Wunschfarbe}, sonst Stockfish
// Aus ueben.js: ab (so viele Halbzüge waren vorgegeben), innen, zurueck, nochmal, vorteil. uhr: [Sekunden, Zugabe]
async function computer(l,c,f,ms,g){ernst=l;const wer=g?'Maia':'Der Computer',ab=g?.ab||0,U=g?.uhr?.[0]?{rest:g.uhr[0]*1000,plus:g.uhr[1]*1000}:null;let gibAuf=false,alt=null,offen=null,warnt='';
 // Jede Anzeige der Partie holt das Brett aus einer früheren Stellung zurück
 const zb=(...a)=>{B.zeig(...a);BL.jetzt()};BL.an(ms);
 const raus=()=>{ernst=0;B.frei=null;BL.aus();if(g?.innen)return;return g?.zurueck?g.zurueck():zeig()};
 const kopf=()=>`<p class="m s">${g?`Gegen Maia · Elo ${g.elo}`:`Gegen den Computer · ${KRAFT[Math.min(2,ST.p.kraft)][0]}`}${ab?` · Übung ab Zug ${zugNr(ab)}`:''} · du spielst ${FA[f]}${g?.farbe===undefined?'':alt!=null?' · gewertet':g.zaehlt?` · zählt für deine Elo (${meineElo()})`:' · zählt nicht für deine Elo'}</p>${U?uhrKasten(U.rest):''}${g?.vorteil?vorteilText(g.vorteil):''}`;let hinweis='',vor=null;
 const nochmal=()=>g?.nochmal?g.nochmal():g&&g.farbe!==undefined?gegenMaia(g.farbe):partie(neu());
 const werten=e=>{if(!g?.zaehlt||alt!=null)return'';alt=meineElo();const n=ST.p.mn||0,me=neueElo(alt,g.elo,e,n),t=Date.now(),V=eloVerlauf();setz({me,mn:n+1,eh:eloMisch(V.length?V:[[t-1,alt,1]],[[t,me]])});g.zaehlt=false;const d=me-alt;g.d=d;return`<p>Deine Elo: <b>${me}</b> (${d>0?'+':d<0?'−':'±'}${Math.abs(d)})</p>`};
 const maiaZug=async fen=>{MAIA.horch=()=>{const p=$('#mlade');if(p&&l===lauf&&!MAIA.bereit&&!MAIA.tot)p.textContent=`Maia wird geladen: ${MAIA.p}\u00a0%`};const[u]=await Promise.all([MAIA.zug(fen,g.elo,g.farbe===undefined||ST.p.mg?g.elo:meineElo()),warte(500+Math.random()*700)]);return u&&{z:u}};
 const kn=()=>g?.zaehlt?gibAuf?'<p>Wirklich aufgeben? Die Partie zählt dann als verloren.</p><div class="r"><button class="k" data-w="doch">Weiterspielen</button><button class="k an" data-w="ja">Ja, aufgeben</button></div>':'<div class="r"><button class="k" data-w="auf">Aufgeben</button></div>':`<div class="r"><button class="k" data-w="tipp">Besten Zug zeigen</button><button class="k" data-w="zur">Zug zurücknehmen</button><button class="k" data-w="aus">${g?.innen?'Zurück zur Übung':'Partie beenden'}</button></div>`;
 const schluss=async(t,e)=>{if(g?.vorteil)vorteilMerke(g.vorteil.k,e===1);const w=werten(e),p=g&&ms.length-ab>1?merke(g,f,ms,e,g.d??null):null;ernst=0;leise();tafel(`${kopf()}<h2>${t}</h2>${w}${hinweis}<div class="r">${g?.vorteil?.mehr?'<button class="k los" data-w="mehr">Nächste Stellung</button>':''}<button class="k ${g?.vorteil?.mehr?'':'los'}" data-w="neu">${ab?'Nochmal ab hier':'Neue Partie'}</button>${p&&!g.innen?'<button class="k an" data-w="ana">Partie analysieren</button><button class="k an" data-w="coach">KI-Coach</button>':''}<button class="k" data-w="aus">${g?.innen?'Zurück zur Übung':g?.zurueckText||'Beenden'}</button></div>`);const k=await knopf(l);return k==='neu'?nochmal():k==='mehr'?vorteilSpielen():k==='ana'||k==='coach'?analyse(p,k==='coach',ab):raus()};
 for(;;){if(c.game_over()){const matt=c.in_checkmate(),verl=c.turn()===f;zb(c.fen(),ms.at(-1)[0]);return schluss(matt?verl?`Matt. ${wer} hat gewonnen.`:'Matt. Du hast gewonnen.':'Remis.',matt?verl?0:1:.5)}
  const fen=c.fen();
  if(c.turn()!==f){tafel(`${kopf()}${hinweis}<p id="mlade">${wer} überlegt …</p>`);zb(fen,ms.at(-1)?.[0]);const[,kraft,tiefe]=KRAFT[Math.min(2,ST.p.kraft)],r=await gilt(l,g?maiaZug(fen):SF.frag(fen,{kraft,tiefe,zeit:3000}));
   if(!r&&g){tafel(`${kopf()}${sag(`Maia ist gerade ausgefallen: ${esc(MAIA.grund)}`,'nein')}<p>Die Partie bleibt stehen. Hilft „Nochmal versuchen“ nicht, schließe den Tab ganz und öffne die Seite neu.</p><div class="r"><button class="k an" data-w="nochmal">Nochmal versuchen</button><button class="k" data-w="aus">Beenden</button></div>`);if(await knopf(l)==='aus')return raus();MAIA.nochmal();continue}
   if(!r){tafel(kopf()+sag('Der Computer lässt sich auf diesem Gerät nicht starten.','nein')+'<div class="r"><button class="k an" data-w="aus">Beenden</button></div>');await knopf(l);return raus()}
   const m=zieh(c,r.z);ms.push([r.z,deSan(m.san),'',m.san]);zb(c.fen(),r.z);BL.neu();if(c.game_over())continue}
  const jetzt=c.fen();if(B.c.fen()!==jetzt)zb(jetzt,ms.at(-1)?.[0]);vor=g?.zaehlt?null:SF.frag(jetzt,{tiefe:12,zeit:2500});tafel(`${kopf()}${hinweis}<p>Dein Zug.</p>${kn()}`);
  const uhr=U&&ms.length>1&&!offen?uhrLos(U.rest,()=>l===lauf):null;let u=offen||await gilt(l,Promise.race([B.zug(),knopf(l),...(uhr?[uhr.p]:[])]));offen=null;B.frei=null;if(B.rueck)zb(jetzt,ms.at(-1)?.[0]);
  if(uhr){U.rest=uhr.halt();if(!U.rest)u='zeit';else if(/^[a-h][1-8]/.test(u))U.rest+=U.plus}
  if(u==='zeit'){T.onclick=null;return nurKoenig(c,anders(f))?schluss('Remis. Deine Zeit ist um, aber Maia hat nur noch den König.',.5):schluss('Deine Zeit ist um. Maia hat gewonnen.',0)}
  if(u==='auf'||u==='doch'){gibAuf=u==='auf';continue}gibAuf=false;hinweis='';
  if(u==='ja')return schluss('Aufgegeben. Maia hat gewonnen.',0);if(u==='aus'){if(g&&ms.length-ab>3)merke(g,f,ms,null,null);return raus()}if(u==='tipp'){const r=await gilt(l,vor);if(r){B.pfeil([[r.z,'g']]);hinweis=sag(`Gut wäre <b>${folge(jetzt,r.pv.slice(0,3))}</b>.`)}continue}
  if(u==='zur'){for(let i=0;i<2&&ms.length>ab;i++){c.undo();ms.pop()}BL.neu();zb(c.fen(),ms.at(-1)?.[0]);continue}
  // Warnung vor Patzern: nur ungewertet, sagt nicht, was falsch ist. Derselbe Zug noch einmal wird gespielt.
  if(g&&!g.zaehlt&&ST.p.warn!==0&&warnt!==jetzt+u){const t=new Chess(jetzt);zieh(t,u);zb(t.fen(),u);if(!t.game_over()){tafel(`${kopf()}<p>Maia überlegt …</p>`);const a=await gilt(l,vor),n=a&&a.z!==u&&await gilt(l,SF.frag(t.fen(),{tiefe:12,zeit:2500}));
    if(n&&a.d>=7&&n.d>=7&&chance(a.v)-chance(-n.v)>=GUETE[0][0]){warnt=jetzt+u;zb(jetzt,ms.at(-1)?.[0]);tafel(`${kopf()}${sag(`<b>Sicher? Schau noch einmal hin.</b> ${nr(jetzt,zieh(new Chess(jetzt),u).san)} sieht nach einem Patzer aus.`,'nein')}<div class="r"><button class="k an" data-w="anders">Anderen Zug suchen</button><button class="k" data-w="trotz">Trotzdem spielen</button></div>`);
     const w=await gilt(l,Promise.race([B.zug(),knopf(l)]));B.frei=null;T.onclick=null;if(w==='anders')continue;if(w!=='trotz'){offen=w;continue}}}}
  spiel(u);if(g)continue; // gegen Maia keine Kommentare zu den Zügen, dafür gibt es danach die Analyse
  const a=await gilt(l,vor);if(a&&!c.game_over()){tafel(kopf()+'<p>Dein Zug wird geprüft …</p>');const n=await gilt(l,SF.frag(c.fen(),{tiefe:12,zeit:2500}));if(n&&a.d>=7&&n.d>=7&&a.v+n.v>=120&&a.z!==u)hinweis=sag(`<b>${ms.at(-1)[1]}</b> kostet ${bauern(a.v+n.v)}. Besser war ${folge(jetzt,a.pv.slice(0,3))}.`,'nein')}}
 function spiel(u){const m=zieh(c,u);ms.push([u,deSan(m.san),'',m.san]);zb(c.fen(),u);BL.neu()}}

// ---------- Letzte Partien gegen Maia und ihre Analyse ----------
// Analysebrett für ganze Partien: Knöpfe, Bewertung und Kurve (.fix) bleiben beim Scrollen oben stehen
const ANA_PARTIE=(()=>{const d=document.createElement('div');d.innerHTML=ANA;const A=d.firstChild,f=document.createElement('div'),r=A.querySelector('.r'),b=r.querySelector('[data-an="0"]');b.textContent='«';b.title='Zur Grundstellung';b.setAttribute('aria-label','Zur Grundstellung');r.querySelector('[data-an="w"]').remove();r.insertAdjacentHTML('beforeend','<button class="k" data-an="d" aria-pressed="false">Drohung</button>');A.classList.add('partie');f.className='fix';A.prepend(f);f.append(r,A.querySelector('.wert'));f.insertAdjacentHTML('beforeend','<div id="kurve"></div>');return A.outerHTML})();
// Partien liegen in ST.m, siehe partien.js
function merkeQ(p,g,e){const q=ST.m[p.t],n=[g,e];p.q=n;if(!q||JSON.stringify(q.q)===JSON.stringify(n))return;q.q=n;SP.sichern('partien')}
function merke(g,f,ms,e,d){const p={t:Date.now(),elo:g.elo,f,e,d,z:ms.map(m=>m[0]).join(' '),...(g.ab?{s:g.ab}:{})};ST.m[p.t]=p;SP.stutz();SP.sichern('partien');return p}
const ausgang=p=>p.e==null?'Abgebrochen':p.e===1?'Gewonnen':p.e===0?'Verloren':'Remis';
const vz=d=>`${d>0?'+':d<0?'−':'±'}${Math.abs(d)}`;
const partieText=p=>`${new Date(p.t).toLocaleString('de',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})} · ${FA[p.f]} · ${zahl(Math.ceil(p.z.split(' ').length/2),'Zug','Züge')}${p.s?` · Übung ab Zug ${zugNr(p.s)}`:''}${p.q?` · ${p.q[0]} % genau`:''}${p.d==null?'':` · Elo ${vz(p.d)}`}`;
const historie=()=>{const P=partien(),z=p=>`<div class="zl"><span><b>${ausgang(p)}</b> gegen Maia ${p.elo}<br><span class="m s">${partieText(p)}</span></span><button class="k" data-w="h${p.t}">Analyse</button></div>`;return P.length?`<div><h3>Letzte Partien</h3>${P.slice(0,5).map(z).join('')}${P.length>5?`<details id="mehr"><summary>${zahl(P.length-5,'ältere Partie','ältere Partien')}</summary>${P.slice(5).map(z).join('')}</details>`:''}</div>`:''};
// Graph der eigenen Elo: ein Punkt je gewerteter Partie, gleiche Abstände. Antippen oder ziehen zeigt den Wert.
function eloGraf(){const V=eloVerlauf();if(V.length<2)return'<div><h3>Deine Elo im Verlauf</h3><p class="m s">Der Graph beginnt nach deiner nächsten gewerteten Partie.</p></div>';
 const w=V.map(x=>x[1]),mi=Math.min(...w),ma=Math.max(...w),st=[20,50,100,200,500,1000].find(s=>(ma-mi)/s<=3)||1000,u=Math.floor(mi/st)*st,o=Math.max(u+st,Math.ceil(ma/st)*st),X=i=>i/(V.length-1)*100,Y=e=>(o-e)/(o-u)*100,tick=[];for(let e=u;e<=o;e+=st)tick.push(e);
 const dat=t=>new Date(t).toLocaleDateString('de',{day:'numeric',month:'numeric'});
 return`<div id="elo"><h3>Deine Elo im Verlauf</h3><p class="s" id="elt" aria-hidden="true"></p><div id="elf"><div id="ely" aria-hidden="true">${tick.map(e=>`<span style="top:${Y(e)}%">${e}</span>`).join('')}</div><div id="elk" tabindex="0" role="slider" aria-label="Elo nach Partien" aria-valuemin="1" aria-valuemax="${V.length}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${tick.map(e=>`<path d="M0 ${Y(e)}H100" stroke="var(--line)" vector-effect="non-scaling-stroke"/>`).join('')}<path d="M${V.map((x,i)=>`${X(i).toFixed(2)} ${Y(x[1]).toFixed(2)}`).join('L')}" fill="none" stroke="var(--v)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg><u></u><i></i></div><div id="elx" class="m" aria-hidden="true"><span>${dat(V[0][0])}</span><span>${dat(V.at(-1)[0])}</span></div></div></div>`}
function eloLeben(){const k=$('#elk');if(!k)return;const V=eloVerlauf(),n=V.length-1,w=V.map(x=>x[1]),ticks=[...document.querySelectorAll('#ely span')].map(s=>+s.textContent),u=ticks[0],o=ticks.at(-1);let i=n;
 const zeige=(j,an)=>{i=Math.max(0,Math.min(n,j));const[t,e,hand]=V[i],d=i?e-V[i-1][1]:null,x=i/n*100,y=(o-e)/(o-u)*100,wann=new Date(t).toLocaleString('de',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}),was=hand?(i?'von Hand gesetzt':'Startwert'):vz(d);
  const p=k.querySelector('i'),l=k.querySelector('u');p.style.left=l.style.left=x+'%';p.style.top=y+'%';l.hidden=!an;$('#elt').innerHTML=an?`<b>${e}</b> <span class="m">${was} · ${wann}</span>`:`<b>${e}</b> <span class="m">jetzt · Bestwert ${Math.max(...w)}</span>`;k.setAttribute('aria-valuenow',i+1);k.setAttribute('aria-valuetext',`${wann}: Elo ${e}, ${was}`)};
 const bei=e=>{const r=k.getBoundingClientRect();zeige(Math.round((e.clientX-r.left)/r.width*n),true)};
 k.onpointerdown=e=>{try{k.setPointerCapture(e.pointerId)}catch(f){}bei(e)};k.onpointermove=bei;k.onpointerleave=e=>{if(e.pointerType==='mouse')zeige(n)};k.onblur=()=>zeige(n);
 k.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();zeige(i+d,true)}};zeige(n)}
// Güte eines Zugs wie bei Lichess: Verlust an Gewinnchance in Prozentpunkten
const chance=v=>100/(1+Math.exp(-.00368208*Math.max(-1000,Math.min(1000,v))));
const GUETE=[[15,'??','Patzer','Patzer','q3'],[10,'?','Fehler','Fehler','q2'],[5,'?!','Ungenauigkeit','Ungenauigkeiten','q1']];
// coach: den KI-Coach fragen, sobald die Partie geprüft ist
async function analyse(p,coach,start){const l=ernst=neu();spielfeld(true);nav('partie');scrollTo(0,0);B.seite(p.f);$('#zug').innerHTML='';
 const H=stellungen(p);
 const N=H.length-1,W=Array(N+1).fill(null),E=Array(N+1).fill(null),G=Array(N+1).fill(null),amZug=j=>H[j].fen.split(' ')[1],wer=j=>amZug(j-1)===p.f?'Du':'Maia';let fertig=0,akt=0,haupt=true,tot=false,hier=[H,0];
 tafel(`<div><p class="m s">${partieText(p)}</p><h2>${ausgang(p)} gegen Maia ${p.elo}</h2></div>${ANA_PARTIE}<p id="ank" class="sag"></p><div><button class="k" data-w="hier">Ab hier spielen</button></div><div id="bilanz"></div><div id="zuege"></div><div id="buch"></div><section id="coach" aria-live="off" hidden></section><div class="r"><button class="k an" data-w="fehler" disabled>Nächster Fehler</button><button class="k an" data-w="coach">KI-Coach</button><button class="k" data-w="aus">Zurück</button></div>`);
 $('#buch').innerHTML=buchKasten(H,p);$('#coach').insertAdjacentHTML('afterend','<div id="pgn"><div class="r"><button class="k" data-w="pgn">PGN kopieren</button><a class="k" href="https://lichess.org/paste" target="_blank" rel="noopener">Lichess öffnen</a><span class="s" role="status" id="pgs"></span></div><textarea id="pgt" class="kf" rows="5" readonly hidden aria-label="PGN der Partie"></textarea></div>');
 // Steht man auf einem eigenen Fehler, beginnt die Übung davor
 const abWo=()=>{const[w,i]=hier;return w[i]===H[i]&&G[i]&&wer(i)==='Du'?i-1:i},abKnopf=()=>{const b=T.querySelector('[data-w=hier]');if(!b)return;const j=abWo();b.textContent=j<hier[1]?'Vor dem Fehler weiterspielen':'Ab hier spielen';b.disabled=new Chess(hier[0][j].fen).game_over()};
 const kommentar=()=>{abKnopf();const j=akt,k=$('#ank');if(!k)return;if(!haupt){k.textContent='Du probierst eine eigene Variante. Tippe auf einen Zug der Partie, um zurückzukehren.';return}
  if(!j){k.textContent='Grundstellung. Gehe mit › durch die Partie.';return}
  const n=`<b>${nr(H[j-1].fen,H[j].san)}</b>`,q=G[j],b=E[j-1];if(W[j]==null||W[j-1]==null){k.innerHTML=`${n} ${tot?'wurde nicht geprüft.':'wird noch geprüft.'}`;return}
  k.innerHTML=q?`${n} (${wer(j)}): <b>${q[2]}</b>. Die Bewertung geht von ${wertText(W[j-1])} auf ${wertText(W[j])}. Besser war ${folge(H[j-1].fen,b.pv.slice(0,3))}.`:`${n} (${wer(j)}): ${b&&b.z===H[j].last?'bester Zug':'in Ordnung'}.`};
 const kurve=()=>{const k=$('#kurve');if(!k)return;const P=[];for(let j=0;j<=N&&W[j]!=null;j++)P.push([j/N*100,100-chance(W[j])]);const x=akt/N*100;
  k.innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Verlauf der Bewertung, oben ist gut für Weiß">${P.length>1?`<path d="M0 100L${P.map(a=>a.map(n=>n.toFixed(2)).join(' ')).join('L')}L${P.at(-1)[0]} 100Z" fill="#fff"/>`:''}<path d="M0 50H100" stroke="#8a72bd" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>${P.map(([a,b],j)=>G[j]&&wer(j)==='Du'?`<i class="${G[j][4]}" style="left:${a}%;top:${b}%"></i>`:'').join('')}<u style="left:${x}%"></u>`};
 const liste=()=>{const z=$('#zuege');if(!z)return;z.innerHTML=H.slice(1).map((h,k)=>{const j=k+1,q=G[j];return`${k%2?'':`<span>${k/2+1}.</span>`}<button data-j="${j}" class="${q?q[4]:''}${haupt&&j===akt?' an':''}" ${q?`title="${q[2]}"`:''}>${deSan(h.san)}${q?q[1]:''}</button>`}).join('')};
 let aw=null,eloSatz='Spielstärke wird gleich geschätzt …';
 const bilanz=()=>{const b=$('#bilanz');if(!b)return;const z=s=>GUETE.map(q=>{const n=G.filter((g,j)=>g===q&&wer(j)===s).length;return zahl(n,q[2],q[3])}).join(', ');
  b.innerHTML=tot?'<p>Stockfish konnte die Partie auf diesem Gerät nicht ganz prüfen. Durchgehen kannst du sie trotzdem.</p>':fertig<=N?`<p>Partie wird geprüft: ${fertig} von ${N+1} Stellungen</p>`:`${aw?auswertungHtml(D,aw,eloSatz):`<p><b>Du:</b> ${z('Du')}</p><p><b>Maia:</b> ${z('Maia')}</p>`}${fehlerAlle().some(i=>ST.f[i].p===p.t)?'<p class="m s">Deine gröbsten Patzer stehen unter „Partie“ als Aufgaben bereit.</p>':''}`;
  const f=T.querySelector('[data-w=fehler]');if(f)f.disabled=!G.some((g,j)=>g&&wer(j)==='Du')};
 const variante=(weg,i)=>{haupt=weg[i]===H[i];hier=[weg,i];if(haupt)akt=i;const ab=weg.findIndex((w,j)=>w!==H[j]);$('#zug').innerHTML=ab<0?'':`<span>Variante:</span>`+weg.slice(ab).map((w,j)=>`<button data-i="${ab+j}" class="${ab+j===i?'an':''}">${nr(weg[ab+j-1].fen,w.san,j===0)}</button>`).join('');$('#zug').insertAdjacentHTML('beforeend','<div id="dr"></div>');kommentar();kurve();liste()};
 // Der Coach braucht die Bewertungen. Ist die Prüfung noch nicht fertig, wartet er.
 // hier: Stellung auf dem Brett, damit Rückfragen sich darauf beziehen können
 const brettText=()=>{const[w,i]=hier,x=w[i],r=SF.merk.get(x.fen),ab=w.findIndex((y,j)=>y!==H[j]);return`${!i?'Grundstellung':ab<0?`nach ${nr(w[i-1].fen,x.san)} (Halbzug ${i} der Partie)`:`eigene Variante ${w.slice(ab,i+1).map((y,j)=>nr(w[ab+j-1].fen,y.san,!j)).join(' ')}`}. Stellung: ${x.fen}.${r?` Stockfish: ${wertText((x.fen.split(' ')[1]==='w'?1:-1)*r.v)}, beste Folge ${folge(x.fen,r.pv.slice(0,5))}.`:''}`};
 const D={id:p.t,p,H,W,E,G,wer,frage:m=>COACH.frage(D,m),brett:brettText,knopf:n=>H[n]&&+n?`<button data-j="${+n}">${nr(H[n-1].fen,H[n].san)}</button>`:'',hinweis:'Tippe auf einen Zug, um ihn am Brett zu sehen.'},lebt=()=>l===lauf,hin=()=>$('#coach').scrollIntoView({block:'start',behavior:'smooth'});let will=false;
 const coachStand=()=>{if(will&&!tot&&fertig<=N)$('#coach').innerHTML=`<h2>KI-Coach</h2><p>Stockfish prüft zuerst die Partie: ${fertig} von ${N+1} Stellungen. Danach antwortet der Coach.</p>`};
 const coachen=()=>{$('#coach').hidden=false;if(tot||fertig>N){will=false;COACH.frag(D,lebt)}else{will=true;coachStand()}};
 B.zeig(H[0].fen);const aus=probiere(l,H,null,{haupt:H,i:0,notiz:variante,ich:p.f});aus.los();bilanz();if(start)aus.haupt(Math.min(N,start));{const alt=COACH.lies(p.t);if(alt)COACH.zeig(D,alt);if(coach){if(!alt)coachen();hin()}}
 // Kurve: Tippen springt, waagerechtes Ziehen verschiebt den grünen Balken. Senkrecht wischen scrollt weiter die Seite.
 const kv=$('#kurve'),zug={x:null,an:false,war:false},stelle=e=>{const r=kv.getBoundingClientRect();return Math.round(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*N)};
 kv.onpointerdown=e=>{if(e.button||!e.isPrimary)return;zug.x=e.clientX;zug.an=zug.war=false;try{kv.setPointerCapture(e.pointerId)}catch(f){}};
 kv.onpointermove=e=>{if(zug.x==null||l!==lauf)return;if(!zug.an){if(Math.abs(e.clientX-zug.x)<4)return;zug.an=zug.war=true;kv.classList.add('zieht')}
  const j=stelle(e);if(j===akt&&haupt)return;aus.haupt(j,true);if(W[j]!=null){$('#anw').textContent=Math.abs(W[j])===3000?'Matt':wertText(W[j]);$('#anb').style.width=Math.max(3,Math.min(97,100/(1+Math.exp(-W[j]/250))))+'%'}$('#anl').textContent=''};
 kv.onpointerup=kv.onpointercancel=()=>{const an=zug.an;zug.x=null;zug.an=false;kv.classList.remove('zieht');if(an&&l===lauf)aus.haupt(akt)};
 T.onclick=e=>{const j=e.target.closest('[data-j]')?.dataset.j,w=e.target.closest('[data-w]')?.dataset.w,k=e.target.closest('#kurve');if(l!==lauf)return;
  const bu=e.target.closest('[data-buch]')?.dataset.buch;if(bu){aus.ende();return buchLos(bu,p.f,meineSysteme(p.f).includes(SYS[bu]))}if(w==='pgn'){kopiere(pgn(p,D),$('#pgs'),$('#pgt'));return}
  if(j){aus.haupt(+j);if(e.target.closest('#coach,#buch')&&innerWidth<=820)$('#bw').scrollIntoView({block:'start',behavior:'smooth'});return}if(k){if(!zug.war)aus.haupt(stelle(e));return}
  const kl=e.target.closest('[data-kl]')?.dataset.kl;if(kl&&aw){const[s,x]=kl.split(':'),S=aw.S[s==='i'?p.f:anders(p.f)],J=x==='v'?S.v:S.z[x];if(J.length)aus.haupt(J.find(j=>j>akt)||J[0]);if(innerWidth<=820)$('#bw').scrollIntoView({block:'start',behavior:'smooth'});return}
  if(w==='fehler'){const F=G.map((g,j)=>g&&wer(j)==='Du'?j:0).filter(Boolean);if(F.length)aus.haupt(F.find(j=>j>akt)||F[0])}
  if(w==='hier'){const j=abWo(),z=hier[0].slice(1,j+1).map(x=>x.last);aus.ende();return abHier(z,p.f,{zurueck:()=>analyse(p,false,j),zurueckText:'Zurück zur Analyse'})}
  if(w==='coach'){if($('#coach').hidden)coachen();hin()}if(w==='coachneu')coachen();else COACH.klick(w,D,lebt);
  if(w==='aus'){aus.ende();zeigPartie()}};
 const ok=await SF.pruefe(H.map(h=>h.fen),(j,r)=>{if(l!==lauf)return;werte(D,j,r);fertig=j+1;
   bilanz();coachStand();kurve();if(G[j]||j===N)liste();if(haupt&&(j===akt||j===akt-1))kommentar()},()=>l===lauf);
 if(ernst===l)ernst=0;if(ok&&fertig>N){ablegen(p,D);if(l===lauf){try{aw=auswertung(D)}catch(e){console.error(e)}const q=ST.m[p.t];if(aw&&aw.S[p.f].g!=null)merkeQ(p,Math.round(aw.S[p.f].g),q?.q?.[1]??null);if(p.q?.[1]!=null)eloSatz=eloText(p.q[1],p);bilanz()}}leise();
 if(l===lauf&&!ok){tot=true;bilanz();kommentar()}if(l===lauf&&will)coachen();
 if(l===lauf&&aw&&p.q&&p.q[1]==null){const e=await spielstaerke(D,p.f,p.s||0,()=>l===lauf,(i,n)=>{const k=$('#awe');if(k)k.textContent=`Spielstärke wird geschätzt: Zug ${i+1} von ${n}`});if(l!==lauf)return;if(e!=null)merkeQ(p,p.q[0],e);eloSatz=eloText(e,p);const k=$('#awe');if(k)k.innerHTML=eloSatz}}

// ---------- Ansehen ----------
function ansehen(s,f){const L=neu();spielfeld(true);nav('systeme');B.seite(f);let i=s.m.length;
 const zeigI=()=>{B.zeig(s.pos[i].fen,i?s.m[i-1][0]:null);$('#zug').innerHTML=s.m.map((m,j)=>`${j%2?'':`<span>${j/2+1}.</span>`}<button data-i="${j+1}" class="${j+1===i?'an':''}">${m[1]}</button>`).join('');if(i===s.m.length){B.pfeil(planPfeile(s));B.mark('key',planFelder(s))}const m=s.m[i-1],q=s.q?.[ST.p.elo];
  const v=ZUG[s.pos[i].k]?.[0],wv=v==null?'':(s.pos[i].fen.split(' ')[1]==='w'?v:-v);
  tafel(`${titel(s,f)}<div class="r"><button class="k" data-w="-" aria-label="Zug zurück" ${i?'':'disabled'}>Zurück</button><button class="k an" data-w="+" ${i<s.m.length?'':'disabled'}>Vor</button><button class="k los" data-w="l">Lernen</button><button class="k" data-w="m">Gegen Maia</button><button class="k" data-w="x">Schließen</button></div>${m?sag(`<b>${nr(s.pos[i-1].fen,s.san[i-1])}</b> ${m[2]?m[2]+'.':''}${m[3]?`<br>${m[3]}.`:''}${wv===''?'':`<br><span class="m s">Bewertung ${wv>0?'+':wv<0?'−':''}${(Math.abs(wv)/100).toFixed(1).replace('.',',')} (Plus ist gut für Weiß)</span>`}`):''}${i===s.m.length?`<p>${s.k.replace(/([^.!?])$/,'$1.')}${q?` Kommt bei Elo ${[1000,1500,2000][ST.p.elo]} in rund ${q<1?q.toFixed(1).replace('.',','):Math.round(q)}\u00a0% der Partien mit dieser Eröffnung vor (Schätzung).`:''}</p>${plaene(s)}${s.wis?`<p>${s.wis}</p>`:''}${s.fig?`<p><b>Weiß:</b> ${s.fig[0]}</p><p><b>Schwarz:</b> ${s.fig[1]}</p>`:''}${s.str?`<ul>${s.str.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}${s.fr?.length?`<div><h3>Prüfe dich</h3><ul>${s.fr.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:''}`:''}`);
  T.onclick=e=>{const w=e.target.closest('[data-w]')?.dataset.w;if(!w)return;if(w==='x')return zeigSysteme();if(w==='l')return starteLernen(s,f);if(w==='m')return abHier(s.m.slice(0,i).map(m=>m[0]),f,{zurueck:()=>ansehen(s,f),zurueckText:'Zurück zum System'});i=Math.max(0,Math.min(s.m.length,i+(w==='+'?1:-1)));zeigI()}};
 $('#zug').onclick=e=>{const b=e.target.closest('[data-i]');if(b&&L===lauf){i=+b.dataset.i;zeigI()}};taste=d=>{if(L===lauf){i=Math.max(0,Math.min(s.m.length,i+d));zeigI()}};zeigI()}
let taste=null;addEventListener('keydown',e=>{if(taste&&!e.target.closest?.('textarea,input,select')&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))taste(e.key==='ArrowRight'?1:-1)});

// ---------- Bereiche ----------
function spielfeld(an){$('#spiel').hidden=!an;LI.hidden=an;$('#zug').onclick=null;T.onclick=null;taste=null;BL.aus();CLAMP.weg()}
function nav(v){document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));$('#ort').textContent=[...document.querySelectorAll('nav a')].find(a=>a.hash==='#'+v)?.textContent||''}
const menue=auf=>{$('#nav').classList.toggle('auf',auf);$('#menu').setAttribute('aria-expanded',auf)};
$('#menu').onclick=()=>menue(!$('#nav').classList.contains('auf'));
addEventListener('pointerdown',e=>{if(!e.target.closest('header'))menue(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#nav').classList.contains('auf')){menue(false);$('#menu').focus()}});
const bereit=()=>reihe(aktiv().filter(([s,f])=>!gelernt(s,f)));
const heuteNeu=()=>Object.values(ST.g).filter(t=>tag(new Date(t))===tag()).length;
async function mitEnde(l,p,name){const vor=JSON.stringify(ST.l[tag()]?.[SP.dev]||[0,0]);await p;const a=JSON.parse(vor),b=ST.l[tag()]?.[SP.dev]||[0,0],r=b[0]-a[0],w=b[1]-a[1];B.pfeil();
 tafel(`<h1>${name}</h1><p>${zahl(r,'Antwort','Antworten')} gewusst, ${w} mit Fehler. ${w?'Was nicht saß, kommt früher wieder.':r?'Alles saß.':''}</p><div class="r"><button class="k los" data-w="ok">Zur Übersicht</button></div>`);await knopf(l);zeig()}
function starteLernen(s,f){const l=neu();spielfeld(true);nav('systeme');const a=s.o.id+':'+f,w=ST.p.a[a];if(!w)setz({a:{...ST.p.a,[a]:[s.id]}});else if(w!==1&&!w.includes(s.id))setz({a:{...ST.p.a,[a]:[...w,s.id]}});mitEnde(l,(async()=>{await lerne(l,s,f);const x=await auswahl(l,[s.o.id],3,new Set([s.id]));if(x.length){await aufgaben(l,x)}})(),s.n+' gelernt')}
async function training(l){const fae=faelligeListe().size;if(fae)await wiederhole(l);const n=bereit()[0];if(n&&heuteNeu()<ST.p.neu)await lerne(l,...n);
 const gel=aktiv().filter(([s,f])=>gelernt(s,f)).map(a=>a[0]);if(gel.length){const o=mische([...new Set(gel.map(s=>s.o.id))]).slice(0,3);const zahl_=ST.p.auf||20,ids=new Set(gel.map(s=>s.id)),neuOderFaellig=x=>faellig(x.id)||!ST.k[x.id];
  // Aufgaben (Anzahl einstellbar): zuerst aus den gelernten Systemen, dann der Rest des Repertoires samt Fallen, zuletzt schon Gelöstes
  const eins=(await auswahl(l,o,zahl_,ids)),x=eins.filter(neuOderFaellig);
  if(x.length<zahl_){const alle=mische([...new Set(aktiv().map(a=>a[0].o.id))]).slice(0,4);for(const y of [...await auswahl(l,alle,60),...eins])if(x.length<zahl_&&!x.includes(y))x.push(y)}
  await aufgaben(l,x)}}
function zeigHeute(){const l=neu();spielfeld(true);leise();const fae=faelligeListe().size,B_=bereit(),n=B_[0],akt=aktiv(),gel=akt.filter(([s,f])=>gelernt(s,f)),darf=n&&heuteNeu()<ST.p.neu;
 const bild=n?n[0]:gel.length?gel[Math.random()*gel.length|0][0]:null,bf=n?n[1]:'w';if(bild){B.seite(bf);B.zeig(bild.fen,bild.m.at(-1)[0]);B.pfeil(planPfeile(bild,bf));notation(bild.m,bild.m.length)}else{B.seite('w');B.zeig(new Chess().fen());notation([],0)}
 const rep=Object.keys(ST.p.a).map(a=>{const[o,f]=a.split(':');return`${OPS.find(x=>x.id===o)?.n} (${FA[f]})`}).join(', ');
 if(!akt.length){tafel(`<h1>Wähle dein Repertoire</h1><p>Such dir unter „Systeme“ eine Eröffnung oder ein fertiges Paket aus.</p><div class="r"><button class="k los" data-w="sys">Systeme öffnen</button></div>`)}
 else tafel(`<h1>Dein Training heute</h1><p id="sih" class="sag" hidden></p><div class="heute"><div><strong>${fae}</strong><span>${fae===1?'Zug ist':'Züge sind'} zur Wiederholung fällig</span></div><div><strong>${darf?1:0}</strong><span>${darf?`neues System: <b>${n[0].n}</b>`:n?'neue Systeme übrig für heute':'neue Systeme, du hast alle gelernt'}</span></div><div><strong>${gel.length}</strong><span>von ${zahl(akt.length,'System','Systemen')} gelernt</span></div></div>
 <div class="r">${fae||darf||gel.length?`<button class="k los" data-w="tr">Training starten</button>`:''}${fae?'<button class="k" data-w="wh">Nur wiederholen</button>':''}${n&&!darf?'<button class="k" data-w="mehr">Trotzdem ein neues System</button>':''}</div>
 <label class="w" for="ha" style="grid-template-columns:auto 90px;justify-content:start;align-items:center;gap:12px">Aufgaben pro Training<select id="ha">${[5,10,20,30].map(n=>`<option ${n===(ST.p.auf||20)?'selected':''}>${n}</option>`).join('')}</select></label>
 <p class="m">Repertoire: ${esc(rep)}. <a href="#systeme" style="color:var(--v)">Ändern</a></p>
 <p class="m s">So läuft es ab: erst fällige Züge aus dem Kopf, dann ein neues System mit Plan und Weg, zum Schluss Aufgaben mit typischen Fehlern.</p>`);
 SI.hinweis();T.onclick=e=>{const w=e.target.closest('[data-w]')?.dataset.w;if(!w)return;if(w==='sys')return location.hash='#systeme';const l=neu();mitEnde(l,w==='tr'?training(l):w==='wh'?wiederhole(l):lerne(l,...n),'Geschafft für jetzt')}}
const PAKETE=[['Ruhig und fest','Wenig auswendig, sicher stehen. Londoner System, Caro-Kann, Slawisch.',{'londoner-system:w':1,'caro-kann:b':1,'damengambit:b':['damengambit/slawisch','damengambit/halbslawisch-meraner']}],
['Klassisch und aktiv','Schnell entwickeln und rochieren. Italienisch mit beiden Farben, Spanisch, Schottisch, Abgelehntes Damengambit.',{'italienisch:w':1,'italienisch:b':['italienisch/giuoco-pianissimo'],'spanisch:b':['spanisch/steinitz-verteidigung'],'schottisch:b':['schottisch/klassisch-mit-lc5'],'damengambit:b':['damengambit/abgelehntes-damengambit','damengambit/abtauschvariante']}],
['Zentrum und Struktur','Kampf um die Mitte, lange Pläne. Damengambit, Französisch, Nimzo-Indisch.',{'damengambit:w':1,'franzoesisch:b':1,'nimzo-indisch:b':1}],
['Scharf und kämpferisch','Angriff und Risiko. Wiener Partie, Sizilianisch, Königsindisch.',{'wiener-partie:w':1,'sizilianisch:b':1,'koenigsindisch:b':1}]];
function zeigSysteme(){neu();spielfeld(false);const offen=new Set([...document.querySelectorAll('#ops details[open]')].map(d=>d.dataset.o)),gleich=a=>JSON.stringify(Object.entries(a).sort())===JSON.stringify(Object.entries(ST.p.a).sort());
 LI.innerHTML=`<h1>Systeme</h1><section style="display:grid;gap:10px"><h2>Fertige Pakete</h2><div class="pak">${PAKETE.map((p,i)=>`<button data-pak="${i}" aria-pressed="${gleich(p[2])}"><b>${p[0]}</b><span class="m s">${p[1]}</span></button>`).join('')}</div></section>
 <section id="ops"><h2 style="margin-bottom:8px">Alle 25 Eröffnungen</h2><p class="m s" style="margin-bottom:10px">Schalte ein, womit du üben willst. Bei Weiß oder Schwarz wählst du die Farbe, die du spielst.</p>${OPS.map(o=>{const f=ST.p.a[o.id+':w']?'w':ST.p.a[o.id+':b']?'b':o.c;return`<details data-o="${o.id}" ${offen.has(o.id)?'open':''}><summary><span><b>${o.n}</b><br><span class="m s">${zahl(o.sys.length,'System','Systeme')} · ${FA[o.c]} wählt diese Eröffnung</span></span><span class="r">${['w','b'].map(g=>`<button class="k ${ST.p.a[o.id+':'+g]?'an':''}" aria-pressed="${!!ST.p.a[o.id+':'+g]}" data-op="${o.id}:${g}">${FA[g]}</button>`).join('')}</span></summary><p style="margin:2px 0 10px">${o.idee}</p>${['w','b'].filter(g=>ST.p.a[o.id+':'+g]||g===f&&!ST.p.a[o.id+':w']&&!ST.p.a[o.id+':b']).map(g=>{const a=ST.p.a[o.id+':'+g];return`<p class="m s">Du spielst ${FA[g]}</p>`+o.sys.map(s=>`<div class="sy"><input type="checkbox" id="c-${s.id.replace('/','-')}-${g}" aria-label="${s.n} üben" data-sy="${s.id}:${g}" ${a===1||a?.includes?.(s.id)?'checked':''}><div><b>${s.n}</b> <span class="m s">${s.lab}${s.h?'':' · Nebenvariante'}</span><div class="bal" style="margin-top:4px" role="img" aria-label="${Math.round(sicher(s,g)*100)} % gefestigt"><i style="width:${sicher(s,g)*100}%"></i></div></div><div class="r"><button class="k" data-see="${s.id}:${g}">Ansehen</button><button class="k an" data-lern="${s.id}:${g}">${gelernt(s,g)?'Üben':'Lernen'}</button></div></div>`).join('')}).join('')}</details>`}).join('')}</section>`}
LI.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(b.id==='vor1'){const y=scrollY;setz({vor:(ST.p.vor||0)+1});zeigEinstellungen();scrollTo(0,y);$('#vor1').focus({preventScroll:true});return}
 if(b.id==='ueb1'){const t=SP.code(),s=m=>$('#uebs').textContent=m;(async()=>{try{await navigator.clipboard.writeText(t);s('Kopiert.')}catch(e){const f=$('#uebt');f.value=t;f.select();s('Kopieren ist hier gesperrt. Der Text steht im Feld, bitte von Hand kopieren.')}})();return}
 if(b.id==='ueb2'){const n=SP.lies($('#uebt').value);if(n===false){$('#uebs').textContent='Das ist kein gültiger Stand. Bitte den ganzen Text einfügen.';return}zeigEinstellungen();$('#uebs').textContent=`Übernommen: ${zahl(n,'Karte','Karten')}.`;$('#ueb').scrollIntoView({block:'center'});return}
 if(b.id==='kiok'){const k=$('#kik').value.trim(),s=m=>$('#kist').textContent=m;if(!/^sk-ant-[\w-]{20,}$/.test(k))return s('Das sieht nicht nach einem Claude-Schlüssel aus. Er beginnt mit sk-ant-.');if(!COACH.schluessel(k))return s('Dieser Browser erlaubt das Speichern nicht.');zeigEinstellungen();$('#kis').scrollIntoView({block:'center'});return}
 if(b.id==='kiweg'){COACH.schluessel('');zeigEinstellungen();$('#kis').scrollIntoView({block:'center'});return}
 if(b.id==='weg1'){b.hidden=true;$('#weg2').hidden=false;$('#wegnein').focus();$('#weg2').scrollIntoView({block:'nearest'});return}
 if(b.id==='wegnein'){$('#weg2').hidden=true;$('#weg1').hidden=false;$('#weg1').focus();return}
 if(b.id==='wegja'){SP.loeschen();zeigEinstellungen();$('#weg').insertAdjacentHTML('beforeend','<p role="status">Der Fortschritt ist gelöscht.</p>');$('#weg').scrollIntoView({block:'center'});return}
 if(d.pak){setz({a:JSON.parse(JSON.stringify(PAKETE[d.pak][2]))});zeigSysteme()}
 else if(d.op){e.preventDefault();const a={...ST.p.a};a[d.op]?delete a[d.op]:a[d.op]=1;setz({a});zeigSysteme();document.querySelector(`[data-op="${d.op}"]`)?.focus()}
 else if(d.see||d.lern){const[i,f]=(d.see||d.lern).split(':');d.see?ansehen(SYS[i],f):starteLernen(SYS[i],f);scrollTo(0,0)}
 else if(d.karte){const[i,f,n]=d.karte.split(':'),l=neu(),s=SYS[i];spielfeld(true);scrollTo(0,0);mitEnde(l,linie(l,s,f,{art:'frag',kopf:`<p class="m s">Schwachstelle · ${s.o.n} · ${s.n}</p>`,werten:true,nur:new Set([+n])}),'Erledigt')}});
T.addEventListener('change',e=>{if(e.target.id==='at2'){setz({ani:+e.target.value});const k=T.querySelector('[data-w=weg]');if(k)k.textContent=ani()?'Nochmal zeigen':'Weg zeigen';return}if(e.target.id==='ha'||e.target.id==='ab')setz({auf:+e.target.value});if(e.target.id==='mu')setz({uhr:+e.target.value});if(e.target.id==='mg')setz({mg:+e.target.value});if(e.target.id==='mw')setz({warn:e.target.checked?1:0})});
LI.addEventListener('change',e=>{const d=e.target.dataset;if(d.sy){const[i,f]=d.sy.split(':'),s=SYS[i],k=s.o.id+':'+f,a={...ST.p.a};let w=a[k]===1?s.o.sys.map(x=>x.id):[...(a[k]||[])];w=e.target.checked?[...w,i]:w.filter(x=>x!==i);if(!w.length)delete a[k];else a[k]=w.length===s.o.sys.length?1:w;setz({a});const id=e.target.id;zeigSysteme();document.getElementById(id)?.focus()}
 else if(e.target.id==='sm'){const v=Math.round(+e.target.value);if(v){const me=Math.min(MAIA_BIS,Math.max(MAIA_VON,v));if(me!==meineElo())setz({me,eh:eloMisch(eloVerlauf(),[[Date.now(),me,1]])})}e.target.value=meineElo()}
 else if(d.set){setz({[d.set]:+e.target.value})}});
function zeigAufgaben(){neu();spielfeld(true);const akt=[...new Set(aktiv().map(a=>a[0].o.id))],o=OPS.find(o=>o.id===akt[0])||OPS[0];B.seite(o.c);B.zeig(o.bild.fen);B.pfeil([...o.bild.a[0].map(a=>[a.slice(1),'w']),...o.bild.a[1].map(a=>[a.slice(1),'b'])]);B.mark('key',o.bild.f);$('#zug').innerHTML='';
 tafel(`<h1>Aufgaben</h1><p>Rund 2.800 Stellungen aus dem Heft und 85 Fallen: den Zug finden, Fehler bestrafen, entscheiden, verbessern. Was du falsch löst, kommt wieder.</p><section class="lern"><h3>Fehler oder Buch?</h3><p>Erkenne selbst, ob der Gegner einen Fehler gemacht hat, und bestrafe ihn.</p><div class="r"><button class="k an" data-w="fb">Öffnen</button></div></section><label class="w" for="aw">Eröffnung<select id="aw">${akt.length?'<option value="*">Mein Repertoire</option>':''}${fehlerAlle().length?`<option value="!">Eigene Fehler aus Partien (${fehlerAlle().length})</option>`:''}${OPS.map(o=>`<option value="${o.id}">${o.n}</option>`).join('')}</select></label><label class="w" for="at">Art<select id="at"><option value="*">Gemischt</option>${Object.entries(ART).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><label class="w" for="ab">Anzahl<select id="ab">${[5,10,20,30].map(n=>`<option ${n===(ST.p.auf||20)?'selected':''}>${n}</option>`).join('')}</select></label><div class="r"><button class="k los" data-w="ok">Aufgaben starten</button></div>`);
 T.onclick=e=>{if(!e.target.closest('[data-w]'))return;if(e.target.closest('[data-w=fb]'))return fbStart();const w=$('#aw').value,t=$('#at').value,l=neu();T.onclick=null;if(w==='!')return mitEnde(l,fehlerUeben(l,fehlerListe(ST.p.auf||20)),'Eigene Fehler geübt');const ops=w==='*'?mische(akt).slice(0,4):[w];mitEnde(l,(async()=>{let x=await auswahl(l,ops,t==='*'?ST.p.auf||20:1e4);if(t!=='*')x=x.filter(y=>y.t===t).slice(0,ST.p.auf||20);await aufgaben(l,x)})(),'Aufgaben geschafft')}}
function zeigPartie(){neu();spielfeld(true);const ks=Object.keys(ST.p.a),f=ks[0]?.slice(-1)||'w';B.seite(f);B.zeig(new Chess().fen());$('#zug').innerHTML='';
 tafel(`<h1>Partie</h1><section class="pa"><h2>Gegen Maia</h2><p>Maia spielt wie ein Mensch der gewählten Stärke, auch mit dessen Fehlern.</p><label class="w" for="mg">Stärke<select id="mg"><option value="0">Passend zu mir: ${meineElo()} ± 40, zählt für meine Elo</option>${[...Array((MAIA_BIS-MAIA_VON)/100+1)].map((_,i)=>MAIA_VON+i*100).map(e=>`<option value="${e}" ${e===ST.p.mg?'selected':''}>Elo ${e}</option>`).join('')}</select></label><label class="w" for="mf">Deine Farbe<select id="mf"><option value="">Zufällig</option><option value="w">Weiß</option><option value="b">Schwarz</option></select></label><label class="w" for="mu">Schachuhr<select id="mu">${UHREN.map(([,,n],i)=>`<option value="${i}" ${i===(ST.p.uhr||0)?'selected':''}>${n}</option>`).join('')}</select></label><label class="ck" for="mw"><input type="checkbox" id="mw" ${ST.p.warn===0?'':'checked'}><span><b>Vor Patzern warnen</b><br><span class="m s">Nur in Partien, die nicht für deine Elo zählen</span></span></label><div class="r"><button class="k los" data-w="maia">Gegen Maia spielen</button></div><p class="m s">Deine Elo: <b>${meineElo()}</b> nach ${zahl(ST.p.mn||0,'gewerteter Partie','gewerteten Partien')}. Unter „Einstellungen“ kannst du sie ändern.</p>${eloGraf()}<div id="lern" class="lern">${lernKasten()}</div>${eroeffnungsKasten()}${historie()}</section><section class="pa"><h2>Partie aus dem Kopf</h2><p>Der Gegner spielt die Systeme deines Repertoires, die häufigen öfter. Manchmal macht er einen typischen Fehler. Nach den Buchzügen kannst du gegen den Computer weiterspielen.</p>${ks.length?`<label class="w" for="pw">Eröffnung<select id="pw"><option value="">Zufällig</option>${ks.map(k=>`<option value="${k}">${OPS.find(o=>o.id===k.slice(0,-2))?.n} mit ${FA[k.slice(-1)]}</option>`).join('')}</select></label><label class="w" for="pk">Computer danach<select id="pk">${[...KRAFT.map(k=>k[0]),'Maia, Stärke wie oben'].map((k,i)=>`<option value="${i}" ${i===ST.p.kraft?'selected':''}>${k}</option>`).join('')}</select></label><div class="r"><button class="k los" data-w="ok">Partie starten</button></div>`:'<div class="r"><button class="k los" data-w="sys">Erst Systeme wählen</button></div>'}</section>`);
 eloLeben();leise();
 T.onclick=e=>{const w=e.target.closest('[data-w]')?.dataset.w;if(!w)return;if(w==='sys')return location.hash='#systeme';if(/^h\d+$/.test(w))return ST.m[w.slice(1)]&&analyse(ST.m[w.slice(1)]);if(w==='eigene')return eigeneUeben();if(w==='muster')return muster();if(w==='vorteil')return vorteilSpielen();if(w==='bilanz')return bilanzSeite();if(w==='luecken')return lueckenSeite();if(+$('#mg').value!==(ST.p.mg||0))setz({mg:+$('#mg').value});if(w==='maia'){const f=$('#mf').value;T.onclick=null;return gegenMaia(f)}const p=$('#pw').value;if(+$('#pk').value!==ST.p.kraft)setz({kraft:+$('#pk').value});T.onclick=null;partie(neu(),p)}}
function zeigStatistik(){neu();spielfeld(false);const h=tag(),akt=aktiv(),K=new Map();for(const[s,f]of akt)eigene(s,f).forEach(i=>K.has(s.kid[i])||K.set(s.kid[i],[s,f,i]));const da=[...K.keys()].filter(k=>ST.k[k]),fest=da.filter(k=>ST.k[k][1]>=21).length;
 const tage=[...Array(7)].map((_,i)=>da.filter(k=>i?ST.k[k][0]===h+i:ST.k[k][0]<=h).length),mx=Math.max(1,...tage),wt=i=>i?new Date(Date.now()+i*864e5).toLocaleDateString('de',{weekday:'short'}):'heute';
 const sw=da.filter(k=>ST.k[k][4]).sort((a,b)=>ST.k[b][4]-ST.k[a][4]||ST.k[a][1]-ST.k[b][1]).slice(0,8);
 const l7=[0,0];for(let i=0;i<7;i++)for(const g of Object.values(ST.l[h-i]||{})){l7[0]+=g[0];l7[1]+=g[1]}
 LI.innerHTML=`<h1>Statistik</h1><div class="zahl"><div><strong>${da.length}</strong><span>von ${K.size} Zügen schon geübt</span></div><div><strong>${fest}</strong><span>davon fest (Abstand ab 3 Wochen)</span></div><div><strong>${l7[0]+l7[1]?Math.round(l7[0]/(l7[0]+l7[1])*100)+' %':'–'}</strong><span>gewusst in den letzten 7 Tagen</span></div></div>
 <div class="st"><section><h2>Fällige Züge in den nächsten Tagen</h2><div class="vor" style="margin-top:10px">${tage.map((n,i)=>`<div>${n}<i style="height:${n/mx*70}%"></i>${wt(i)}</div>`).join('')}</div></section>
 <section><h2>Schwachstellen</h2>${sw.length?sw.map(k=>{const[s,f,i]=K.get(k);return`<div class="zl"><span><b>${nr(s.pos[i].fen,s.san[i])}</b> <span class="m s">${s.o.n}, ${s.n} · ${zahl(ST.k[k][4],'Fehler','Fehler')}</span></span><button class="k" data-karte="${s.id}:${f}:${i}">Üben</button></div>`}).join(''):'<p class="m">Noch keine. Hier erscheinen die Züge, die dir am häufigsten entfallen.</p>'}</section>
 <section><h2>Systeme im Repertoire</h2>${reihe(akt).slice(0,60).map(([s,f])=>`<div class="zl"><span><b>${s.n}</b> <span class="m s">${s.o.n}, ${FA[f]}</span></span><span style="text-align:right">${Math.round(sicher(s,f)*100)} %</span><div class="bal"><i style="width:${sicher(s,f)*100}%"></i></div></div>`).join('')||'<p class="m">Noch nichts ausgewählt.</p>'}</section></div>`}
function zeigEinstellungen(){neu();spielfeld(false);
 LI.innerHTML=`<h1>Einstellungen</h1><div class="st"><section style="display:grid;gap:14px;align-content:start"><h2>Training</h2><label class="w" for="sn">Neue Systeme pro Tag<select id="sn" data-set="neu">${[0,1,2,3,5].map(n=>`<option ${n===ST.p.neu?'selected':''}>${n}</option>`).join('')}</select></label><label class="w" for="sz">Weg zur Aufgabe zeigen, Dauer pro Zug<select id="sz" data-set="ani">${tempoWahl()}</select></label><div id="vor" style="display:grid;gap:6px;justify-items:start"><h3>Einen Tag überspringen</h3><p class="m s" role="status">${ST.p.vor?`Du hast bisher ${zahl(ST.p.vor,'Tag','Tage')} übersprungen. Der Trainer rechnet mit dem ${new Date(jetzt()).toLocaleDateString('de',{day:'numeric',month:'long'})}. `:''}Tut so, als wäre schon morgen: Fälliges und neue Systeme kommen früher. Lässt sich nicht zurücknehmen.</p><button class="k" id="vor1">Einen Tag weiter</button></div></section>
 <section style="display:grid;gap:14px;align-content:start"><h2>Gegner</h2><label class="w" for="se">Stärke deiner Gegner<select id="se" data-set="elo">${[1000,1500,2000].map((e,i)=>`<option value="${i}" ${i===ST.p.elo?'selected':''}>Lichess-Elo ${e}</option>`).join('')}</select></label><p class="m s">Danach richtet sich, welche Systeme du zuerst lernst und was der Gegner in der Partie spielt.</p><label class="w" for="sm">Deine Elo gegen Maia<input id="sm" type="number" inputmode="numeric" min="300" max="2600" step="1" value="${meineElo()}"></label></section>
 ${window.claude?'':`<section id="kis" style="display:grid;gap:14px;align-content:start"><h2>KI-Coach</h2>${COACH.schluessel()?`<p role="status"><b>Schlüssel hinterlegt</b> (endet auf ${esc(COACH.schluessel().slice(-4))}). Der Coach antwortet direkt nach der Partie.</p><div class="r"><button class="k" id="kiweg">Schlüssel entfernen</button></div>`:`<p class="m s">Mit einem eigenen Schlüssel für die Claude-API antwortet der Coach direkt auf dieser Seite. Ohne Schlüssel kopierst du die Frage und fügst sie in Claude ein.</p><label class="w" for="kik">API-Schlüssel<input id="kik" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="sk-ant-…"></label><div class="r"><button class="k an" id="kiok">Schlüssel speichern</button><a class="k" href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener">Schlüssel anlegen</a></div><p class="s" role="status" id="kist"></p>`}<p class="m s">Jede Analyse kostet dein API-Guthaben ein paar Cent. Der Schlüssel bleibt in diesem Browser und geht nur an Anthropic. Wer Zugriff auf diesen Browser hat, kann ihn auslesen: Nimm einen eigenen Schlüssel nur für den Trainer und setze in der Console ein niedriges Limit.</p></section>`}
 <section id="si" style="display:grid;gap:14px;align-content:start">${SI.kasten()}</section>
 <section style="display:grid;gap:14px;align-content:start"><h2>Lernstand</h2><div id="ueb" style="display:grid;gap:10px"><h3>Stand übertragen</h3><p class="m s">Kopiere deinen Lernstand als Text und füge ihn auf einem anderen Gerät oder unter einer anderen Adresse wieder ein. Vorhandenes bleibt erhalten, der neuere Eintrag zählt.</p><div class="r"><button class="k" id="ueb1">Stand kopieren</button></div><textarea id="uebt" rows="3" aria-label="Kopierter Stand" placeholder="Kopierten Stand hier einfügen" autocomplete="off" spellcheck="false" style="width:100%;font:inherit;font-size:16px;padding:10px;border:2px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink)"></textarea><div class="r"><button class="k" id="ueb2">Stand einfügen</button><span role="status" id="uebs" class="s"></span></div></div><div id="weg" style="display:grid;gap:10px;justify-items:start"><button class="k" id="weg1" style="color:var(--weh);border-color:var(--weh)">Fortschritt löschen</button><div class="sag nein" id="weg2" hidden><p><b>Wirklich den ganzen Fortschritt löschen?</b> Gelernte Systeme, Wiederholungen und Schwachstellen sind dann auf allen Geräten weg. Das lässt sich nicht rückgängig machen. Repertoire und Einstellungen bleiben.</p><div class="r" style="margin-top:10px"><button class="k" id="wegnein">Abbrechen</button><button class="k" id="wegja" style="background:var(--weh);border-color:var(--weh);color:var(--auf)">Ja, alles löschen</button></div></div></div></section></div>`}
function zeig(){const h=location.hash.slice(1),v=h==='stand'?'statistik':h,F={systeme:zeigSysteme,aufgaben:zeigAufgaben,partie:zeigPartie,clamp:zeigClamp,statistik:zeigStatistik,einstellungen:zeigEinstellungen};nav(F[v]?v:'heute');(F[v]||zeigHeute)()}
addEventListener('hashchange',()=>{zeig();scrollTo(0,0)});
document.querySelector('nav').addEventListener('click',e=>{const a=e.target.closest('a');if(a)menue(false);if(a&&a.hash===location.hash)zeig()});
let ruhig=()=>ernst!==lauf&&!/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)&&!B.frei&&(T.onclick===null||/Training heute|Repertoire|Statistik|Einstellungen|Systeme/.test((LI.hidden?T:LI).querySelector('h1')?.textContent||''));
(async()=>{try{[OPS,ZUG]=await Promise.all([lade('systeme.json'),lade('zuege.json')])}catch(e){tafel('<h1>Das hat nicht geklappt</h1><p>Die Systeme konnten nicht geladen werden. Bitte lade die Seite neu.</p>');return}
 vorbereiten();for(const o of OPS)for(const s of o.sys){const c=new Chess();s.san=s.m.map(m=>zieh(c,m[0]).san)}
 SP.start(()=>{if(ruhig())zeig()});zeig();setTimeout(()=>SF.start(),300)})();
