// Rechnet mit Maia-3 (ONNX Runtime Web), wie wahrscheinlich Menschen verschiedener Stärke die Züge spielen.
import * as ort from './ort.js';
const GROESSE={'maia.bin':28871584,'ort.wasm':14848852},SUMME=GROESSE['maia.bin']+GROESSE['ort.wasm'];
const LAGER='maia-3-23m-int8-1';let da={},sitzung,zuege;
async function hole(f){let lager=null;try{lager=await caches.open(LAGER);const c=await lager.match(f);if(c){const b=await c.arrayBuffer();if(b.byteLength===GROESSE[f]){da[f]=b.byteLength;meldung();return b}}}catch(e){}
  const r=await fetch(f);if(!r.ok)throw Error(f);const aus=new Uint8Array(GROESSE[f]);let n=0;
  if(r.body){const l=r.body.getReader();for(;;){const{done,value}=await l.read();if(done)break;aus.set(value,n);n+=value.length;da[f]=n;meldung()}}else{const b=new Uint8Array(await r.arrayBuffer());aus.set(b);n=b.length}
  if(n!==GROESSE[f])throw Error('unvollständig: '+f);
  try{await lager?.put(f,new Response(aus.slice()))}catch(e){}
  return aus.buffer}
let zuletzt=-1;function meldung(){const p=Math.floor(Object.values(da).reduce((a,b)=>a+b,0)/SUMME*100);if(p!==zuletzt){zuletzt=p;postMessage({p})}}
// Das Rechenmodul meldet sonst bis zu 4 GB geteilten Speicher an. Safari auf iPhone und iPad lehnt das oft ab, 512 MB reichen.
const Speicher=WebAssembly.Memory;WebAssembly.Memory=function(o){return new Speicher(o.shared&&o.maximum>8192?{...o,maximum:8192}:o)};WebAssembly.Memory.prototype=Speicher.prototype;
const bereit=(async()=>{const[w,m,z]=await Promise.all([hole('ort.wasm'),hole('maia.bin'),fetch('maia-zuege.json').then(r=>r.json())]);zuege=z;
  ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=w;ort.env.logLevel='error';sitzung=await ort.InferenceSession.create(new Uint8Array(m),{executionProviders:['wasm']});postMessage({bereit:true})})();
bereit.catch(e=>postMessage({fehler:String(e)}));
// selbst/gegner: Elo der Seite am Zug und der anderen Seite. Ohne Angabe die drei Stufen des Analysebretts.
const STUFEN=[1100,1500,2100]; // Eingabewerte des Netzes, die am besten zu Lichess 1000, 1500 und 2000 passen
let kette=Promise.resolve();
onmessage=e=>{kette=kette.then(async()=>{const{id,figuren,z,selbst=STUFEN,gegner=selbst}=e.data;try{await bereit;const n=selbst.length,t=new Float32Array(n*768);for(let i=0;i<n;i++)for(const f of figuren)t[i*768+f]=1;const el=Float32Array.from(selbst);
  const o=await sitzung.run({tokens:new ort.Tensor('float32',t,[n,64,12]),elo_self:new ort.Tensor('float32',el,[n]),elo_oppo:new ort.Tensor('float32',Float32Array.from(gegner),[n])}),L=o.logits_move,b=L.dims[1];
  const r=selbst.map((_,i)=>{const w=z.map(u=>L.data[i*b+zuege[u]]),x=Math.max(...w),y=w.map(v=>Math.exp(v-x)),s=y.reduce((a,b)=>a+b,0);return y.map(v=>v/s*100)});postMessage({id,r})}catch(f){postMessage({id,r:null,fehler:String(f)})}})};
