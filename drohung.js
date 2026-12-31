// Drohungen in der Partieanalyse: Was gewinnt eine Seite, wenn sie jetzt ziehen darf?
// Für die Seite, die nicht am Zug ist, rechnet Stockfish so, als dürfte der andere aussetzen.
// Gezeigt wird nur Handfestes: Matt, Materialgewinn oder Umwandlung.
const DROH={TIEFE:10,FARBE:{ich:'#1f7bff',er:'#e0304e'},GEWINN:{p:'einen Bauern',n:'einen Springer',b:'einen Läufer',r:'einen Turm',q:'die Dame'},
 // Dieselbe Stellung mit der anderen Seite am Zug. Bei Schach gibt es das nicht.
 pass(fen){if(new Chess(fen).in_check())return null;const f=fen.split(' ');f[1]=anders(f[1]);f[3]='-';return f.join(' ')},
 // r: Ergebnis von Stockfish zu fen, zuletzt: letzter Zug der Partie, wenn die Seite wirklich am Zug ist
 lies(fen,r,zuletzt){if(!r?.pv?.length)return null;const c=new Chess(fen),s=c.turn(),a=material(fen,s),Z=[],G=[];for(const u of r.pv.slice(0,6)){const m=zieh(c,u);if(!m)break;Z.push(m);if(Z.length%2===0||c.game_over())G.push(material(c.fen(),s)-a)}
  if(!Z.length)return null;const e=Z[0],x={zug:nr(fen,e.san).replace(/^\d+(\.|…) /,''),weg:[[e.from,e.to]]};
  if(r.v>=2900){const n=3000-r.v;if(n>6)return null;const b=new Chess(fen);x.ziel=b.SQUARES.find(q=>{const p=b.get(q);return p&&p.type==='k'&&p.color!==s});x.text=n<=1?'Matt':`Matt in ${n} Zügen`;x.matt=true;return x}
  const g=G.length>1?Math.min(...G.slice(1)):G[0]??(r.v>=100&&e.captured?WERT[e.captured]:0);// Ein stiller Zug muss mehr als einen Bauern bringen, sonst ist es keine echte Drohung
  if(g<(e.captured||e.promotion?1:2))return null;
  const eig=Z.filter((m,i)=>i%2===0&&i<4),vor=new Chess(fen),steht=m=>{const p=vor.get(m.to);return p&&p.color!==s&&p.type===m.captured};
  // Ziel ist nur eine Figur, die jetzt schon dort steht. Was erst durch einen Abtausch hinkommt, zählt nicht.
  // Ein späteres Ziel zählt nur, wenn es wirklich gewonnen und nicht nur getauscht wird.
  const f=eig.filter(m=>m.captured&&steht(m)&&(m===e||!e.captured||g>=WERT[m.captured])).sort((p,q)=>WERT[q.captured]-WERT[p.captured])[0],um=eig.find(m=>m.promotion);
  if(um&&g>=6){x.ziel=um.to;x.text='wandelt einen Bauern um'}else if(f){x.ziel=f.to;x.text=WERT[f.captured]===g||f.captured==='q'&&g>=8?'gewinnt '+DROH.GEWINN[f.captured]:'gewinnt Material'}else return null;
  // Zurückschlagen ist keine Drohung
  if(zuletzt&&e.captured&&e.to===zuletzt.slice(2,4)&&f===e)return null;
  if(x.ziel!==e.to){const m=um&&g>=6?um:f;if(m!==e)x.weg.push([m.from,m.to])}return x},
 zeile(x,wer,dran){const k=`<i class="${wer}"></i>`,n=wer==='ich'?'Du':'Maia';if(x===undefined)return`<span>${k}${n}: …</span>`;if(!x)return`<span class="m">${k}${n}: keine Drohung</span>`;
  const v=wer==='ich'?dran?'Du kannst':'Du drohst':dran?'Maia kann':'Maia droht';return`<span>${k}${v} <b>${x.zug}</b>${x.matt?`: ${x.text}`:`, ${x.text}`}</span>`}};
