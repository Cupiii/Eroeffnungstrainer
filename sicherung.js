// Sicherung: einmal am Tag eine Datei in Google Drive (nur innerhalb von Claude, über die Verbindung des Kontos) und die letzten 14 Tage im Trainer.
// Im Trainer liegt kein Zugang zu Google. Dateien werden nur angelegt und gelesen, nie geändert oder gelöscht.
const SI={ORDNER:'Eröffnungstrainer Sicherungen',NAME:'Eröffnungstrainer',TAGE:14,STUECK:60000,
 mcp:null,ordner:null,drive:null,verlauf:null,zuletzt:null,fehler:'',laeuft:null,frage:null,meldung:'',war:'',
 an:()=>ST.p.dr===1,
 zwei:n=>String(n).padStart(2,'0'),
 heute(d=new Date()){return`${d.getFullYear()}-${SI.zwei(d.getMonth()+1)}-${SI.zwei(d.getDate())}`},
 wann(t){const d=new Date(t),u=`${SI.zwei(d.getHours())}:${SI.zwei(d.getMinutes())}`;return SI.heute(d)===SI.heute()?`heute, ${u}`:SI.heute(d)===SI.heute(new Date(Date.now()-864e5))?`gestern, ${u}`:`${d.toLocaleDateString('de',{day:'numeric',month:'long',year:'numeric'})}, ${u}`},
 leer:()=>!Object.keys(ST.k).length&&!Object.keys(ST.m).length&&!Object.keys(ST.g).length,

 // ----- Google Drive -----
 async ruf(tool,input){if(!SI.mcp)try{SI.mcp=await window.claude?.use?.('mcp')||null}catch(e){}if(!SI.mcp)throw{code:'fehlt'};const r=await SI.mcp.callTool('Google Drive',tool,input);let p=r?.payload;if(typeof p==='string')try{p=JSON.parse(p)}catch(e){}return{p,r}},
 text(e){return{server_not_connected:'Google Drive ist nicht mit Claude verbunden. Prüfe die Connectors in den Claude-Einstellungen.',needs_reauth:'Die Anmeldung bei Google Drive ist abgelaufen. Verbinde Drive in den Claude-Einstellungen unter Connectors neu.',selection_required:'Du hast mehrere Google-Drive-Verbindungen. Wähle in Claude eine aus.',approval_required:'Claude braucht deine Zustimmung. Tippe noch einmal auf den Knopf zum Sichern und erlaube es.',consent_required:'Claude braucht deine Zustimmung. Tippe noch einmal auf den Knopf zum Sichern und erlaube es.',not_in_manifest:'Du hast dem Trainer Google Drive nicht erlaubt.',blocked_by_policy:'Google Drive steht dem Trainer hier nicht zur Verfügung.',fehlt:'Google Drive ist in dieser Ansicht nicht erreichbar.',not_granted:'Google Drive ist in dieser Ansicht nicht erreichbar.',capability_disabled:'Google Drive ist in dieser Ansicht nicht erreichbar.',held_export:'Google Drive ist in dieser Ansicht nicht erreichbar.'}[e?.code]||'Google Drive hat gerade nicht geantwortet. Versuch es später noch einmal.'},
 async suche(query){const{p}=await SI.ruf('search_files',{query,orderBy:'modifiedTime desc',pageSize:50,excludeContentSnippets:true});return Array.isArray(p?.files)?p.files:[]},
 async liste(){if(!SI.ordner)SI.ordner=(await SI.suche(`title = '${SI.ORDNER}' and mimeType = 'application/vnd.google-apps.folder' and owner = 'me'`)).at(-1)?.id||null;
  SI.drive=SI.ordner?(await SI.suche(`parentId = '${SI.ordner}'`)).filter(f=>f.title?.startsWith(SI.NAME)&&f.title.endsWith('.txt')).map(f=>({id:String(f.id),t:Date.parse(f.createdTime),b:+f.fileSize||0})).filter(f=>f.t).sort((a,b)=>b.t-a.t):[];
  SI.zuletzt=SI.drive[0]?.t||null;return SI.drive},
 async hoch(zusatz=''){if(!SI.ordner){const{p}=await SI.ruf('create_file',{title:SI.ORDNER,contentMimeType:'application/vnd.google-apps.folder'});if(!p?.id)throw{code:'tool_error'};SI.ordner=p.id}
  const d=new Date(),{p}=await SI.ruf('create_file',{title:`${SI.NAME} ${SI.heute(d)} ${SI.zwei(d.getHours())}.${SI.zwei(d.getMinutes())}${zusatz}.txt`,parentId:SI.ordner,contentMimeType:'text/plain',disableConversionToGoogleType:true,textContent:SP.code()});
  if(!p?.id)throw{code:'tool_error'};const f={id:String(p.id),t:Date.parse(p.createdTime)||Date.now(),b:+p.fileSize||0};SI.drive=[f,...(SI.drive||[])];SI.zuletzt=f.t;SI.fehler='';return f},
 // Je nach Ansicht kommt der Inhalt als Text oder Base64
 async runter(id){const{p,r}=await SI.ruf('download_file_content',{fileId:id}),K=[p,p?.content,p?.base64Content,p?.textContent,p?.blob];for(const c of r?.content||[])K.push(c.text,c.resource?.text,c.resource?.blob,c.data);
  for(const x of K){if(typeof x!=='string')continue;if(x.startsWith('ET1'))return x;try{const t=new TextDecoder().decode(Uint8Array.from(atob(x.replace(/\s/g,'')),c=>c.charCodeAt(0)));if(t.startsWith('ET1'))return t}catch(e){}}throw{code:'inhalt'}},

 // ----- Verlauf im Trainer: Stücke je Sicherung, weil ein Eintrag höchstens 256 KB fasst -----
 sammlung:()=>SP.db?.collection(SP.weg+'/lists/verlauf'),
 async rueckblick(){const s=await SI.sammlung().get(),G=new Map();for(const d of s.docs){const x=d.data();if(!x||typeof x.s!=='string')continue;if(!G.has(x.d))G.set(x.d,{d:x.d,t:x.t,n:x.n,S:[],ids:[]});const g=G.get(x.d);g.S[x.i]=x.s;g.ids.push(d.id)}
  return SI.verlauf=[...G.values()].filter(g=>g.S.filter(x=>x!=null).length===g.n).sort((a,b)=>b.t-a.t)},
 async merken(d){const t=SP.code(),S=[];for(let i=0;i<t.length;i+=SI.STUECK)S.push(t.slice(i,i+SI.STUECK));const jz=Date.now();for(let i=0;i<S.length;i++)await SI.sammlung().doc(`${d}_${i}`).set({d,t:jz,i,n:S.length,s:S[i]});
  for(const g of(await SI.rueckblick()).slice(SI.TAGE))for(const id of g.ids)await SI.sammlung().doc(id).delete();SI.verlauf=SI.verlauf.slice(0,SI.TAGE)},

 // ----- Ablauf -----
 // Einmal am Tag, sobald der Stand aus dem Konto da ist
 async taeglich(){if(SI.laeuft||!SP.db||SI.war===SI.heute()||SI.leer())return;SI.war=SI.heute();
  return SI.mach(async()=>{try{if(!(await SI.rueckblick()).some(g=>g.d===SI.heute()))await SI.merken(SI.heute())}catch(e){}
   if(!SI.an())return;await SI.liste();if(!SI.zuletzt||SI.heute(new Date(SI.zuletzt))!==SI.heute())await SI.hoch();SI.fehler=''})},
 mach(f){if(SI.laeuft)return SI.laeuft;return SI.laeuft=(async()=>{SI.zeig();try{await f();return true}catch(e){SI.fehler=SI.text(e);if(e?.retryable)SI.war='';return false}finally{SI.laeuft=null;SI.zeig();SI.hinweis()}})()},
 async start(){if(SI.da)return;SI.da=true;try{SI.mcp=await window.claude?.use?.('mcp')||null}catch(e){}SI.zeig();SI.hinweis();await warte(3000);SI.taeglich()},
 // Zurückholen: erst prüfen, dann den jetzigen Stand sichern, dann ersetzen
 async zurueck({art,i}){const x=(art==='d'?SI.drive:SI.verlauf)?.[i];if(!x)return;SI.meldung='';
  await SI.mach(async()=>{let t;try{t=art==='d'?await SI.runter(x.id):x.S.join('')}catch(e){if(e?.code!=='inhalt')throw e;SI.meldung='Die Datei ließ sich nicht lesen. Dein Stand ist unverändert.';return}
   if(!SP.gueltig(t)){SI.meldung='Das ist keine gültige Sicherung. Dein Stand ist unverändert.';return}
   let ok=SI.leer();if(!ok){try{await SI.merken('vorher-'+Date.now());ok=true}catch(e){}if(SI.an())try{await SI.hoch(' vor dem Zurückholen');ok=true}catch(e){}}
   if(!ok){SI.meldung='Dein jetziger Stand ließ sich vorher nicht sichern. Deshalb wurde nichts verändert.';return}
   SP.ersetze(t);SI.meldung=`Der Stand vom ${new Date(x.t).toLocaleString('de',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'})} ist zurück. Der Stand von eben liegt oben in der Liste.`})},

 // ----- Anzeige in den Einstellungen und auf „Heute“ -----
 kasten(){if(!window.claude)return`<h2>Sicherung</h2><p>Hier liegt dein Lernstand nur in diesem Browser. Die automatische Sicherung in Google Drive gibt es nur, wenn du den Trainer in Claude öffnest.</p><p class="m s">Zum Sichern von Hand nimm „Stand kopieren“ und bewahre den Text auf.</p>`;
  const l=!!SI.laeuft,status=l?'Einen Moment …':SI.fehler&&SI.an()?SI.fehler:SI.an()?SI.zuletzt?`Zuletzt gesichert: <b>${SI.wann(SI.zuletzt)}</b>`:'Eingeschaltet, die erste Sicherung steht noch aus.':'Die Sicherung in Google Drive ist noch aus.',
   zeile=(x,i,art)=>`<div class="zl"><span>${SI.wann(x.t)}${art==='v'&&x.d.startsWith('vorher')?'<br><span class="m s">vor dem Zurückholen</span>':''}</span><button class="k" data-si="z" data-art="${art}" data-n="${i}" ${l?'disabled':''}>Holen</button></div>`,
   q=SI.frage&&(SI.frage.art==='d'?SI.drive:SI.verlauf)?.[SI.frage.i];
  return`<h2>Sicherung</h2><p role="status" class="sag ${SI.fehler&&SI.an()&&!l?'nein':SI.an()&&SI.zuletzt&&!l?'ja':''}">${status}</p>${SI.meldung&&!l?`<p role="status"><b>${SI.meldung}</b></p>`:''}
  <p class="m s">Einmal am Tag, wenn du den Trainer öffnest, landet dein Stand als Datei im Ordner „${SI.ORDNER}“ in deinem Google Drive. Ändert sich etwas in Drive, betrifft das den Trainer nicht.</p>
  <div class="r">${SI.an()?`<button class="k an" data-si="jetzt" ${l?'disabled':''}>Jetzt sichern</button>`:`<button class="k los" data-si="an" ${l?'disabled':''}>In Google Drive sichern</button>`}<button class="k" data-si="liste" ${l?'disabled':''}>Sicherungen ansehen</button></div>
  ${q&&!l?`<div class="sag nein"><p><b>Stand von ${SI.wann(q.t)} zurückholen?</b> Repertoire, gelernte Systeme, Wiederholungen, eigene Fehler und Elo sind dann wieder wie damals, auf allen Geräten. Deine gespielten Partien bleiben alle erhalten. Der jetzige Stand wird vorher gesichert.</p><div class="r" style="margin-top:10px"><button class="k" data-si="nein">Abbrechen</button><button class="k an" data-si="ja">Zurückholen</button></div></div>`:''}
  ${SI.offen&&!l?`${SI.an()?`<div><h3>In Google Drive</h3>${(SI.drive||[]).slice(0,SI.alle?50:5).map((x,i)=>zeile(x,i,'d')).join('')||'<p class="m">Noch keine Sicherung.</p>'}${SI.drive?.length>5&&!SI.alle?'<button class="k" data-si="alle">Ältere zeigen</button>':''}</div>`:''}<div><h3>Im Trainer, letzte ${SI.TAGE} Tage</h3>${(SI.verlauf||[]).map((x,i)=>zeile(x,i,'v')).join('')||'<p class="m">Noch keine Sicherung.</p>'}</div>`:''}
  ${SI.an()?`<div><button class="k" data-si="aus" ${l?'disabled':''}>Sicherung in Drive ausschalten</button></div>`:''}`},
 zeig(){const k=$('#si');if(k)k.innerHTML=SI.kasten()},
 // Auf „Heute“ nur, wenn etwas zu tun ist
 hinweisText(){if(!window.claude||!SI.mcp||SI.leer())return'';if(!SI.an())return'Dein Lernstand wird noch nicht in Google Drive gesichert. <a href="#einstellungen">Einschalten</a>';return SI.fehler?`<b>Die Sicherung hat nicht geklappt.</b> ${SI.fehler} <a href="#einstellungen">Zur Sicherung</a>`:''},
 hinweis(){const k=$('#sih');if(k){const t=SI.hinweisText();k.hidden=!t;k.innerHTML=t;k.className='sag '+(SI.an()?'nein':'')}},
 async klick(b){const w=b.dataset.si;if(SI.laeuft)return;SI.meldung='';
  if(w==='an'||w==='jetzt'){const ok=await SI.mach(async()=>{await SI.liste();await SI.hoch()});if(ok&&!SI.an()){setz({dr:1});SI.meldung='Eingeschaltet. Die erste Sicherung liegt in deinem Drive.'}else if(!ok&&!SI.an())SI.meldung=SI.fehler;else if(ok)SI.meldung='Gesichert.';SI.zeig()}
  else if(w==='aus'){setz({dr:0});SI.fehler='';SI.zeig()}
  else if(w==='alle'){SI.alle=true;SI.zeig()}
  else if(w==='liste'){SI.offen=!SI.offen;if(SI.offen)await SI.mach(async()=>{try{if(SP.db)await SI.rueckblick()}catch(e){}if(SI.an())await SI.liste();SI.fehler=''});SI.zeig()}
  else if(w==='z'){SI.frage={art:b.dataset.art,i:+b.dataset.n};SI.zeig();document.querySelector('[data-si=nein]')?.focus()}
  else if(w==='nein'){SI.frage=null;SI.zeig()}
  else if(w==='ja'){const f=SI.frage;SI.frage=null;await SI.zurueck(f);if($('#si')){zeigEinstellungen();$('#si').scrollIntoView({block:'start'})}}}};
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-si]');if(b)SI.klick(b)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&SI.da)SI.taeglich()});
