// KI-Coach: Claude erklärt eine geprüfte Partie. Innerhalb von Claude antwortet er direkt auf der Seite,
// überall sonst gibt es die fertige Frage zum Kopieren. Bewertungen und Varianten kommen immer von Stockfish.
const COACH={
 ki:(async()=>{try{return await window.claude?.use?.('sample')||null}catch(e){return null}})(),
 // Antworten liegen nur auf diesem Gerät, für die Partien aus der Liste „Letzte Partien“
 alle(){try{return JSON.parse(localStorage.getItem('et-coach')||'{}')||{}}catch(e){return{}}},
 merke(t,text){try{const a=COACH.alle(),da=new Set((ST.p.mh||[]).map(p=>String(p.t))),n={};for(const k in a)if(da.has(k))n[k]=a[k];n[t]=text;localStorage.setItem('et-coach',JSON.stringify(n))}catch(e){}},
 // Wie weit folgt die Partie dem Buch? Zugumstellungen zählen mit.
 buch(H){const K=H.map(h=>schluessel(new Chess(h.fen)));let j=0,T=[];
  for(const o of OPS)for(const s of o.sys)for(let i=K.length-1;i>=Math.max(j,1);i--){const q=s.pos.findIndex(p=>p.k===K[i]);if(q<0)continue;if(i>j){j=i;T=[]}T.push([s,q]);break}
  return{j,T}},
 // d: p Partie, H Stellungen, W Werte aus Sicht von Weiß, E Stockfish-Ergebnisse, G Güte, wer(j)
 frage(d,marken){const{p,H,W,E,G,wer}=d,zug=j=>nr(H[j-1].fen,H[j].san),{j,T}=COACH.buch(H),Z=[];
  for(let k=1;k<H.length;k++){const g=G[k],b=E[k-1],a=E[k];Z.push(`${k} | ${zug(k)} | ${wer(k)} | ${W[k]==null?'?':Math.abs(W[k])===3000?'Matt':wertText(W[k])}${g?` | ${g[2]}${b?`, besser war ${folge(H[k-1].fen,b.pv.slice(0,4))}`:''}${a?`, darauf stark: ${folge(H[k].fen,a.pv.slice(0,3))}`:''} | Stellung davor: ${H[k-1].fen}`:''}`)}
  let bu='Die Partie folgt keinem System aus dem Trainer.';
  if(j){const namen=[...new Set(T.map(([s])=>`${s.o.n}: ${s.n}`))],weiter=[...new Set(T.map(([s,q])=>s.m[q]?.[1]).filter(Boolean))];
   bu=`Bis Halbzug ${j} (${zug(j)}) steht die Partie im Buch des Trainers. ${namen.length>6?`Eröffnungen: ${[...new Set(T.map(([s])=>s.o.n))].slice(0,8).join(', ')}.`:`Systeme: ${namen.join('; ')}.`}${weiter.length&&H[j+1]?` Buchzüge an dieser Stelle: ${weiter.slice(0,6).join(', ')}. Gespielt wurde ${deSan(H[j+1].san)} (${wer(j+1)}).`:''}`;
   if(namen.length===1){const s=T[0][0];bu+=` Idee des Systems: ${s.k}`;if(s.h)bu+=` Plan Weiß: ${s.W.t} (${s.W.x.join('; ')}). Plan Schwarz: ${s.S.t} (${s.S.x.join('; ')}).`}}
  return`Du bist mein Schachcoach. Werte meine Partie gegen Maia aus, eine KI, die wie ein Mensch der angegebenen Stärke spielt. Schreib auf Deutsch, sprich mich mit „du“ an, freundlich, ehrlich und konkret. Ich habe etwa Elo ${meineElo()}: Passe Sprache und Tiefe daran an.

PARTIE
Ich spiele ${FA[p.f]}, Maia (Elo ${p.elo}) spielt ${FA[anders(p.f)]}. Ergebnis für mich: ${ausgang(p)}.
Eröffnung: ${bu}

ZÜGE, geprüft von Stockfish (Halbzug | Zug | wer | Bewertung nach dem Zug in Bauern, Plus ist gut für Weiß, M = Matt | Anmerkung)
Figuren: S Springer, L Läufer, T Turm, D Dame, K König.
${Z.join('\n')}

REGELN
- Bewertungen und Varianten nimmst du nur aus den Daten oben. Erfinde keine Varianten. Behaupte über Figuren und Felder nur, was sich aus Zügen und Stellungen sicher ergibt. Ein „?“ heißt: nicht geprüft.
- Erkläre das Warum hinter den Zügen: Drohung, Plan, übersehene Figur. Zähle nicht nur Zahlen auf.
${marken?'- Nennst du einen gespielten Zug der Partie, schreib statt des Zugs nur seine Halbzugnummer in doppelten eckigen Klammern, zum Beispiel [[12]]. Die Seite macht daraus einen Knopf mit dem Zug. Andere Züge schreibst du normal.\n':'- Nenne Züge immer mit Zugnummer, zum Beispiel 12. Sf3 oder 12… Sf6.\n'}- Höchstens 350 Wörter. Kein Vorspann, keine Tabellen.

AUFBAU, mit genau diesen Überschriften
## Kurz gesagt
Zwei Sätze: Woran lag das Ergebnis?
## Das war gut
Ein oder zwei konkrete Dinge.
## Entscheidende Momente
Höchstens drei, die wichtigsten für mich. Jeweils: Was war das Problem, was war besser und woran hätte ich es erkannt?
## Eröffnung
Wo endete das Buch, war das schlimm, was merke ich mir?
## Dein Training
Eine Gewohnheit für die nächste Partie und eine Übung dazu.`},
 // Kleiner Umfang an Markdown; alles wird zuerst entschärft
 html(t,H){const im=s=>s.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\[\[(\d+)\]\]/g,(a,n)=>H[n]&&+n?`<button data-j="${+n}">${nr(H[n-1].fen,H[n].san)}</button>`:'').replace(/\[\[?\d*\]?$/,'');
  let h='',li='';const zu=()=>{if(li)h+=`</${li}>`;li=''};
  for(const z of esc(t).split('\n')){const s=z.trim();let m;if(!s){continue}if(m=s.match(/^#+\s*(.*)/)){zu();h+=`<h3>${im(m[1])}</h3>`}else if(m=s.match(/^([-*•]|\d+\.)\s+(.*)/)){const a=/\d/.test(m[1])?'ol':'ul';if(li!==a){zu();h+=`<${a}>`;li=a}h+=`<li>${im(m[2])}</li>`}else{zu();h+=`<p>${im(s)}</p>`}}zu();return h},
 // Zeichnet in #coach. lebt(): Ist die Analyse noch offen?
 zeig(d,text){const c=$('#coach');if(!c)return;c.hidden=false;c.innerHTML=`<h2>KI-Coach</h2><div class="ct">${COACH.html(text,d.H)}</div><p class="m s">Von Claude geschrieben, Bewertungen von Stockfish. Tippe auf einen Zug, um ihn am Brett zu sehen.</p><div class="r"><button class="k" data-w="coachneu">Neu fragen</button></div>`},
 async frag(d,lebt){const c=$('#coach');if(!c||COACH.an===d)return;COACH.an=d;c.hidden=false;const kopf='<h2>KI-Coach</h2>';
  try{c.innerHTML=`${kopf}<p role="status">Der Coach liest die Partie …</p>`;const ki=await Promise.race([COACH.ki,warte(8000)]);if(!lebt())return;
   if(!ki)return COACH.kopie(d);
   const stop=new AbortController();let r,da=false;
   try{r=await ki(COACH.frage(d,true),{signal:stop.signal,modelTier:'default',onText:({text})=>{if(!lebt())return stop.abort();if(!text||/^Thinking/.test(text))return;c.innerHTML=`${kopf}<div class="ct">${COACH.html(text,d.H)}</div><p class="m s">Der Coach schreibt …</p>`;if(!da){da=true;COACH.hin()}}})}
   catch(e){if(!lebt())return;if(e?.code==='not_granted')return COACH.kopie(d,'Claude darf auf dieser Seite gerade nicht antworten.');
    c.innerHTML=`${kopf}${sag(e?.code==='rate_limited'?'Dein Claude-Kontingent ist gerade ausgeschöpft. Versuch es später noch einmal.':'Der Coach hat nicht geantwortet.','nein')}<div class="r"><button class="k an" data-w="coachneu">Nochmal versuchen</button></div>`;return}
   if(!lebt())return;const t=(r.text||'').trim();if(!t){c.innerHTML=`${kopf}${sag('Der Coach hat nicht geantwortet.','nein')}<div class="r"><button class="k an" data-w="coachneu">Nochmal versuchen</button></div>`;return}
   if(!r.truncated)COACH.merke(d.p.t,t);COACH.zeig(d,t);if(r.truncated)c.querySelector('.ct').insertAdjacentHTML('beforeend','<p class="m">Die Antwort wurde hier abgeschnitten.</p>')}
  finally{if(COACH.an===d)COACH.an=null}},
 // Holt die Antwort an den oberen Rand, wenn der Coach gerade zu sehen ist
 hin(){const c=$('#coach'),y=c.getBoundingClientRect().top;if(y>0&&y<innerHeight)c.scrollIntoView({block:'start',behavior:'smooth'})},
 // Ohne Claude auf der Seite: Frage kopieren und in Claude einfügen
 kopie(d,grund=''){const c=$('#coach');c.innerHTML=`<h2>KI-Coach</h2><p>${grund?grund+' ':''}Die Frage an den Coach ist fertig, mit allen Zügen und Bewertungen. Kopiere sie und füge sie in Claude ein.</p><div class="r"><button class="k an" data-w="coachkopie">Frage kopieren</button><a class="k" href="https://claude.ai/new" target="_blank" rel="noopener">Claude öffnen</a></div><p class="s" role="status" id="cks"></p><textarea id="ckt" rows="5" readonly hidden aria-label="Frage an den Coach"></textarea>`;COACH.hin()},
 async kopiere(d){const t=COACH.frage(d,false);try{await navigator.clipboard.writeText(t);$('#cks').textContent='Kopiert. Jetzt Claude öffnen und einfügen.'}catch(e){const f=$('#ckt');f.hidden=false;f.value=t;f.select();$('#cks').textContent='Kopieren ist hier gesperrt. Der Text steht im Feld, bitte von Hand kopieren.'}}};
