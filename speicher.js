// Lernstand: Karten mit Wiederholungsabstand. Liegt sofort im Browser und, wenn möglich, im privaten Bereich der Seite (alle Geräte).
// Zeit im Trainer: echte Zeit plus künstlich übersprungene Tage (ST.p.vor). Läuft nur vorwärts, damit der Abgleich zwischen Geräten stimmt.
const jetzt=()=>Date.now()+(ST.p.vor||0)*864e5;
const tag=(d=new Date(jetzt()))=>Math.floor((d-d.getTimezoneOffset()*6e4)/864e5);
const hash=s=>{let a=2166136261,b=5381;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c}return(a>>>0).toString(36)+(b>>>0).toString(36)};
const ST={
 k:{},                                    // Karte -> [fällig (Tag), Abstand, Leichtigkeit, Erfolge, Fehler, Zeitstempel]
 p:{a:{'damengambit:w':1},elo:1,neu:1,kraft:1,t:0},// Einstellungen; a: Eröffnung:Farbe -> 1 (alle Systeme) oder Liste
 g:{},                                    // gelernte Systeme: id:Farbe -> Zeitstempel
 l:{},                                    // Tagebuch: Tag -> Gerät -> [richtig, falsch]
 m:{},                                    // gespielte Partien, siehe partien.js
 f:{}};                                   // eigene Fehler als Aufgaben, siehe partien.js
