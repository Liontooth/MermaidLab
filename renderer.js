const versions = new Set(['11.17.2','12.4.1','13.0.0-beta.6']);
const version = new URLSearchParams(location.search).get('version');
const out = document.getElementById('out');
const error = document.getElementById('error');
let enginePromise, queue = Promise.resolve(), count = 0;
function load() {
  if (!versions.has(version)) throw Error('Unknown engine version');
  if (!enginePromise) enginePromise = import(`https://cdn.jsdelivr.net/npm/mermaid@${version}/dist/mermaid.esm.min.mjs`).then(m => {
    const engine = m.default || m;
    if (typeof engine.render !== 'function' || typeof engine.initialize !== 'function') throw Error('Required API unavailable');
    return engine;
  }).catch(e => {enginePromise = null; throw e;});
  return enginePromise;
}
function send(message) { parent.postMessage({...message,version},location.origin); }
async function render(msg) {
  const {id,source,theme} = msg;
  let stage = 'load', start;
  out.replaceChildren(); error.textContent = '';
  document.body.classList.toggle('dark',theme === 'dark');
  try {
    const engine = await load();
    stage = 'initialize';
    engine.initialize({startOnLoad:false,securityLevel:'strict',theme:theme === 'dark'?'dark':'default'});
    stage = 'render'; start = performance.now();
    const result = await engine.render(`lab-${++count}`,source);
    const ms = performance.now()-start;
    stage = 'insert';
    if (typeof result.svg !== 'string') throw Error('No SVG returned');
    out.innerHTML = result.svg;
    if (!out.querySelector('svg')) throw Error('No SVG element returned');
    stage = 'bind';
    if (typeof result.bindFunctions === 'function') result.bindFunctions(out);
    send({type:'result',id,ok:true,ms,svg:result.svg,warnings:Array.isArray(result.warnings)?result.warnings:[],binding:typeof result.bindFunctions==='function'});
  } catch(e) {
    out.replaceChildren(); error.textContent = `${stage}: ${e?.message || String(e)}`;
    send({type:'result',id,ok:false,stage,error:error.textContent,code:e?.code,line:e?.line,column:e?.column});
  }
}
window.addEventListener('message',e=>{
  if(e.origin!==location.origin || e.source!==parent || e.data?.type!=='render')return;
  queue=queue.then(()=>render(e.data)).catch(console.error);
});
send({type:'ready'});
