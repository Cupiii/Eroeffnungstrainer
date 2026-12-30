// Auswertung einer geprüften Partie: Genauigkeit, Zugklassen, Phasen und geschätzte Spielstärke.
// D: {p, H Stellungen, W Werte aus Sicht von Weiß, E Stockfish-Ergebnisse, G Güte} wie in partien.js
const MITTEL=a=>a.reduce((x,y)=>x+y,0)/a.length;
const seiteVon=(D,j)=>D.H[j-1].fen.split(' ')[1]; // wer Halbzug j gespielt hat
const verlustVon=(D,j)=>(seiteVon(D,j)==='w'?1:-1)*(chance(D.W[j-1])-chance(D.W[j]));
// Genauigkeit je Zug und je Partie nach der offenen Formel von Lichess: Verlust an Gewinnchance, in spannenden Phasen stärker gewichtet
const zugGenau=v=>Math.max(0,Math.min(100,103.1668*Math.exp(-.04354*Math.max(0,v))-3.1669+1));
function genauigkeit(D,s){const w=D.W.map(chance),n=w.length-1,g=Math.max(2,Math.min(8,Math.floor(n/10))),A=[],K=[];
 for(let j=1;j<=n;j++){if(seiteVon(D,j)!==s)continue;const a=Math.max(0,Math.min(j-g+1,w.length-g)),f=w.slice(a,a+g),m=MITTEL(f);A.push(zugGenau(verlustVon(D,j)));K.push(Math.max(.5,Math.min(12,Math.sqrt(MITTEL(f.map(x=>(x-m)**2))))))}
 if(!A.length)return null;const ks=K.reduce((x,y)=>x+y,0);return(A.reduce((x,a,i)=>x+a*K[i],0)/ks+A.length/A.reduce((x,a)=>x+1/Math.max(1,a),0))/2}
// Spielstärke: Welche Elo passt am besten zu deinen Zügen? Maia sagt für mehrere Stufen, wie wahrscheinlich jeder Zug ist.
// Geeicht am 30.12.2026 mit 36 Partien Maia gegen Maia: im Mittel rund 140 Elo daneben. Aus der Genauigkeit allein geht es nicht.
const STUFEN_ELO=[300,600,1200,1800,2400],MIND_ZUEGE=15;
async function spielstaerke(D,s,ab,lebt,melde){const Z=[];for(let j=ab+1;j<D.H.length;j++)if(seiteVon(D,j)===s)Z.push(j);if(Z.length<MIND_ZUEGE)return 0;
 const L=STUFEN_ELO.map(()=>0);for(let i=0;i<Z.length;i++){if(!lebt())return null;melde(i,Z.length);const j=Z[i],r=await MAIA.rechne(D.H[j-1].fen,{selbst:STUFEN_ELO,gegner:STUFEN_ELO});if(!r)return null;
  const u=D.H[j].last,k=r.z.findIndex(x=>x===u||x.slice(0,4)===u.slice(0,4)&&(x[4]||'')===(u[4]||''));if(k>=0)STUFEN_ELO.forEach((_,e)=>L[e]+=Math.log(Math.max(1e-4,r.r[e][k]/100)))}
 // Mittelwert über alle Elo-Werte, gewichtet mit ihrer Wahrscheinlichkeit
 const mx=Math.max(...L);let a=0,b=0;for(let e=STUFEN_ELO[0];e<=2600;e+=20){let k=STUFEN_ELO.findIndex(x=>x>=e);const y=k<0?L.at(-1):k===0?L[0]:L[k-1]+(L[k]-L[k-1])*(e-STUFEN_ELO[k-1])/(STUFEN_ELO[k]-STUFEN_ELO[k-1]),w=Math.exp(y-mx);a+=w*e;b+=w}
 return Math.round(a/b/50)*50}

// ---------- Zugklassen ----------
const KLASSEN=[['opfer','Starkes Opfer','!!'],['stark','Einziger guter Zug','!'],['best','Bester Zug',''],['gut','Guter Zug',''],['buch','Buchzug',''],['q1','Ungenauigkeit','?!'],['q2','Fehler','?'],['q3','Patzer','??']];
const WERT={p:1,n:3,b:3,r:5,q:9,k:0},material=(fen,s)=>[...fen.split(' ')[0]].reduce((a,z)=>{const v=WERT[z.toLowerCase()];return v?a+((z<'a')===(s==='w')?v:-v):a},0);
// Gibt der Zug Material her, das der Gegner laut Stockfish auch nimmt, und steht man trotzdem gut?
function istOpfer(D,j){const s=seiteVon(D,j),t=s==='w'?1:-1,r=D.E[j]?.pv;if(!r?.[1]||chance(t*D.W[j])<50||chance(t*D.W[j-1])>90)return false;if(new Chess(D.H[j-1].fen).in_check())return false;const c=new Chess(D.H[j].fen),m=zieh(c,r[0]);if(!m?.captured||!zieh(c,r[1]))return false;
 // Ein Abtausch ist kein Opfer: vom Stand vor dem Gegnerzug aus rechnen
 return material(c.fen(),s)-Math.min(material(D.H[j-1].fen,s),material(D.H[Math.max(0,j-2)].fen,s))<=-2}