//                                   // Tagebuch: Tag -> Gerät -> [richtig, falsch]
// Verlauf der eigenen Elo, ST.p.eh: [Zeitpunkt, Elo, 1 = Startwert oder von Hand gesetzt], ältester Eintrag zuerst, höchstens 300.
// Für Partien von früher, als es den Verlauf noch nicht gab: rückwärts aus den gemerkten letzten Partien
const eloAlt=p=>{if(p.me==null)return[];const R=p.mh.filter(g=>g.d!=null).sort((a,b)=>b.t-a.t),o=[];let e=p.me;for(const g of R){o.unshift([g.t,e]);e-=g.d}o.unshift([R.length?R.at(-1).t-1:Date.now(),e,1]);return o};
const eloVerlauf=()=>ST.p.eh?.length?ST.p.eh:eloAlt({me:ST.p.me,mh:partien()});
const eloMisch=(a=[],b=[])=>[...new Map([...a,...b].map(x=>[x[0],x])).values()].sort((x,y)=>x[0]-y[0]).slice(-300);
const SP={db:null,dirty:new Set(),
 dev:(()=>{try{let d=localStorage.getItem('et-geraet');if(!d){d='g'+Math.random().toString(36).slice(2,8);localStorage.setItem('et-geraet',d)}return d}catch(e){return'g'+Math.random().toString(36).slice(2,8)}})(),
 eimer:id=>'karten-'+parseInt(id.slice(-1),36)%16,
 lokal(){try{const s=JSON.parse(localStorage.getItem('et-stand')||'null');if(s){Object.assign(ST.k,s.k);if(s.p)Object.assign(ST.p,s.p);Object.assign(ST.g,s.g);Object.assign(ST.l,s.l);Object.assign(ST.m,s.m);Object.assign(ST.f,s.f);SP.umzug(ST.p)}}catch(e){}},
 // Früher lagen die letzten 5 Partien als p.mh im Profil
 umzug(p){if(!p.mh)return false;for(const g of p.mh)if(!ST.m[g.t])ST.m[g.t]={...g};delete p.mh;SP.stutz();SP.dirty.add('partien');return true},
 // Höchstens 50 Partien, dazu 15 Übungen ab einer Stellung (s), und 150 Aufgaben, die neuesten bleiben
 stutz(){Object.values(ST.m).filter(p=>p.s).sort((a,b)=>b.t-a.t).slice(15).forEach(p=>delete ST.m[p.t]);for(const[o,n]of[[ST.m,50],[ST.f,150]]){const K=Object.keys(o).filter(i=>o!==ST.m||!o[i].s).sort((a,b)=>o[b].t-o[a].t||(a<b?-1:1));K.slice(n).forEach(i=>delete o[i])}},
 partienPruefen(a){const z=Number.isFinite,zug=/^([a-h][1-8][a-h][1-8][qrbn]?( |$))+$/;return a.filter(x=>x&&z(x.t)&&z(x.elo)&&/^[wb]$/.test(x.f)&&[0,.5,1,null].includes(x.e)&&(x.d==null||z(x.d))&&typeof x.z==='string'&&zug.test(x.z)).map(({t,elo,f,e,d,z:y,a,s,w,q})=>{const g={t,elo,f,e,d:d??null,z:y},n=y.trim().split(' ').length;if(Number.isInteger(s)&&s>0&&s<n)g.s=s;if(Array.isArray(w)&&w.length===2&&Number.isInteger(w[0])&&w[0]>0&&w[0]<n&&z(w[1]))g.w=[w[0],w[1]];if(Array.isArray(q)&&q.length===2&&z(q[0])&&(q[1]===null||z(q[1])))g.q=[q[0],q[1]];if(Array.isArray(a)&&a.every(v=>Array.isArray(v)&&v.length===6&&Number.isInteger(v[0])&&v[0]>0&&v[0]<=y.trim().split(' ').length&&[0,1,2].includes(v[1])&&z(v[2])&&z(v[3])&&zug.test(v[4])&&(v[5]===''||zug.test(v[5]))))g.a=a;return g})},
 sichern(d){try{localStorage.setItem('et-stand',JSON.stringify(ST))}catch(e){SP.voll=true}if(d)SP.dirty.add(d);clearTimeout(SP.t);SP.t=setTimeout(SP.flush,1500)},
 // Löschen: Der Zeitpunkt steht im Profil. Alles, was älter ist, verwirft jedes Gerät, sobald es davon erfährt.
 leeren(r){for(const c in ST.k)if(ST.k[c][5]<r)delete ST.k[c];for(const c in ST.g)if(ST.g[c]<r)delete ST.g[c];for(const c in ST.f)if(ST.f[c].t<r)delete ST.f[c];ST.l={}},
 loeschen(){const r=jetzt();setz({r});SP.leeren(r+1);for(let i=0;i<16;i++)SP.dirty.add('karten-'+i);SP.dirty.add('gelernt');SP.dirty.add('fehler');SP.sichern('tagebuch');SP.flush()},
 // Übertragen: der ganze Stand als Text, zum Beispiel für ein anderes Gerät oder eine andere Adresse
 code:()=>'ET1'+JSON.stringify(ST),
 // Ist der Text ein vollständiger Stand?
 gueltig(t){try{const s=JSON.parse(t.slice(3)),o=x=>x&&typeof x==='object'&&!Array.isArray(x);return t.startsWith('ET1')&&['k','p','g','l'].every(i=>o(s[i]))&&o(s.p.a)}catch(e){return false}},
 // Stand durch eine Sicherung ersetzen. Wie beim Löschen verwerfen alle Geräte, was vor diesem Zeitpunkt lag. Partien bleiben, der Elo-Verlauf dazwischen (ec) entfällt.
 ersetze(t){const s=JSON.parse(t.slice(3)),r=jetzt(),bis=Math.max(0,...(s.p.eh||[]).map(x=>x[0]));setz({r});SP.leeren(r+1);SP.lies(t);const p={ec:[bis,Date.now()]};for(const i of['me','mn','eh'])if(s.p[i]==null)p[i]=i==='mn'?0:i==='me'?300:[];setz(p);for(const i of['partien','fehler','gelernt','tagebuch'])SP.dirty.add(i);for(let i=0;i<16;i++)SP.dirty.add('karten-'+i);SP.sichern('profil')},
 lies(t){let s;try{t=t.trim();if(!t.startsWith('ET1'))return false;s=JSON.parse(t.slice(3))}catch(e){return false}
  const z=Number.isFinite,obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{},ab=(ST.p.r||0)+1,k={},g={},l={},a={},m={},fe={};
  for(const[i,c]of Object.entries(obj(s.k)))if(/^[apf][a-z0-9]+$/.test(i)&&Array.isArray(c)&&c.length===6&&c.every(z))k[i]=[...c.slice(0,5),Math.max(c[5],ab)];
  for(const[i,t]of Object.entries(obj(s.g)))if(/^[a-z0-9-]+\/[a-z0-9-]+:[wb]$/.test(i)&&z(t))g[i]=Math.max(t,ab);
  for(const[d,v]of Object.entries(obj(s.l)))if(/^\d+$/.test(d))for(const[m,n]of Object.entries(obj(v)))if(/^[a-z0-9]+$/.test(m)&&Array.isArray(n)&&n.length===2&&n.every(z))(l[d]=l[d]||{})[m]=n;
  const q=obj(s.p);for(const[i,v]of Object.entries(obj(q.a)))if(/^[a-z0-9-]+:[wb]$/.test(i)&&(v===1||Array.isArray(v)&&v.length&&v.every(x=>/^[a-z0-9-]+\/[a-z0-9-]+$/.test(x))))a[i]=v;
  const p={...ST.p,a:Object.keys(a).length?a:ST.p.a};for(const n of['elo','neu','kraft','auf','ani','me','mn','mg','uhr','warn','droh'])if(z(q[n]))p[n]=q[n];p.elo=Math.min(2,Math.max(0,p.elo|0));p.uhr=Math.min(6,Math.max(0,p.uhr|0));p.kraft=Math.min(3,Math.max(0,p.kraft|0));if(p.me!=null)p.me=Math.min(2600,Math.max(300,Math.round(p.me)));delete p.mh;const mh=SP.partienPruefen([...(Array.isArray(q.mh)?q.mh:[]),...Object.values(obj(s.m))]);for(const[n,K]of[['cl','CLAMP'],['fb','FBWS']])if(q[n]&&typeof q[n]==='object'){const c={};for(const k of K){const x=q[n][k];if(Array.isArray(x)&&z(x[0])&&z(x[1]))c[k]=[x[0],x[1]]}if(Object.keys(c).length)p[n]=c}if(p.mg&&!(p.mg>=300&&p.mg<=2600))p.mg=0;p.vor=Math.max(ST.p.vor||0,z(q.vor)?q.vor:0);
  if(z(q.me)){const eh=(Array.isArray(q.eh)?q.eh:[]).filter(x=>Array.isArray(x)&&z(x[0])&&z(x[1])&&x[1]>=300&&x[1]<=2600).map(x=>x[2]?[x[0],x[1],1]:[x[0],x[1]]);p.eh=eh.length?eloMisch(eh):eloAlt({me:p.me,mh})}
  ST.p=p;SP.nimm('karten-0',{k});for(const x of mh)m[x.t]=x;const zg=/^([a-h][1-8][a-h][1-8][qrbn]?( |$))+$/;for(const[i,x]of Object.entries(obj(s.f)))if(/^f[a-z0-9]+$/.test(i)&&x&&z(x.t)&&z(x.p)&&z(x.e)&&[0,1].includes(x.s)&&Array.isArray(x.v)&&x.v.length===2&&x.v.every(z)&&[x.z,x.u,x.b].every(y=>typeof y==='string'&&zg.test(y))&&(x.r===''||zg.test(x.r)))fe[i]={t:Math.max(x.t,ab),p:x.p,e:x.e,z:x.z,u:x.u,s:x.s,v:x.v,b:x.b,r:x.r,...(x.x?{x:1}:{})};SP.nimm('partien',{m});SP.nimm('fehler',{f:fe,r:ST.p.r||0});SP.dirty.add('partien');SP.dirty.add('fehler');SP.nimm('gelernt',{g});SP.nimm('tagebuch',{l,r:ST.p.r||0});for(let i=0;i<16;i++)SP.dirty.add('karten-'+i);SP.dirty.add('gelernt');SP.dirty.add('tagebuch');setz({});return Object.keys(k).length},
 nimm(id,d){let neu=false;if(!d)return neu;
  if(id.startsWith('karten-'))for(const c in d.k||{}){const a=ST.k[c],b=d.k[c];if(b[5]<(ST.p.r||0)){SP.dirty.add(id);continue}if(!a||b[5]>a[5]){ST.k[c]=[...b];neu=true}else if(a[5]>b[5])SP.dirty.add(id)}
  if(id==='profil'&&d.p){const v0=ST.p.vor||0,v1=d.p.vor||0,vm=Math.max(v0,v1),alt=ST.p.r||0,r=Math.max(alt,d.p.r||0);const dp=JSON.parse(JSON.stringify(d.p));if(SP.umzug(dp)){neu=true;SP.dirty.add('profil')}const ea=ST.p.eh,eb=dp.eh;if(d.p.t>ST.p.t){ST.p=dp;neu=true}if(ea||eb){const ec=ST.p.ec,m=eloMisch(ea,eb).filter(x=>!ec||x[0]<=ec[0]||x[0]>=ec[1]);if(m.length!==(ea?.length||0))neu=true;if(m.length!==(eb?.length||0))SP.dirty.add('profil');ST.p.eh=JSON.parse(JSON.stringify(m))}if(vm){ST.p.vor=vm;if(vm>v0)neu=true;if(v1<vm)SP.dirty.add('profil')}if(r){ST.p.r=r;if((d.p.r||0)<r)SP.dirty.add('profil');if(r>alt){SP.leeren(r);neu=true}}}
  if(id==='gelernt')for(const c in d.g||{})if(d.g[c]<(ST.p.r||0))SP.dirty.add(id);else if(!ST.g[c]||ST.g[c]<d.g[c]){ST.g[c]=d.g[c];neu=true}
  if(id==='tagebuch'&&(d.r||0)<(ST.p.r||0))SP.dirty.add(id);else if(id==='tagebuch')for(const t in d.l||{})for(const g in d.l[t]){const a=(ST.l[t]=ST.l[t]||{})[g];if(!a||a[0]+a[1]<d.l[t][g][0]+d.l[t][g][1]){ST.l[t][g]=[...d.l[t][g]];neu=true}}
  if(id==='partien'){for(const t in d.m||{}){const a=ST.m[t],b=d.m[t];if(!a||b.a&&!a.a){ST.m[t]=JSON.parse(JSON.stringify(b));neu=true}else if(b.q&&(!a.q||a.q[1]==null&&b.q[1]!=null)){a.q=[...b.q];neu=true}}SP.stutz();if(Object.keys(ST.m).some(t=>!d.m?.[t]||ST.m[t].a&&!d.m[t].a||ST.m[t].q&&(!d.m[t].q||ST.m[t].q[1]!=null&&d.m[t].q[1]==null)))SP.dirty.add(id)}
  if(id==='fehler'){const r=ST.p.r||0;for(const i in d.f||{}){const a=ST.f[i],b=d.f[i];if(b.t<r)continue;if(!a||b.x&&!a.x){ST.f[i]=JSON.parse(JSON.stringify(b));neu=true}}SP.stutz();if((d.r||0)<r||Object.keys(ST.f).some(i=>!d.f?.[i]||ST.f[i].x&&!d.f[i].x))SP.dirty.add(id)}
  return neu},
 inhalt(id){if(id==='profil')return{p:ST.p};if(id==='gelernt')return{g:ST.g};if(id==='tagebuch')return{l:ST.l,r:ST.p.r||0};if(id==='partien')return{m:ST.m};if(id==='fehler')return{f:ST.f,r:ST.p.r||0};const k={};for(const c in ST.k)if(SP.eimer(c)===id)k[c]=ST.k[c];return{k}},
 async flush(){if(!SP.db||SP.laeuft)return;SP.laeuft=true;try{while(SP.dirty.size){const id=[...SP.dirty][0];SP.dirty.delete(id);try{await SP.db.doc(SP.weg+'/'+id).set(JSON.parse(JSON.stringify(SP.inhalt(id))))}catch(e){SP.dirty.add(id);throw e}}SP.sag('Fortschritt gespeichert, auf allen deinen Geräten')}catch(e){SP.sag('Speichern im Konto klappt gerade nicht. Der Stand liegt auf diesem Gerät.');clearTimeout(SP.t);SP.t=setTimeout(SP.flush,30000)}SP.laeuft=false},
 sag(t){$('#sync').textContent=t},
 async start(neu){SP.lokal();SP.sag(SP.voll?'Fortschritt kann hier nicht gespeichert werden':'Fortschritt liegt auf diesem Gerät');
  try{const[u,db]=await Promise.all([window.claude?.use?.('user'),window.claude?.use?.('db')]);const id=u&&db&&await u.id();if(!id)return;SP.weg='data/users/'+id;
   db.collection(SP.weg).onSnapshot(s=>{let n=false;const da=new Set();[...s.docs].sort((a,b)=>(b.id==='profil')-(a.id==='profil')).forEach(d=>{da.add(d.id);n=SP.nimm(d.id,d.data())||n});if(s.metadata?.fromCache)return;
    if(!SP.db){SP.db=db;for(const c in ST.k)if(!da.has(SP.eimer(c)))SP.dirty.add(SP.eimer(c));if(ST.p.t&&!da.has('profil'))SP.dirty.add('profil');if(Object.keys(ST.g).length&&!da.has('gelernt'))SP.dirty.add('gelernt');if(Object.keys(ST.l).length&&!da.has('tagebuch'))SP.dirty.add('tagebuch');if(Object.keys(ST.m).length&&!da.has('partien'))SP.dirty.add('partien');if(Object.keys(ST.f).length&&!da.has('fehler'))SP.dirty.add('fehler');SP.sag('Fortschritt gespeichert, auf allen deinen Geräten')}
    if(n){try{localStorage.setItem('et-stand',JSON.stringify(ST))}catch(e){}neu()}if(SP.dirty.size)SP.flush();SI.start()},()=>SP.sag('Fortschritt liegt auf diesem Gerät'))}catch(e){}}};
