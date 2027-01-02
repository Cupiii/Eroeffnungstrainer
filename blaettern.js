// Blättern während einer Partie: nur ansehen, keine Bewertung. Liegt unter dem Brett in #zug.
// ms: Züge der Partie [uci, Anzeige, …]. F: Stellung nach jedem Halbzug. i: gezeigter Halbzug, ms.length = aktuelle Stellung
const BL={ms:null,F:[],i:0,
 an(ms){BL.ms=ms;BL.F=[{fen:new Chess().fen(),u:null}];BL.neu();$('#zug').onclick=e=>{const b=e.target.closest('[data-bl]');if(!b||!BL.ms)return;const w=b.dataset.bl;BL.geh(w==='-'?BL.i-1:w==='+'?BL.i+1:w==='>'?BL.ms.length:+w)};taste=d=>BL.geh(BL.i+d)},
 aus(){if(!BL.ms)return;BL.ms=null;B.rueck=false;$('#bw').classList.remove('rueck');$('#zug').onclick=null;$('#zug').innerHTML='';taste=null},
 // Züge haben sich geändert: nur ergänzen oder kürzen, was anders ist
 neu(){const m=BL.ms,F=BL.F;let k=1;while(k<F.length&&k<=m.length&&F[k].u===m[k-1][0])k++;F.length=k;for(;k<=m.length;k++){const c=new Chess(F[k-1].fen);zieh(c,m[k-1][0]);F.push({fen:c.fen(),u:m[k-1][0]})}
  $('#zug').innerHTML=`<div class="bl"><button class="k" data-bl="-" aria-label="Einen Zug zurück">‹</button><div id="bls">${m.length?m.map((x,j)=>`${j%2?'':`<span>${j/2+1}.</span>`}<button data-bl="${j+1}">${x[1]}</button>`).join(''):'<span>Noch kein Zug</span>'}</div><button class="k" data-bl="+" aria-label="Einen Zug vor">›</button><button class="k" data-bl="&gt;" aria-label="Zurück zur laufenden Partie">»</button></div>`;BL.jetzt()},
 // Das Brett zeigt wieder die laufende Partie
 jetzt(){if(!BL.ms)return;BL.i=BL.ms.length;BL.stand()},
 stand(){const n=BL.ms.length,i=BL.i,z=$('#zug'),s=$('#bls');B.rueck=i<n;$('#bw').classList.toggle('rueck',i<n);if(!s)return;const k=w=>z.querySelector(`.bl>[data-bl="${w}"]`);k('-').disabled=!i;k('+').disabled=k('>').disabled=i>=n;k('>').classList.toggle('los',i<n);
  let da=null;s.querySelectorAll('button').forEach(b=>{const x=+b.dataset.bl===i;b.classList.toggle('an',x);if(x){b.setAttribute('aria-current','true');da=b}else b.removeAttribute('aria-current')});s.scrollLeft=da?da.offsetLeft-s.offsetLeft-(s.clientWidth-da.offsetWidth)/2:0},
 geh(i){if(!BL.ms)return;i=Math.max(0,Math.min(BL.ms.length,i));if(i===BL.i)return;BL.i=i;B.zeig(BL.F[i].fen,BL.F[i].u);BL.stand()}};
