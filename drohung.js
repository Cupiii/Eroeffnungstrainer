// Drohungen in der Partieanalyse: Was gewinnt eine Seite, wenn sie jetzt ziehen darf?
// Für die Seite, die nicht am Zug ist, wird so gerechnet, als dürfte der andere aussetzen.
// Eine Drohung ist nur, was man ohne Opfer versteht:
//  1. Matt in höchstens 3 Zügen
//  2. Schlagen, bei dem nach allem Zurückschlagen auf dem Feld Material übrig bleibt. Stockfish prüft, dass der Zug nicht an anderer Stelle verliert.
//  3. Ein sicherer Zug, nach dem eine Figur nicht mehr zu retten ist, etwa eine Gabel
const DROH={TIEFE:10,FARBE:{ich:'#1f7bff',er:'#e0304e'},
 // Dieselbe Stellung mit der anderen Seite am Zug. Bei Schach gibt es das nicht.
 pass(fen){if(new Chess(fen).in_check())return null;const f=fen.split(' ');f[1]=anders(f[1]);f[3]='-';return f.join(' ')},
 // Was die Seite am Zug durch Schlagen auf q höchstens gewinnt, wenn beide immer mit der billigsten Figur schlagen und aufhören dürfen
 tausch(c,q){const m=c.moves({verbose:true}).filter(m=>m.to===q&&m.captured).sort((a,b)=>(a.piece==='k'?99:WERT[a.piece])-(b.piece==='k'?99:WERT[b.piece]))[0];if(!m)return 0;return Math.max(0,DROH.gewinn(c.fen(),m))},
 gewinn(fen,m){const c=new Chess(fen);c.move(m);return(m.captured?WERT[m.captured]:0)+(m.promotion?WERT[m.promotion]-1:0)-DROH.tausch(c,m.to)},
 kurz:(fen,san)=>nr(fen,san).replace(/^\d+(\.|…) /,''),
 // verlust: Material, das der Gegner gerade geschlagen hat. Wer nur das zurückholt, droht nichts.
 async suche(fen,verlust,gilt){const c=new Chess(fen),s=c.turn();if(c.game_over())return null;const da=SF.merk.get(fen),r=da?.d>=DROH.TIEFE?da:await SF.frag(fen,{tiefe:DROH.TIEFE,zeit:1500,gilt});if(!r?.pv?.length||!gilt())return null;
  const erst=c.moves({verbose:true}).find(m=>uci(m)===r.pv[0]);if(!erst)return null;
  if(r.v>=2997){const n=3000-r.v;return{zug:DROH.kurz(fen,erst.san),weg:[[erst.from,erst.to]],ziel:c.SQUARES.find(q=>{const p=c.get(q);return p&&p.type==='k'&&p.color!==s}),text:n<=1?'Matt':`Matt in ${n}`}}
  const K=c.moves({verbose:true}).filter(m=>(m.captured||m.promotion==='q')&&(!m.promotion||m.promotion==='q')).map(m=>({m,g:DROH.gewinn(fen,m)})).filter(x=>x.g>=1&&x.g>verlust);
  if(K.length){let u=r.pv[0],v=r.v;if(!K.some(x=>uci(x.m)===u)){const k=await SF.frag(fen,{tiefe:DROH.TIEFE,zeit:1500,gilt,zuege:K.map(x=>uci(x.m))});if(!gilt())return null;u=k?.z;v=k?.v}
   const x=K.find(x=>uci(x.m)===u),d=n=>Math.max(-1000,Math.min(1000,n));
   if(x&&d(v)>=d(r.v)-200)return{zug:DROH.kurz(fen,x.m.san),weg:[[x.m.from,x.m.to]],ziel:x.m.to,text:DROH.beute(x)}}
  return DROH.still(fen,r.pv)},
 // Stiller Zug, der sicher steht und danach eine Figur gewinnt
 still(fen,pv){const c=new Chess(fen),s=c.turn(),erst=c.moves({verbose:true}).find(m=>uci(m)===pv[0]);if(!erst)return null;
  if(erst.captured||erst.promotion||pv.length<3)return null;const z=new Chess(fen);z.move(erst);if(DROH.tausch(z,erst.to)>0)return null;if(!zieh(z,pv[1]))return null;const f=z.fen(),zwei=z.moves({verbose:true}).find(m=>uci(m)===pv[2]);if(!zwei?.captured)return null;
  const alt=c.get(zwei.to),g=DROH.gewinn(f,zwei),netto=material(f,s)-material(fen,s)+g;if(!alt||alt.color===s||alt.type!==zwei.captured||g<2||netto<2)return null;
  return{zug:`${DROH.kurz(fen,erst.san)}</b> und <b>${DROH.kurz(f,zwei.san)}`,weg:[[erst.from,erst.to],[zwei.from,zwei.to]],ziel:zwei.to,text:DROH.beute({m:zwei,g})}},
 beute({m,g}){const N=t=>NAME[t];if(m.promotion)return'Umwandlung';return g===WERT[m.captured]?N(m.captured):g===WERT[m.captured]-WERT[m.piece]?`${N(m.captured)} gegen ${N(m.piece)}`:'Material'},
 zeile(x,wer,dran){const k=`<i class="${wer}"></i>`,n=wer==='ich'?'Du':'Maia';if(x===undefined)return`<span>${k}${n}: …</span>`;if(!x)return`<span class="m">${k}${n}: keine Drohung</span>`;
  return`<span>${k}${wer==='ich'?dran?'Du kannst':'Du drohst':dran?'Maia kann':'Maia droht'} <b>${x.zug}</b> (${x.text})</span>`}};