addEventListener('visibilitychange',()=>{if(document.hidden)SP.flush()});

// Bewertung: 0 falsch, 1 mit Hilfe, 2 gewusst
function note(id,n){const h=tag(),t=jetzt();let c=ST.k[id];const l=(ST.l[h]=ST.l[h]||{}),z=(l[SP.dev]=l[SP.dev]||[0,0]);z[n?0:1]++;SP.dirty.add('tagebuch');
 if(!c)c=n?[h+1,1,2.3,1,0,t]:[h,0,2.2,0,1,t];
 else{c=[...c];const heute=tag(new Date(c[5]))===h;
  if(!n){c[1]=0;c[0]=h;if(!heute||c[3])c[4]++;c[2]=Math.max(1.3,c[2]-.2);c[3]=0}
  else if(c[0]<=h){ // fällig
   if(c[1]===0){c[1]=1;c[3]=Math.max(1,c[3])}
   else{c[3]++;c[1]=n===1?Math.max(1,Math.round(c[1]*1.2)):c[1]<2?3:Math.min(240,Math.round(c[1]*c[2]*(.95+Math.random()*.1)));if(n===1)c[2]=Math.max(1.3,c[2]-.1);else c[2]=Math.min(2.8,c[2]+.03)}
   c[0]=h+c[1]}
  c[5]=t}
 ST.k[id]=c;SP.sichern(SP.eimer(id))}
const faellig=id=>{const c=ST.k[id];return!!c&&c[0]<=tag()};
function setz(o){Object.assign(ST.p,o,{t:Date.now()});SP.sichern('profil')}