function klasse(D,j,buch){const g=D.G[j];if(j<=buch)return'buch';if(g)return g[4];const v=D.E[j-1],best=v?.z===D.H[j].last||D.W[j]!=null&&Math.abs(D.W[j])===3000&&!D.E[j];
 if(!best)return'gut';if(istOpfer(D,j))return'opfer';
 const schlaegtZurueck=j>1&&D.H[j].last.slice(2,4)===D.H[j-1].last.slice(2,4);
 return v?.v2!=null&&!schlaegtZurueck&&chance(v.v)-chance(v.v2)>=15&&chance(v.v)>=25?'stark':'best'}
// Der Gegner patzt oder macht einen Fehler, und man nutzt es nicht
const verpasst=(D,j)=>j>1&&['q2','q3'].includes(D.G[j]?.[4])&&['q2','q3'].includes(D.G[j-1]?.[4]);
const phaseVon=(D,j)=>D.H[j-1].fen.split(' ')[0].replace(/[^nbrq]/gi,'').length<=6?2:j<=20?0:1;
function auswertung(D){const ab=D.p.s||0,buch=buchWeg(D.H.slice(0,31),alleSysteme()).j,A={ab,K:[],S:{}};
 for(let j=ab+1;j<D.H.length;j++)A.K[j]=klasse(D,j,buch);
 for(const s of['w','b']){const J=[...A.K.keys()].filter(j=>A.K[j]&&seiteVon(D,j)===s),ph=[0,1,2].map(i=>{const x=J.filter(j=>phaseVon(D,j)===i);if(x.length<2)return null;const g=x.map(j=>zugGenau(verlustVon(D,j)));return(MITTEL(g)+g.length/g.reduce((a,y)=>a+1/Math.max(1,y),0))/2});
  const T=ab?{...D,H:D.H.slice(ab),W:D.W.slice(ab)}:D;
  A.S[s]={g:genauigkeit(T,s),z:Object.fromEntries(KLASSEN.map(([k])=>[k,J.filter(j=>A.K[j]===k)])),v:J.filter(j=>verpasst(D,j)),ph}}
 return A}
const note_=g=>g>=85?['Stark','ja']:g>=65?['Solide','']:['Üben','nein'];
// Zahl als Knopf: springt nacheinander zu diesen Zügen
function auswertungHtml(D,A,elo){const i=A.S[D.p.f],m=A.S[anders(D.p.f)],pr=g=>g==null?'–':Math.round(g)+' %',kn=(J,s,k)=>J.length?`<button data-kl="${s}:${k}" aria-label="${J.length}, zeigen">${J.length}</button>`:'<span class="m">0</span>';
 const reihe=(l,n,r,art='')=>`<div class="${art}">${l}<span>${n}</span>${r}</div>`;
 return`<div class="aw"><h3>Auswertung</h3><div class="aw0"><div><strong>${pr(i.g)}</strong><span>deine Genauigkeit</span></div><div><strong>${pr(m.g)}</strong><span>Maias Genauigkeit</span></div></div>
 <p id="awe">${elo}</p>
 <div class="awk"><div class="kopf"><b>Du</b><span></span><b>Maia</b></div>${KLASSEN.map(([k,n,z])=>reihe(kn(i.z[k],'i',k),`<i class="kl ${k}"></i>${n}${z?` <b>${z}</b>`:''}`,kn(m.z[k],'m',k))).join('')}${reihe(kn(i.v,'i','v'),'davon verpasste Chance',kn(m.v,'m','v'),'unter')}</div>
 <h3>Nach Phasen</h3><div class="awk">${['Eröffnung','Mittelspiel','Endspiel'].map((n,x)=>{const z=g=>g==null?'<span class="m">–</span>':`<span class="nt ${note_(g)[1]}">${note_(g)[0]}</span>`;return reihe(z(i.ph[x]),n,z(m.ph[x]))}).join('')}</div>
 <p class="m s">Tippe auf eine Zahl, um die Züge am Brett zu sehen. „Verpasste Chance“ heißt: Der andere hat gepatzt, und der Fehler blieb unbestraft.</p></div>`}
const eloText=(e,p)=>e==null?'Spielstärke: konnte nicht geschätzt werden.':e===0?`Spielstärke: Für eine Schätzung braucht es mindestens ${MIND_ZUEGE} eigene Züge.`:`Du hast etwa wie <b>Elo ${e}</b> gespielt, Maia hatte ${p.elo}. <span class="m s">Grobe Schätzung aus einer Partie, 200 Punkte Abweichung sind normal.</span>`;
