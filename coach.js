// KI-Coach: Claude erklärt eine geprüfte Partie. Innerhalb von Claude antwortet er direkt auf der Seite,
// sonst mit eigenem API-Schlüssel direkt oder ohne Schlüssel als fertige Frage zum Kopieren. Bewertungen und Varianten kommen immer von Stockfish.
const COACH={
 ki:(async()=>{try{return await window.claude?.use?.('sample')||null}catch(e){return null}})(),
 // Eigener Schlüssel: nur in diesem Browser, nie im Lernstand ST, damit er weder abgeglichen noch mitkopiert wird
 schluessel(k){try{if(k===undefined)return localStorage.getItem('et-schluessel')||'';if(k)localStorage.setItem('et-schluessel',k);else localStorage.removeItem('et-schluessel');return true}catch(e){return k===undefined?'':false}},
 // Direkte Anfrage an die Claude-API, gleiche Form wie claude.use('sample'). PREIS: Dollar je Million Tokens
 MODELL:'claude-sonnet-5-6',PREIS:[2,10],
 async api(frage,{signal,onText}={}){const fehler=(code,t='')=>Object.assign(Error(t||code),{code});let a;
  try{a=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal,headers:{'content-type':'application/json','x-api-key':COACH.schluessel(),'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:COACH.MODELL,max_tokens:6000,output_config:{effort:'low'},stream:true,messages:typeof frage==='string'?[{role:'user',content:frage}]:frage})})}catch(e){if(signal?.aborted)throw e;throw fehler('netz')}
  if(!a.ok){let t='';try{t=(await a.json()).error?.message||''}catch(e){}throw fehler(a.status===401||a.status===403?'schluessel':/credit balance/i.test(t)||a.status===402?'guthaben':a.status===429||a.status===529?'voll':'api',t)}
  const l=a.body.getReader(),dec=new TextDecoder();let rest='',text='',ende='',ein=0,aus=0;
  for(;;){const{done,value}=await l.read();rest+=done?dec.decode():dec.decode(value,{stream:true});const Z=rest.split('\n');rest=done?'':Z.pop();
   for(const z of Z){if(!z.startsWith('data:'))continue;let d;try{d=JSON.parse(z.slice(5))}catch(e){continue}
    if(d.type==='error')throw fehler(d.error?.type==='overloaded_error'?'voll':'api',d.error?.message);
    if(d.type==='message_start')ein=d.message?.usage?.input_tokens||0;
    if(d.type==='content_block_delta'&&d.delta?.type==='text_delta'){text+=d.delta.text;onText?.({text,delta:d.delta.text})}
    if(d.type==='message_delta'){ende=d.delta?.stop_reason||ende;aus=d.usage?.output_tokens||aus}}
   if(done)break}
  if(!ende&&text)ende='max_tokens';return{text,truncated:ende==='max_tokens',cent:(ein*COACH.PREIS[0]+aus*COACH.PREIS[1])/1e4}},
 FEHLER:{rate_limited:'Dein Claude-Kontingent ist gerade ausgeschöpft. Versuch es später noch einmal.',schluessel:'Claude nimmt den Schlüssel nicht an. Prüfe ihn unter „Einstellungen“.',guthaben:'Dein API-Guthaben ist aufgebraucht. Du kannst es in der Claude Console aufladen.',voll:'Claude ist gerade ausgelastet oder dein Limit ist erreicht. Versuch es gleich noch einmal.',netz:'Claude ist nicht erreichbar. Prüfe deine Internetverbindung.'},
 // Antworten liegen nur auf diesem Gerät: Partie oder 'muster' -> {a: Auswertung, v: [[Rückfrage, Antwort], ...], s: Stand}
 alle(){try{return JSON.parse(localStorage.getItem('et-coach')||'{}')||{}}catch(e){return{}}},
 lies(id){const x=COACH.alle()[id];return typeof x==='string'?{a:x,v:[]}:x?.a?{v:[],...x}:null},
 merke(id,x){try{const a=COACH.alle(),n={};for(const k in a)if(k==='muster'||ST.m[k])n[k]=a[k];n[id]=x;localStorage.setItem('et-coach',JSON.stringify(n))}catch(e){}},
 // d: p Partie, H Stellungen, W Werte aus Sicht von Weiß, E Stockfish-Ergebnisse, G Güte, wer(j)
 frage(d,marken){const{p,H,W,E,G,wer}=d,zug=j=>nr(H[j-1].fen,H[j].san),{j,T}=buchWeg(H,alleSysteme()),mein=buchWeg(H,meineSysteme(p.f)),Z=[];
  for(let k=1;k<H.length;k++){const g=G[k],b=E[k-1],a=E[k];Z.push(`${k} | ${zug(k)} | ${wer(k)} | ${W[k]==null?'?':Math.abs(W[k])===3000?'Matt':wertText(W[k])}${g?` | ${g[2]}${b?`, besser war ${folge(H[k-1].fen,b.pv.slice(0,4))}`:''}${a?`, darauf stark: ${folge(H[k].fen,a.pv.slice(0,3))}`:''} | Stellung davor: ${H[k-1].fen}`:''}`)}
  let bu='Die Partie folgt keinem System aus dem Trainer.';
  if(j){const namen=[...new Set(T.map(([s])=>`${s.o.n}: ${s.n}`))],weiter=[...new Set(T.map(([s,q])=>s.m[q]?.[1]).filter(Boolean))];
   bu=`Bis Halbzug ${j} (${zug(j)}) steht die Partie im Buch des Trainers. ${namen.length>6?`Eröffnungen: ${[...new Set(T.map(([s])=>s.o.n))].slice(0,8).join(', ')}.`:`Systeme: ${namen.join('; ')}.`}${weiter.length&&H[j+1]?` Buchzüge an dieser Stelle: ${weiter.slice(0,6).join(', ')}. Gespielt wurde ${deSan(H[j+1].san)} (${wer(j+1)}).`:''}`;
   if(namen.length===1){const s=T[0][0];bu+=` Idee des Systems: ${s.k}`;if(s.h)bu+=` Plan Weiß: ${s.W.t} (${s.W.x.join('; ')}). Plan Schwarz: ${s.S.t} (${s.S.x.join('; ')}).`}
   bu+=mein.j?` Mein eigenes Repertoire reicht bis Halbzug ${mein.j}.`:' Diese Eröffnung ist nicht in meinem Repertoire.'}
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
 // Kleiner Umfang an Markdown; alles wird zuerst entschärft. d.knopf macht aus [[12]] einen Knopf
 html(t,d){const im=s=>s.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\[\[([\d.]+)\]\]/g,(a,n)=>d.knopf(n)||'').replace(/\[\[?[\d.]*\]?$/,'');
  let h='',li='';const zu=()=>{if(li)h+=`</${li}>`;li=''};
  for(const z of esc(t).split('\n')){const s=z.trim();let m;if(!s){continue}if(m=s.match(/^#+\s*(.*)/)){zu();h+=`<h3>${im(m[1])}</h3>`}else if(m=s.match(/^([-*•]|\d+\.)\s+(.*)/)){const a=/\d/.test(m[1])?'ol':'ul';if(li!==a){zu();h+=`<${a}>`;li=a}h+=`<li>${im(m[2])}</li>`}else{zu();h+=`<p>${im(s)}</p>`}}zu();return h},
 // d: {id, frage(marken), knopf(marke), hinweis, stand?, brett?()} · x: gespeicherte Unterhaltung · zusatz: Hinweis unter dem Text
 fr:q=>`<p class="fr"><b>Du:</b> ${esc(q)}</p>`,
 zeig(d,x,zusatz=''){const c=$('#coach');if(!c)return;c.hidden=false;const alt=d.stand&&x.s&&x.s!==d.stand;
  c.innerHTML=`<h2>KI-Coach</h2>${alt?'<p class="m s">Seit dieser Auswertung sind Partien dazugekommen. Beispiele können deshalb verschoben sein.</p>':''}<div class="ct">${COACH.html(x.a,alt?{knopf:()=>''}:d)}</div>${x.v.map(([q,a])=>`${COACH.fr(q)}<div class="ct">${COACH.html(a,alt?{knopf:()=>''}:d)}</div>`).join('')}<p class="m s">Von Claude geschrieben, Bewertungen von Stockfish. ${d.hinweis}${zusatz}</p><div id="cneu" aria-live="polite"></div><label class="w" for="cq">Rückfrage an den Coach<textarea id="cq" class="kf" rows="2" maxlength="600" placeholder="${d.brett?'Zum Beispiel: Warum war das schlecht?':'Zum Beispiel: Wie übe ich das am besten?'}"></textarea></label>${d.brett?'<p class="m s">Der Coach sieht die Stellung, die gerade auf dem Brett steht.</p>':''}<div class="r"><button class="k an" data-w="coachfr">Fragen</button><button class="k" data-w="coachneu">Neue Auswertung</button></div>`},
 // Fehler als Kasten; ohne Freigabe null
 fehlerText:e=>sag(COACH.FEHLER[e?.code]||`Der Coach hat nicht geantwortet.${e?.code==='api'&&e.message!=='api'?' Meldung: '+esc(e.message):''}`,'nein'),
 wer:async()=>await Promise.race([COACH.ki,warte(8000)])||(COACH.schluessel()?COACH.api:null),
 cent:r=>r.cent?` Kosten: etwa ${r.cent<.1?'0,1':r.cent.toFixed(1).replace('.',',')} Cent.`:'',
 async frag(d,lebt){const c=$('#coach');if(!c||COACH.an===d)return;COACH.an=d;c.hidden=false;const kopf='<h2>KI-Coach</h2>',nochmal=t=>{c.innerHTML=`${kopf}${t}<div class="r"><button class="k an" data-w="coachneu">Nochmal versuchen</button>${window.claude?'':'<button class="k" data-w="coachfrage">Frage kopieren</button>'}</div>`};
  try{c.innerHTML=`${kopf}<p role="status">Der Coach liest ${d.p?'die Partie':'deine Partien'} …</p>`;const ki=await COACH.wer();if(!lebt())return;
   if(!ki)return COACH.kopie(d);
   const stop=new AbortController();let r,da=false;
   try{r=await ki(d.frage(true),{signal:stop.signal,modelTier:'default',onText:({text})=>{if(!lebt())return stop.abort();if(!text||/^Thinking/.test(text))return;c.innerHTML=`${kopf}<div class="ct">${COACH.html(text,d)}</div><p class="m s">Der Coach schreibt …</p>`;if(!da){da=true;COACH.hin()}}})}
   catch(e){if(!lebt())return;if(e?.code==='not_granted')return COACH.kopie(d,'Claude darf auf dieser Seite gerade nicht antworten.');return nochmal(COACH.fehlerText(e))}
   if(!lebt())return;const t=(r.text||'').trim();if(!t)return nochmal(COACH.fehlerText());
   const x={a:t,v:[],...(d.stand?{s:d.stand}:{})};if(!r.truncated)COACH.merke(d.id,x);d.x=x;COACH.zeig(d,x,COACH.cent(r)+(r.truncated?' Die Antwort wurde abgeschnitten.':''))}
  finally{if(COACH.an===d)COACH.an=null}},
 // Rückfrage: Auswertung und die letzten 5 Rückfragen gehen als Unterhaltung mit, dazu die Stellung auf dem Brett
 async rueck(d,lebt){const f=$('#cq'),q=f?.value.trim();if(!q){f?.focus();return}if(COACH.an===d)return;const x=d.x||COACH.lies(d.id);if(!x)return;COACH.an=d;
  const n=$('#cneu'),k=document.querySelector('#coach [data-w="coachfr"]');k.disabled=f.readOnly=true;f.blur();n.innerHTML=`${COACH.fr(q)}<p class="m s">Der Coach überlegt …</p>`;n.scrollIntoView({block:'nearest',behavior:'smooth'});
  const zurueck=t=>{n.innerHTML=t;k.disabled=f.readOnly=false};
  try{const ki=await COACH.wer();if(!lebt())return;if(!ki)return zurueck(sag('Für Rückfragen braucht der Coach einen API-Schlüssel, siehe „Einstellungen“.','nein'));
   const N=[{role:'user',content:d.frage(true)},{role:'assistant',content:x.a}];for(const[a,b]of x.v.slice(-5))N.push({role:'user',content:a},{role:'assistant',content:b});
   N.push({role:'user',content:`${d.brett?`Auf dem Brett steht gerade: ${d.brett()}\n\n`:''}Meine Rückfrage: ${q}\n\nAntworte direkt darauf, ohne Überschriften, in höchstens 120 Wörtern. Die Regeln von oben gelten weiter, auch die eckigen Klammern. Reichen die Daten nicht für eine sichere Antwort, sag das und schlag vor, welchen Zug ich am Brett ausprobieren soll.`});
   const stop=new AbortController();let r;
   try{r=await ki(N,{signal:stop.signal,modelTier:'default',onText:({text})=>{if(!lebt())return stop.abort();if(!text||/^Thinking/.test(text))return;n.innerHTML=`${COACH.fr(q)}<div class="ct">${COACH.html(text,d)}</div>`}})}
   catch(e){if(lebt())zurueck(COACH.fehlerText(e));return}
   if(!lebt())return;const t=(r.text||'').trim();if(!t)return zurueck(COACH.fehlerText());
   x.v=[...x.v,[q,t]].slice(-10);COACH.merke(d.id,x);d.x=x;COACH.zeig(d,x,COACH.cent(r));[...document.querySelectorAll('#coach .fr')].at(-1)?.scrollIntoView({block:'start',behavior:'smooth'})}
  finally{if(COACH.an===d)COACH.an=null}},
 klick(w,d,lebt){if(w==='coachneu')COACH.frag(d,lebt);if(w==='coachkopie')COACH.kopiere(d);if(w==='coachfrage')COACH.kopie(d);if(w==='coachfr')COACH.rueck(d,lebt)},
 // Holt die Antwort an den oberen Rand, wenn der Coach gerade zu sehen ist
 hin(){const c=$('#coach'),y=c.getBoundingClientRect().top;if(y>0&&y<innerHeight)c.scrollIntoView({block:'start',behavior:'smooth'})},
 // Ohne Claude auf der Seite: Frage kopieren und in Claude einfügen
 kopie(d,grund=''){const c=$('#coach');c.innerHTML=`<h2>KI-Coach</h2><p>${grund?grund+' ':''}Die Frage an den Coach ist fertig, mit allen nötigen Zügen und Bewertungen. Kopiere sie und füge sie in Claude ein.</p><div class="r"><button class="k an" data-w="coachkopie">Frage kopieren</button><a class="k" href="https://claude.ai/new" target="_blank" rel="noopener">Claude öffnen</a></div>${window.claude||COACH.schluessel()?'':'<p class="m s">Mit einem API-Schlüssel antwortet der Coach direkt hier. Du hinterlegst ihn unter <a href="#einstellungen" style="color:var(--v)">Einstellungen</a>.</p>'}<p class="s" role="status" id="cks"></p><textarea id="ckt" class="kf" rows="5" readonly hidden aria-label="Frage an den Coach"></textarea>`;COACH.hin()},
 async kopiere(d){if(await kopiere(d.frage(false),$('#cks'),$('#ckt')))$('#cks').textContent='Kopiert. Jetzt Claude öffnen und einfügen.'}};
