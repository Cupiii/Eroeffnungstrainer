// Lösungen für den CLAMP-Trainer. Rechnet auf einem einfachen Brett (64 Felder, 0 = a8), ohne Stockfish.
// Jede Antwort: {muss: Map(Feld -> Erklärung), egal: Map(Feld -> Erklärung)}. „egal“ sind Grenzfälle, die weder fehlen noch falsch sein können.
// Methode: CM Dr. Can Kabadayi (Checks, Loose pieces, Alignments, Mobility restrictions, Passed pawns)
const CR=(()=>{const W={p:1,n:3,b:3,r:5,q:9,k:100},LIN={b:[[1,1],[1,-1],[-1,1],[-1,-1]],r:[[1,0],[-1,0],[0,1],[0,-1]]};LIN.q=[...LIN.b,...LIN.r];
 const SPR=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]],feld=i=>'abcdefgh'[i%8]+(8-(i>>3)),nr_=q=>(8-q[1])*8+q.charCodeAt(0)-97,ander=s=>s==='w'?'b':'w';
 const lies=fen=>{const b=Array(64).fill(null);let i=0;for(const z of fen.split(' ')[0]){if(z==='/')continue;if(z>'0'&&z<'9'){i+=+z;continue}b[i++]={c:z<'a'?'w':'b',t:z.toLowerCase()}}return b};
 const auf=(x,y)=>x>=0&&x<8&&y>=0&&y<8;
 // Felder der Seite s, die q direkt angreifen oder decken
 function an(b,q,s){const x=q%8,y=q>>3,r=[];const d=s==='w'?1:-1;for(const e of[-1,1])if(auf(x+e,y+d)){const p=b[(y+d)*8+x+e];if(p&&p.c===s&&p.t==='p')r.push((y+d)*8+x+e)}
  for(const[e,f]of SPR)if(auf(x+e,y+f)){const i=(y+f)*8+x+e,p=b[i];if(p&&p.c===s&&p.t==='n')r.push(i)}
  for(const[e,f]of LIN.q){let X=x+e,Y=y+f,n=1;for(;auf(X,Y);X+=e,Y+=f,n++){const i=Y*8+X,p=b[i];if(!p)continue;if(p.c===s&&(p.t==='q'||p.t===(e&&f?'b':'r')||p.t==='k'&&n===1))r.push(i);break}}return r}
 const koenig=(b,s)=>b.findIndex(p=>p&&p.c===s&&p.t==='k'),schach=(b,s)=>an(b,koenig(b,s),ander(s)).length>0;
 const setz_=(b,v,n)=>{const c=b.slice();c[n]=c[v];c[v]=null;if(c[n].t==='p'&&(n<8||n>55))c[n]={c:c[n].c,t:'q'};return c};
 // Was s durch Schlagen auf q höchstens gewinnt (billigste Figur zuerst, aufhören erlaubt, Fesselungen zählen)
 function tausch(b,q,s){const z=b[q];if(!z)return 0;const A=an(b,q,s).sort((i,j)=>W[b[i].t]-W[b[j].t]);for(const i of A){const c=setz_(b,i,q);if(schach(c,s))continue;return Math.max(0,W[z.t]-tausch(c,q,ander(s)))}return 0}
 // Legale Züge ohne Rochade und en passant
 function zuege(b,s){const Z=[];b.forEach((p,i)=>{if(!p||p.c!==s)return;const x=i%8,y=i>>3,N=[];if(p.t==='p'){const d=s==='w'?-1:1,g=i+8*d;if(g>=0&&g<64&&!b[g]){N.push(g);if(y===(s==='w'?6:1)&&!b[g+8*d])N.push(g+8*d)}for(const e of[-1,1])if(auf(x+e,y+d)&&b[g+e]&&b[g+e].c!==s)N.push(g+e)}
   else if(p.t==='n'||p.t==='k'){for(const[e,f]of p.t==='n'?SPR:LIN.q)if(auf(x+e,y+f)){const j=(y+f)*8+x+e;if(b[j]?.c!==s)N.push(j)}}
   else for(const[e,f]of LIN[p.t])for(let X=x+e,Y=y+f;auf(X,Y);X+=e,Y+=f){const j=Y*8+X;if(b[j]?.c===s)break;N.push(j);if(b[j])break}
   for(const n of N){const c=setz_(b,i,n);if(!schach(c,s))Z.push({v:i,n,c,p})}});return Z}
 // Angreifer und Verteidiger zählen. dahinter: auch Figuren in zweiter Reihe (Batterien)
 function zahl_(b,q,s,dahinter){if(!dahinter)return an(b,q,s).length;let c=b.slice(),n=0;for(;;){const A=an(c,q,s);if(!A.length)return n;n+=A.length;A.forEach(i=>c[i]=null)}}
 const sicher=(c,n,s,bekommen)=>tausch(c,n,ander(s))<=bekommen;
 const neu_=()=>({muss:new Map(),egal:new Map()}),dazu=(r,k,q,t)=>{q=feld(q);if(k==='egal'&&r.muss.has(q))return;if(k==='muss')r.egal.delete(q);if(!r[k].has(q))r[k].set(q,t)};
 const F={
  // Zielfelder aller Züge, mit denen s Schach gibt. Abzugsschachs sind Grenzfälle, weil das Zielfeld nichts mit dem Schach zu tun hat.
  C(b,s){const r=neu_(),o=ander(s);for(const z of zuege(b,s)){const A=an(z.c,koenig(z.c,o),s);if(!A.length)continue;dazu(r,A.includes(z.n)?'muss':'egal',z.n,{pfeil:[feld(z.v)+feld(z.n)],art:A.includes(z.n)?'schach':'abzug',fig:z.p.t,gut:sicher(z.c,z.n,s,b[z.n]?W[b[z.n].t]:0)})}return r},
  // Figuren von s (ohne König und Bauern) mit mindestens so vielen Angreifern wie Verteidigern
  L(b,s){const r=neu_(),o=ander(s);b.forEach((p,i)=>{if(!p||p.c!==s||p.t==='k')return;const a=zahl_(b,i,o),v=zahl_(b,i,s),a2=zahl_(b,i,o,1),v2=zahl_(b,i,s,1),t={art:'lose',a,v,fig:p.t};
    if(p.t==='p'){dazu(r,'egal',i,{...t,art:'bauer'});return}const e=a>=v,z=a2>=v2;if(e&&z)dazu(r,'muss',i,t);else if(e||z||tausch(b,i,o)>0)dazu(r,'egal',i,t)});return r},
  // Zwei Figuren von s auf einer Linie, die eine Linienfigur des Gegners jetzt oder mit einem sicheren Zug ausnutzt
  A(b,s){const r=neu_(),o=ander(s),pruef=(c,i,zug)=>{const S=c[i];if(!LIN[S.t])return;for(const[e,f]of LIN[S.t]){const T=[];for(let X=i%8+e,Y=(i>>3)+f;auf(X,Y)&&T.length<2;X+=e,Y+=f)if(c[Y*8+X])T.push(Y*8+X);if(T.length<2)continue;const[v,h]=T.map(j=>c[j]);if(v.c!==s||h.c!==s||v.t==='p'||h.t==='p')continue;
     const wv=W[v.t],wh=W[h.t],w=W[S.t],lh=!an(c,T[1],s).length,fess=h.t==='k'||wh>w&&wh>wv,spie=(v.t==='k'||wv>w)&&(lh||wh>w),t={art:fess?'fesselung':'spiess',fig:S.t,von:feld(i),zug:zug&&feld(zug.v)+feld(zug.n),paar:T.map(feld),pfeil:[...(zug?[feld(zug.v)+feld(zug.n)]:[]),feld(i)+feld(T[1])]};
     if(fess||spie)T.forEach(j=>dazu(r,'muss',j,t));else if(lh)T.forEach(j=>dazu(r,'egal',j,t))}};
    b.forEach((p,i)=>{if(p&&p.c===o)pruef(b,i)});for(const z of zuege(b,o))if(LIN[z.p.t]&&!b[z.n]&&sicher(z.c,z.n,o,0))pruef(z.c,z.n,z);return r},
  // Figuren von s, die der Gegner mit einem Zug fängt: Danach greift etwas Billigeres an, und keine Antwort rettet sie (wegziehen, dazwischenstellen, schlagen).
  // Züge mit Schach zählen nicht, das wären Gabeln.
  M(b,s){const r=neu_(),o=ander(s),flucht=(c,i)=>zuege(c,s).filter(z=>z.v===i&&sicher(z.c,z.n,s,c[z.n]?W[c[z.n].t]:0)),K=[];
    b.forEach((p,i)=>{if(!p||p.c!==s||p.t==='k'||p.t==='p')return;const n=flucht(b,i).length;if(!n)dazu(r,'egal',i,{art:'eng',fig:p.t});if(n<=3)K.push(i)});
    const droht=(c,i)=>{const A=an(c,i,o).filter(j=>W[c[j].t]<W[c[i].t]);return A.length&&tausch(c,i,o)>0&&!schach(c,s)&&!zuege(c,s).some(z=>tausch(z.c,z.v===i?z.n:i,o)<=(c[z.n]?W[c[z.n].t]:0))};
    for(const i of K)if(droht(b,i))dazu(r,'muss',i,{art:'gefangen',fig:b[i].t,pfeil:[feld(an(b,i,o).sort((x,y)=>W[b[x].t]-W[b[y].t])[0])+feld(i)]});
    if(K.length)for(const z of zuege(b,o)){if(!sicher(z.c,z.n,o,b[z.n]?W[b[z.n].t]:0))continue;for(const i of K)if(i!==z.n&&!r.muss.has(feld(i))&&droht(z.c,i))dazu(r,'muss',i,{art:'fang',fig:b[i].t,zug:feld(z.v)+feld(z.n),zfig:z.p.t,pfeil:[feld(z.v)+feld(z.n)]})}return r},
  P(b,s){const r=neu_(),o=ander(s),d=s==='w'?-1:1;b.forEach((p,i)=>{if(!p||p.c!==s||p.t!=='p')return;const x=i%8,y=i>>3;for(let Y=y+d;Y>=0&&Y<8;Y+=d)for(const e of[-1,0,1])if(auf(x+e,Y)&&b[Y*8+x+e]?.c===o&&b[Y*8+x+e].t==='p')return;
    for(let Y=y+d;Y>=0&&Y<8;Y+=d)if(b[Y*8+x]?.c===s&&b[Y*8+x].t==='p'){dazu(r,'egal',i,{art:'doppel'});return}dazu(r,'muss',i,{art:'frei',rest:s==='w'?y:7-y})});return r}};
 return{alle(fen){const b=lies(fen);return Object.fromEntries(['w','b'].map(s=>[s,Object.fromEntries('CLAMP'.split('').map(k=>[k,F[k](b,s)]))]))},schach(fen){const b=lies(fen);return schach(b,'w')||schach(b,'b')},zuege:(fen,s)=>zuege(lies(fen),s).map(z=>feld(z.v)+feld(z.n))}})();
if(typeof module!=='undefined')module.exports=CR;
