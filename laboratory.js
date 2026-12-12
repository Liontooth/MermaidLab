const versions=['11.17.2','12.4.1','13.0.0-beta.6'];
const $=id=>document.getElementById(id);
const panels=new Map(), pending=new Map();
let gallery=[], report=[], serial=0, busy=false;
const fallback='flowchart LR\n  A[Perception] --> B[Evaluation]\n  B --> C[Action]\n  C --> D[Feedback]\n  D --> A';
function extract(text){
  const result=[]; let heading='Diagram';
  const pattern=/^={2,}\s*(.*?)\s*={2,}\s*$|<mermaid\b[^>]*>([\s\S]*?)<\/mermaid>|<syntaxhighlight\b[^>]*>([\s\S]*?)<\/syntaxhighlight>/gmi;
  for(const m of text.matchAll(pattern)){
    if(m[1]!==undefined){heading=m[1];continue;}
    const source=(m[2]??m[3]).trim();
    if(!source)continue;
    const custom=/^(radial|radar|ellipsoid)(?:\s|$)/.test(source);
    result.push({name:heading+(custom?' [custom - excluded]':m[3]!==undefined?' [experimental]':''),source,custom,experimental:m[3]!==undefined});
  }
  return result;
}
function setGallery(items){
  gallery=items; $('example').replaceChildren();
  gallery.forEach((d,i)=>{const o=new Option(d.name,i);o.disabled=d.custom;$('example').add(o);});
  const first=gallery.findIndex(d=>!d.custom);
  if(first>=0){$('example').value=String(first);$('source').value=gallery[first].source;}
  $('status').textContent=`${gallery.filter(d=>!d.custom).length} upstream candidates; ${gallery.filter(d=>d.custom).length} custom diagrams excluded from upstream tests.`;
}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function createFrame(p){
  const frame=document.createElement('iframe');frame.title=`Mermaid ${p.version}`;
  p.ready=new Promise(resolve=>p.readyResolve=resolve);
  p.frame?.remove();p.frame=frame;p.container.append(frame);
  frame.src=`renderer.html?version=${encodeURIComponent(p.version)}`;
}
window.addEventListener('message',e=>{
  if(e.origin!==location.origin)return;
  const msg=e.data,p=panels.get(msg?.version);
  if(!p||e.source!==p.frame.contentWindow)return;
  if(msg.type==='ready'){p.readyResolve();return;}
  if(msg.type==='result'){
    const job=pending.get(msg.id);
    if(job&&job.version===p.version){pending.delete(msg.id);job.resolve(msg);}
  }
});
for(const version of versions){
  const container=document.createElement('article');container.className='panel';
  const h=document.createElement('h2');h.textContent=version;
  const status=document.createElement('p');status.textContent='Ready to test';
  const save=document.createElement('button');save.textContent='Save SVG';save.disabled=true;
  const p={version,container,status,save,last:null};panels.set(version,p);
  save.onclick=()=>{if(p.last?.ok)download(`mermaid-${version}.svg`,p.last.svg,'image/svg+xml');};
  container.append(h,status,save);$('panels').append(container);createFrame(p);
}
function timeout(promise,ms){let timer;return Promise.race([promise,new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('Timed out')),ms))]).finally(()=>clearTimeout(timer));}
async function runOne(p,source,theme){
  const id=++serial;p.status.textContent='Rendering...';p.save.disabled=true;p.last=null;
  let result;
  try{
    await timeout(p.ready,10000);
    result=await timeout(new Promise(resolve=>{pending.set(id,{version:p.version,resolve});p.frame.contentWindow.postMessage({type:'render',id,source,theme},location.origin);}),45000);
  }catch(e){pending.delete(id);result={ok:false,stage:'transport/timeout',error:String(e)};createFrame(p);}
  p.last=result;p.status.textContent=result.ok?`PASS - ${result.ms.toFixed(1)} ms${result.warnings?.length?' - '+result.warnings.length+' warning(s)':''}`:`FAIL - ${result.error}`;p.status.className=result.ok?'pass':'fail';p.save.disabled=!result.ok;
  const {svg,...summary}=result;return summary;
}
function normalized(s){s=s.replace(/\r\n?/g,'\n').replace(/^\n+/,'');return $('normalize').checked?s.replace(/\u00a0/g,' '):s;}
async function test(item){
  const source=normalized(item.source),theme=$('theme').value;
  const results=await Promise.all(versions.map(v=>runOne(panels.get(v),source,theme)));
  const entry={name:item.name,source,theme,normalizedNBSP:$('normalize').checked,results:Object.fromEntries(versions.map((v,i)=>[v,results[i]]))};report.push(entry);
  const tr=document.createElement('tr'), name=document.createElement('th');name.textContent=item.name;tr.append(name);
  for(const r of results){const td=document.createElement('td');td.className=r.ok?'pass':'fail';td.textContent=r.ok?`PASS ${r.ms.toFixed(1)} ms`:`FAIL: ${r.error}`;tr.append(td);}$('results').append(tr);
}
async function run(items){if(busy)return;busy=true;report=[];$('results').replaceChildren();for(const id of ['render','batch','file','example','theme','normalize','export','source'])$(id).disabled=true;
  try{for(let i=0;i<items.length;i++){$('status').textContent=`Testing ${i+1}/${items.length}: ${items[i].name}`;await test(items[i]);} $('status').textContent=`Completed ${items.length} examples (${items.length*versions.length} engine tests).`;}
  finally{busy=false;for(const id of ['render','batch','file','example','theme','normalize','source'])$(id).disabled=false;$('export').disabled=!report.length;}}
$('example').onchange=()=>{$('source').value=gallery[Number($('example').value)].source;};
$('render').onclick=()=>run([{name:gallery[Number($('example').value)]?.name||'Edited source',source:$('source').value}]);
$('batch').onclick=()=>run(gallery.filter(d=>!d.custom));
$('export').onclick=()=>download('mermaidlab-report.json',JSON.stringify({date:new Date().toISOString(),userAgent:navigator.userAgent,versions,report},null,2),'application/json');
$('file').onchange=async()=>{const f=$('file').files[0];if(f){const items=extract(await f.text());if(items.some(d=>!d.custom))setGallery(items);else $('status').textContent='No upstream diagram blocks found.';}};
try{const r=await fetch('gallery.mediawiki');if(!r.ok)throw Error(r.status);const items=extract(await r.text());if(!items.some(d=>!d.custom))throw Error('Empty gallery');setGallery(items);}catch(e){setGallery([{name:'Feedback loop',source:fallback}]);$('status').textContent='Gallery unavailable; using fallback example.';}
