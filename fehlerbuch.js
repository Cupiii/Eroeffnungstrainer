// „Fehler oder Buch?“: Der Gegner zieht, du entscheidest, ob der Zug in Ordnung war. Bei Fehlern: Ziel antippen, bestrafen, auf Wunsch gegen Maia weiterspielen.
// Fehler und gute Züge stammen aus denselben Stellungen, damit die Stellung selbst nichts verrät.
const FB={STAT:{F:'Fehler erkannt',B:'Gute Züge erkannt',W:'Ziel gesehen',S:'Richtig bestraft'},zuletzt:[],
 grenze:()=>ST.p.fs===1?60:100,
 zaehl(k,ok){const f={...(ST.p.fb||{})},x=f[k]||[0,0];f[k]=[x[0]+(ok?1:0),x[1]+1];setz({fb:f})},
 // wahl: '*' = Repertoire oder Eröffnung. Ergebnis [System, Farbe]
 systeme(wahl){if(wahl==='*')return aktiv();const o=OPS.find(o=>o.id===wahl),f=ST.p.a[o.id+':w']?'w':ST.p.a[o.id+':b']?'b':o.c;return o.sys.map(s=>[s,f])},
 // Stellungen mit dem Gegner am Zug, an denen es mindestens einen klaren Fehler und einen guten Zug gibt
 async stellungen(l,wahl){const S=FB.systeme(wahl),P=new Map(),A=new Map(),min=FB.grenze(),ops=new Set(S.map(([s])=>s.o.id));stattdessenVor();
  for(const o of ops)for(const x of(await gilt(l,aufg(o))).filter(x=>x.t==='A'&&(min<100||/gewinnt|klar besser|auf Gewinn|Matt/.test(x.g.split(/Falsch ist|Schwächer ist/)[0]))&&S.some(([s,f])=>s.id===x.s&&f===x.fen.split(' ')[1]))){const w=x.w.split(' '),c=new Chess();w.slice(0,-1).forEach(u=>zieh(c,u));const k=schluessel(c);A.set(k+x.last,x);
    const t=x.g.match(/Besser war \d+(?:\.|…)\s(\S+?)\.?$/)?.[1]?.replace(/[+#?!]/g,''),b=t&&c.moves({verbose:true}).find(m=>deSan(m.san).replace(/[+#]/g,'')===t);
    if(b&&!P.has(k))P.set(k,{k,f:x.fen.split(' ')[1],fen:c.fen(),w:w.slice(0,-1),s:SYS[x.s],F:new Map([[x.last,{x}]]),G:new Map([[uci(b),{art:'besser'}]])});else if(b){P.get(k).F.set(x.last,{x})}}
  for(const[s,f]of S)s.m.forEach((m,i)=>{const p=s.pos[i];if(i<s.o.root.length||(i%2?'b':'w')===f||!ZUG[p.k])return;const B=new Set((BUCHZUG.get(p.k)||[]).map(a=>a[1]));let e=P.get(p.k);if(!e||!e.buch){e={k:p.k,f,fen:p.fen,w:s.m.slice(0,i).map(x=>x[0]),s,buch:true,F:e?.F||new Map(),G:new Map()};P.set(p.k,e)}
   e.G.set(m[0],{art:'buch',s,i});for(const u of B)if(!e.G.has(u))e.G.set(u,{art:'buch'});
   for(const[u,d]of Object.entries(ZUG[p.k][1])){if(B.has(u))continue;if(d[0]>=min&&d[1]){const a=e.F.get(u)||{};e.F.set(u,{...a,v:d[0],pv:d[1].split(' '),oft:d[2]})}else if(d[0]<=25&&!e.G.has(u))e.G.set(u,{art:'spielbar'})}});
  for(const[k,e]of P)if(!e.F.size||!e.G.size)P.delete(k);return[...P.values()]},
 id:(k,u)=>'b'+hash(k+u),
 runde(P,n){const R=[],da=new Set(),alle=P.flatMap(e=>[...[...e.F].map(([u,d])=>({e,u,d,fehler:true})),...[...e.G].map(([u,d])=>({e,u,d,fehler:false}))]).map(a=>({...a,id:FB.id(a.e.k,a.u)})),nimm=a=>{if(!a||da.has(a.e.k)||R.length>=n)return false;da.add(a.e.k);R.push(a);return true};
  mische(alle.filter(a=>faellig(a.id))).slice(0,Math.ceil(n*.6)).forEach(nimm);
  // Rest: halb Fehler, halb gut. Häufig gespielte Fehler und Buchzüge etwas öfter.
  const g=a=>Math.random()*(a.fehler?(a.d.oft||a.d.x?2:1):a.d.art==='spielbar'?.6:1.6)*(ST.k[a.id]?.5:1)*(FB.zuletzt.includes(a.e.k)?.3:1),topf=f=>alle.filter(a=>a.fehler===f&&!faellig(a.id)).map(a=>[g(a),a]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]),X=topf(true),Y=topf(false);
  while(R.length<n&&(X.length||Y.length)){const fe=R.filter(a=>a.fehler).length,t=(fe<R.length/2||fe===R.length/2&&Math.random()<.5)?[X,Y]:[Y,X];if(!nimm((t[0].length?t[0]:t[1]).pop()))continue}
  FB.zuletzt=[...FB.zuletzt,...R.map(a=>a.e.k)].slice(-40);return mische(R)},
 // Was gewinnt die Bestrafung? Nur, wenn es sich eindeutig antippen lässt
 ziel(fen,pv,u,vor){const c=new Chess(fen),V=c.moves({verbose:true}),m=V.find(m=>uci(m).slice(0,4)===pv[0]?.slice(0,4));if(!m)return null;
  const verlust=Math.max(0,material(vor,c.turn())-material(fen,c.turn())),K=new Map();for(const x of V)if(x.captured){const g=DROH.gewinn(fen,x);if(g>=1&&!(x.to===u.slice(2,4)&&g<=verlust))K.set(x.to,Math.max(g,K.get(x.to)||0))}
  let q=null,art='';if(m.captured&&K.has(m.to)){q=m.to;art='direkt'}else{const s=DROH.still(fen,pv);if(s){q=s.ziel;art='dann'}}if(!q)return null;const p=c.get(q);return{q,art,fig:p.type,egal:[...K.keys()].filter(x=>x!==q)}}};
function fbStart(){const l=neu();spielfeld(true);nav('aufgaben');scrollTo(0,0);const akt=aktiv().length,S=ST.p.fb||{},q=k=>S[k]?Math.round(S[k][0]/S[k][1]*100):null,f=q('F'),b=q('B');B.seite('w');B.zeig(new Chess().fen());$('#zug').innerHTML='';
 const rat=(S.F?.[1]||0)>=8&&(S.B?.[1]||0)>=8?f<b-10?'Du übersiehst eher Fehler. Frag nach jedem Zug zuerst: Was ist jetzt ungedeckt?':b<f-10?'Du hältst oft gute Züge für Fehler. Such erst etwas Konkretes, das du gewinnst.':'Fehler und gute Züge erkennst du etwa gleich gut.':'';
 tafel(`<h1>Fehler oder Buch?</h1><p>Dein Gegner zieht. War der Zug in Ordnung oder ein Fehler? Bei einem Fehler zeigst du, was jetzt angreifbar ist, und bestrafst ihn.</p>
 ${Object.keys(S).length?`<div class="clt">${Object.entries(FB.STAT).filter(([k])=>S[k]).map(([k,n])=>`<div style="grid-template-columns:minmax(0,1fr) auto"><span>${n}</span><b style="font-size:18px">${q(k)} %</b></div>`).join('')}</div>`:''}${rat?sag(rat):''}
 <label class="w" for="fw">Eröffnung<select id="fw">${akt?'<option value="*">Mein Repertoire</option>':''}${OPS.map(o=>`<option value="${o.id}">${o.n}</option>`).join('')}</select></label>
 <label class="w" for="fs">Fehler<select id="fs"><option value="0">Nur klare Fehler</option><option value="1" ${ST.p.fs===1?'selected':''}>Auch kleinere Fehler</option></select></label>
 <label class="w" for="fn">Anzahl<select id="fn">${[5,10,20].map(n=>`<option ${n===(ST.p.fn||10)?'selected':''}>${n}</option>`).join('')}</select></label>
 <div class="r"><button class="k los" data-w="los">Training starten</button><button class="k" data-w="aus">Zurück</button></div>`);
 T.onclick=e=>{const w=e.target.closest('[data-w]')?.dataset.w;if(w==='aus')return zeigAufgaben();if(w==='los'){const o=$('#fw').value;setz({fs:+$('#fs').value,fn:+$('#fn').value});fbLauf(o,+$('#fn').value)}}}
async function fbLauf(wahl,n){const l=neu();T.onclick=null;scrollTo(0,0);tafel('<p>Stellungen werden vorbereitet …</p>');SF.start();let R;
 try{R=FB.runde(await gilt(l,FB.stellungen(l,wahl)),n)}catch(e){console.error(e);R=[]}
 if(!R.length){tafel('<h2>Keine passenden Stellungen gefunden</h2><p>Nimm eine andere Eröffnung oder lass auch kleinere Fehler zu.</p><div class="r"><button class="k an" data-w="ok">Zurück</button></div>');await knopf(l);return fbStart()}
 const Z={F:[0,0],B:[0,0],W:[0,0],S:[0,0]},zaehl=(k,ok)=>{Z[k][0]+=ok?1:0;Z[k][1]++;FB.zaehl(k,ok)};
 for(let i=0;i<R.length;i++){const r=await fbAufgabe(l,R[i],`${i+1} von ${R.length}`,zaehl);if(r==='aus')break}
 B.pfeil();CLAMP.weg();tafel(`<h1>Fertig</h1><div class="clt">${Object.entries(FB.STAT).filter(([k])=>Z[k][1]).map(([k,t])=>`<div style="grid-template-columns:minmax(0,1fr) auto"><span>${t}</span><b style="font-size:18px">${Z[k][0]} von ${Z[k][1]}</b></div>`).join('')||'<p>Noch nichts beantwortet.</p>'}</div><p class="m s">Was nicht saß, kommt später wieder.</p><div class="r"><button class="k los" data-w="neu">Noch eine Runde</button><button class="k" data-w="aus">Zur Übersicht</button></div>`);
 return await knopf(l)==='neu'?fbLauf(wahl,n):fbStart()}
async function fbAufgabe(l,a,nrText,zaehl){const{e,u,d,fehler,id}=a,f=e.f,er=anders(f),c=new Chess(e.fen),san=zieh(c,u).san,fen=c.fen(),name=`<b>${nr(e.fen,san)}</b>`,x=d.x;
 const ms=(()=>{const c=new Chess();return[...e.w,u].map(v=>[v,deSan(zieh(c,v).san)])})(),kopf=`<p class="m s">${nrText} · ${e.s.o.n} · <b>${e.s.n}</b></p>`;
 // Der gute Zug an dieser Stelle: Buchzug des Systems, sonst der bessere Zug aus dem Heft
 const gut=[...e.G].find(([,g])=>g.s)||[...e.G].find(([,g])=>g.art!=='spielbar')||[...e.G][0],gutT=`<b>${nr(e.fen,zieh(new Chess(e.fen),gut[0]).san)}</b>${gut[1].art==='buch'?' (Buchzug)':''}`;
 B.seite(f);B.zeig(e.fen,e.w.at(-1));notation(ms,ms.length-1);tafel(`${kopf}<h2>Fehler oder Buch?</h2><p>${FA[er]} ist am Zug …</p>`);scrollTo(0,0);await pause(l,900);B.zeig(fen,u);notation(ms,ms.length);
 let pv=d.pv||null;const soll=!fehler?[]:x?x.ok:[pv[0]],rech=fehler?SF.frag(fen,{tiefe:12,zeit:2500}):null;
 tafel(`${kopf}<h2>Fehler oder Buch?</h2><p>${FA[er]} hat ${name} gespielt. War das in Ordnung?</p><div class="r"><button class="k an" data-w="gut">In Ordnung</button><button class="k an" data-w="fehler">Fehler</button><button class="k" data-w="aus">Beenden</button></div>`);
 const w=await knopf(l);if(w==='aus')return'aus';const ok=(w==='fehler')===fehler;zaehl(fehler?'F':'B',ok);B.blitz(ok);
 if(!fehler){note(id,ok?2:0);const m=d.s?.m[d.i],t=d.art==='buch'?'ist ein Buchzug':d.art==='besser'?'ist hier der richtige Zug':'steht nicht im Buch, ist aber gut spielbar';
  tafel(`${kopf}<h2 style="color:var(--${ok?'gut':'weh'})">${ok?'Richtig, in Ordnung':'Kein Fehler'}</h2>${sag(`${name} ${t}.${m?.[2]?` ${m[2]}.`:''}${d.art==='spielbar'?` Im Buch steht ${gutT.replace(' (Buchzug)','')}.`:''}`,ok?'ja':'nein')}${ok?'':'<p>Bevor du „Fehler“ sagst, such etwas Konkretes: Was kannst du jetzt gewinnen?</p>'}<div class="r"><button class="k an" data-w="ok">Weiter</button><button class="k" data-w="aus">Beenden</button></div>`);
  return await knopf(l)}
 let alles=ok;const was=`${ok?'<b>Richtig, das war ein Fehler.</b>':'<b>Übersehen: Das war ein Fehler.</b>'} ${FA[er]} hat ${name} anstatt ${gutT} gespielt.`;
 // Warum? Nur fragen, wenn es ein eindeutiges Ziel gibt
 if(!pv||pv.length<3){const r=await gilt(l,Promise.race([rech,warte(4000)]));if(r?.pv?.length&&soll.some(s=>s.slice(0,4)===r.pv[0].slice(0,4)))pv=r.pv.slice(0,5)}
 const ziel=pv?FB.ziel(fen,pv,u,e.fen):null,zielT=ziel?`${NAME[ziel.fig]} ${ziel.q}`:'';
 if(ziel){tafel(`${kopf}<h2>Was ist jetzt angreifbar?</h2><p>${ok?'':'<b>Das war doch ein Fehler.</b> '}Tippe auf die Figur oder den Bauern von ${FA[er]}, den du gewinnen kannst.</p>${sag(was,ok?'ja':'nein')}<div class="r"><button class="k" data-w="auf">Weiß ich nicht</button></div>`);
  const q=await gilt(l,Promise.race([knopf(l),new Promise(r=>CLAMP.an(()=>{const q=[...CLAMP.m].at(-1);const p=c.get(q);if(p&&p.color===er)r(q);else{CLAMP.m.delete(q);B.mark('mk',[...CLAMP.m])}}))]));
  T.onclick=null;CLAMP.sperr();const tr=q===ziel.q,auch=ziel.egal.includes(q);zaehl('W',tr||auch);alles=alles&&(tr||auch);B.mark('ri',tr||auch?[q]:[]);B.mark('ve',tr?[]:[ziel.q]);B.mark('fe',!tr&&!auch&&q!=='auf'?[q]:[]);
  var hin=sag(tr?`<b>Genau, ${zielT}.</b>`:auch?`<b>${NAME[c.get(q).type]} ${q} geht auch.</b> Noch besser ist das Ziel ${zielT}.`:`<b>Das Ziel ist ${zielT}.</b>${ziel.art==='dann'?' Du brauchst dafür erst einen vorbereitenden Zug.':''}`,tr||auch?'ja':'nein')}
 // Bestrafen: ein zweiter Versuch ist erlaubt, zählt aber als nicht gewusst
 let wie=hin||sag(was,ok?'ja':'nein'),fa=0,zug=null,auchGut='';
 for(;;){tafel(`${kopf}<h2>Bestrafe ${nr(e.fen,san)}</h2>${wie}<div class="r"><button class="k" data-w="auf">Auflösen</button></div>`);const v=await gilt(l,Promise.race([B.zug(),knopf(l)]));B.frei=null;T.onclick=null;
  if(v==='auf'){fa=2;break}CLAMP.weg();const t=soll.find(s=>s.slice(0,4)===v.slice(0,4));if(t){zug=t;break}
  const k=new Chess(fen),m=zieh(k,v);B.zeig(k.fen(),v);tafel(`${kopf}<h2>Bestrafe ${nr(e.fen,san)}</h2><p>${deSan(m.san)} wird geprüft …</p>`);const j=await gilt(l,Promise.race([urteil(fen,v),warte(9000)]));
  if(j&&j.v<=30){zug=v;auchGut=`<b>${deSan(m.san)}</b> ist genauso gut. Vorgesehen war <b>${nr(fen,zieh(new Chess(fen),soll[0]).san)}</b>. `;break}
  B.blitz(false);fa++;wie=sag(`<b>${deSan(m.san)}</b> ${j?`ist nicht der beste Weg, es verschenkt ${bauern(j.v)}.`:'ist hier nicht der gesuchte Zug.'}`,'nein');await pause(l,900);B.zeig(fen,u);if(fa>1)break}
 const gel=zug&&!fa;zaehl('S',gel);alles=alles&&gel;note(id,alles?2:ok&&zug?1:0);CLAMP.weg();
 const end=zug||soll[0],g=new Chess(fen),gs=zieh(g,end).san,weg=[{fen,last:u},{fen:g.fen(),last:end,san:gs}];B.zeig(g.fen(),end);if(zug)B.blitz(true);
 const warumT=x?x.g:`Der Fehler kostet ${bauern(d.v)}.${d.pv.length>1?` Weiter ginge es mit ${folge(fen,d.pv)}.`:''}`;
 const aus=probiere(l,weg,{fen,last:u,w:[...e.w,u].join(' ')});tafel(`<h2 style="color:var(--${gel?'gut':'weh'})">${gel?'Bestraft':zug?'Gefunden, im zweiten Anlauf':'Richtig wäre'}: ${x&&!auchGut?x.a:nr(fen,gs)}</h2>${ANA}${kopf}${sag(`${was.replace(/^<b>.*?<\/b> /,'')} ${auchGut}${warumT}`,gel?'ja':'nein')}<div class="r"><button class="k an" data-w="ok">Weiter</button>${g.game_over()?'':'<button class="k" data-w="spiel">Gegen Maia weiterspielen</button>'}</div>`);aus.los();
 const z=await knopf(l);aus.ende();if(z==='spiel'){await abHier([...e.w,u,end],f,{innen:l});return'ok'}return z}
