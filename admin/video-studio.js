// Original browser-based Magnolija video editor; files and drafts remain on this device.
let studio;
export function openVideoStudio(){
 const root=document.getElementById('panel-video-studio');
 if(!root)return;
 if(!studio){root.innerHTML=markup;studio=createStudio(root);}
 studio.open();
}
export function closeVideoStudio(){studio?.close();}
const markup=`
<div class="vs-head"><div><p class="eyebrow">MAGNOLIJA CREATIVE STUDIO</p><h2>Video Studio <em>Magnolija</em></h2><p>Izradi Reels, Stories i objave od svojih fotografija i videoisječaka.</p></div><div class="vs-actions"><button id="vsNew">Novi projekt</button><button id="vsSave">Sačuvaj projekt</button><button id="vsProjects">Sačuvani projekti</button><button class="vs-primary" id="vsExport">Izvezi video ↓</button></div></div>
<div class="vs-card vs-toolbar">
<label class="vs-label">Naziv projekta<input id="vsName" value="Magnolija – novi Reel" maxlength="90"></label>
<label class="vs-label">Format<select id="vsFormat"><option value="9:16">9:16 · Reels / Stories</option><option value="4:5">4:5 · Instagram feed</option><option value="1:1">1:1 · kvadrat</option><option value="16:9">16:9 · pejzaž</option></select></label>
<label class="vs-label">Kvalitet<select id="vsQuality"><option value="720">720p · brže</option><option value="1080" selected>1080p · Full HD</option></select></label>
<label class="vs-label">Broj sličica<select id="vsFPS"><option value="24">24 FPS</option><option value="30" selected>30 FPS</option></select></label>
<label class="vs-label">Stil teksta<select id="vsTheme"><option value="elegant">Magnolija elegant</option><option value="modern">Moderni</option><option value="romantic">Romantični</option><option value="minimal">Minimalni</option></select></label>
</div>
<div class="vs-grid">
<aside class="vs-left"><div class="vs-card"><h3>Mediji i scene</h3><label class="vs-upload">＋ Fotografije / video<input id="vsFiles" type="file" multiple accept="image/*,video/*"></label><div class="vs-row" style="margin:8px 0"><button id="vsCatalog">Iz kataloga</button><button id="vsAddTitle">＋ Tekstualna scena</button><button id="vsAddCTA">＋ Završni kadar</button></div><div id="vsSceneList" class="vs-list" aria-label="Redoslijed scena"></div><div class="vs-row" style="margin-top:8px"><button id="vsUp" title="Pomjeri ranije">↑ Ranije</button><button id="vsDown" title="Pomjeri kasnije">↓ Kasnije</button><button id="vsDuplicate">Kopiraj</button><button id="vsRemove" class="vs-danger">Ukloni</button></div><p id="vsMediaInfo">Podržani su formati koje preglednik može otvoriti. Dodajte više materijala odjednom.</p></div>
<div class="vs-card"><h3>Zvuk</h3><label class="vs-upload">＋ Dodaj vlastiti audio<input id="vsAudio" type="file" accept="audio/*"></label><p id="vsAudioName">Bez dodatne audio trake.</p><label class="vs-label">Glasnoća muzike / zvuka <input id="vsAudioVolume" type="range" min="0" max="100" value="45"></label><label class="vs-inline"><input type="checkbox" id="vsAudioLoop" checked> Ponavljaj audio do kraja</label><label class="vs-inline"><input type="checkbox" id="vsOriginalAudio"> Zadrži zvuk iz videoisječaka</label><button id="vsAudioRemove">Ukloni audio</button><p>Koristi samo materijal za koji imaš prava ili dozvolu.</p></div></aside>
<div class="vs-card vs-preview-card"><div class="vs-meta"><strong>Pregled videa</strong><span id="vsResolution">1080 × 1920</span></div><div class="vs-preview"><canvas id="vsCanvas" width="1080" height="1920" aria-label="Pregled videa"></canvas></div><div class="vs-playbar"><button id="vsPlay" class="vs-primary" aria-label="Pokreni ili pauziraj video">▶ Play</button><button id="vsStart" aria-label="Na početak">⏮</button><input id="vsSeek" type="range" min="0" max="0" step=".01" value="0" aria-label="Pozicija u videu"><output id="vsTime">0:00 / 0:00</output></div><div class="vs-timeline" id="vsTimeline" aria-label="Vremenska linija"></div><div class="vs-row"><button id="vsCover">Preuzmi naslovnu sliku</button><button id="vsResetTextPos">Centriraj odabrani tekst</button></div><div class="vs-status" id="vsStatus" role="status" aria-live="polite"></div><progress id="vsProgress" value="0" max="1" hidden></progress><div class="vs-row"><button id="vsCancel" hidden>Zaustavi izvoz</button><a id="vsDownload" class="vs-download" hidden download>Preuzmi gotov video ↓</a></div><p id="vsExportHint">Izvoz se odvija na ovom uređaju. Drži karticu otvorenu; dužina izvoza je približno jednaka dužini videa.</p></div>
<aside class="vs-right"><div class="vs-card"><h3>Odabrana scena</h3><div id="vsSceneEmpty" class="vs-empty">Dodaj ili odaberi scenu.</div><div id="vsSceneFields" hidden>
<div class="vs-fields"><label class="vs-label vs-field-full">Naziv scene<input id="vsSceneName" maxlength="70"></label><label class="vs-label">Trajanje (sek)<input id="vsDuration" type="number" min="0.5" max="60" step=".5"></label><label class="vs-label">Početak isječka (sek)<input id="vsTrim" type="number" min="0" max="600" step=".1"></label><label class="vs-label">Prijelaz<select id="vsTransition"><option value="cut">Bez prijelaza</option><option value="fade">Prelijevanje</option><option value="slide">Klizanje</option><option value="dip">Zatamnjenje</option></select></label><label class="vs-label">Dužina prijelaza<input id="vsTransitionTime" type="number" min=".1" max="2" step=".1"></label><label class="vs-label">Kadriranje<select id="vsFit"><option value="cover">Popuni kadar</option><option value="contain">Cijela fotografija</option></select></label><label class="vs-label">Pokret<select id="vsMotion"><option value="none">Statično</option><option value="in">Lagani zoom in</option><option value="out">Lagani zoom out</option><option value="left">Pomjeranje lijevo</option><option value="right">Pomjeranje desno</option></select></label><label class="vs-label">Pozadina<input id="vsBackground" type="color"></label><label class="vs-label">Rotacija<select id="vsRotate"><option value="0">0°</option><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select></label></div>
<details open><summary>Kadar i boje</summary><div class="vs-fields"><label class="vs-label">Zum<input id="vsZoom" type="range" min="1" max="2.5" step=".01"></label><label class="vs-label">Lijevo / desno<input id="vsX" type="range" min="-1" max="1" step=".01"></label><label class="vs-label">Gore / dolje<input id="vsY" type="range" min="-1" max="1" step=".01"></label><label class="vs-label">Svjetlina<input id="vsBrightness" type="range" min="50" max="150"></label><label class="vs-label">Kontrast<input id="vsContrast" type="range" min="50" max="150"></label><label class="vs-label">Zasićenost<input id="vsSaturation" type="range" min="0" max="200"></label></div><button id="vsAuto" style="margin-top:8px">✦ Blaga automatska dorada</button></details>
</div></div>
<div class="vs-card"><div class="vs-row" style="justify-content:space-between"><h3>Tekst na videu</h3><button id="vsAddText">＋ Tekst</button></div><div class="vs-layer-list" id="vsLayers"></div><div id="vsTextFields" hidden><div class="vs-fields"><label class="vs-label vs-field-full">Tekst<textarea id="vsText" rows="3" maxlength="240"></textarea></label><label class="vs-label">Font<select id="vsFont"><option value="serif">Elegantni serif</option><option value="sans">Moderni sans-serif</option><option value="hand">Kurziv</option></select></label><label class="vs-label">Veličina<input id="vsSize" type="range" min="3" max="15" step=".1"></label><label class="vs-label">Boja<input id="vsColor" type="color"></label><label class="vs-label">Pozadina teksta<input id="vsTextBG" type="color"></label><label class="vs-label">Pozicija X<input id="vsTextX" type="range" min="5" max="95"></label><label class="vs-label">Pozicija Y<input id="vsTextY" type="range" min="5" max="95"></label><label class="vs-label">Animacija<select id="vsTextAnim"><option value="none">Bez animacije</option><option value="fade">Postepeno</option><option value="up">Ulaz odozdo</option></select></label><label class="vs-label">Poravnanje<select id="vsAlign"><option value="center">Sredina</option><option value="left">Lijevo</option><option value="right">Desno</option></select></label><label class="vs-label">Početak (sek)<input id="vsTextStart" type="number" min="0" max="60" step=".1"></label><label class="vs-label">Kraj (0 = kraj scene)<input id="vsTextEnd" type="number" min="0" max="60" step=".1"></label><label class="vs-inline"><input type="checkbox" id="vsBold"> Podebljano</label><label class="vs-inline"><input type="checkbox" id="vsTextShadow"> Sjena</label><label class="vs-inline"><input type="checkbox" id="vsTextBox"> Podloga</label><label class="vs-label">Prozirnost podloge<input id="vsTextAlpha" type="range" min="0" max="100"></label></div><div class="vs-row" style="margin-top:8px"><button id="vsCopyText">Kopiraj tekst</button><button id="vsDeleteText" class="vs-danger">Ukloni tekst</button></div><p>Odabrani tekst možeš pomjeriti i direktno na prikazu.</p></div></div></aside>
</div>
<div class="vs-footer-grid"><div class="vs-card"><h3>Brendiranje</h3><label class="vs-inline"><input id="vsBrandEnabled" type="checkbox" checked> Potpis Magnolija na svim scenama</label><div class="vs-fields"><label class="vs-label">Naziv<input id="vsBrandName" value="Cvjećara Magnolija"></label><label class="vs-label">Web-shop / kontakt<input id="vsBrandSite" value="cvjecaramagnolija.com"></label><label class="vs-label">Pozicija<select id="vsBrandPos"><option value="bottom">Dno</option><option value="top">Vrh</option></select></label><label class="vs-label">Boja potpisa<input id="vsBrandColor" type="color" value="#ffffff"></label></div></div><div class="vs-card"><h3>Opis za objavu</h3><label class="vs-label">Opis i hashtagovi<textarea id="vsCaption" rows="4" placeholder="Napiši opis za Facebook i Instagram…"></textarea></label><div class="vs-row"><button id="vsCaptionTemplate">Prijedlog opisa</button><button id="vsCaptionCopy">Kopiraj opis</button><a href="https://business.facebook.com/" target="_blank" rel="noopener noreferrer">Meta Business Suite ↗</a></div><p>Objavu otpremi ručno nakon preuzimanja videa.</p></div></div>
<dialog class="vs-modal" id="vsProjectsDialog"><div class="vs-row" style="justify-content:space-between"><h3>Sačuvani projekti na ovom uređaju</h3><button id="vsProjectsClose">Zatvori ×</button></div><p>Projekti i originalni mediji ostaju u pregledniku u kojem su sačuvani.</p><div id="vsProjectsList" class="vs-list"></div></dialog>
<dialog class="vs-modal" id="vsCatalogDialog"><div class="vs-row" style="justify-content:space-between"><h3>Fotografije iz kataloga</h3><button id="vsCatalogClose">Zatvori ×</button></div><label class="vs-label">Pretraži proizvode<input id="vsCatalogSearch" type="search"></label><p id="vsCatalogStatus"></p><div class="vs-catalog" id="vsCatalogGrid"></div></dialog>
`;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,Number(n)||0));
const uid=()=>globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2)+Date.now();
const plain=(v,max)=>String(v??'').slice(0,max);
const durationOf=s=>clamp(s.duration,.5,60);
const layerDefaults=(theme='elegant')=>({id:uid(),text:'Vaša poruka',font:theme==='modern'?'sans':theme==='romantic'?'hand':'serif',size:6.5,color:'#ffffff',bg:'#26382d',x:50,y:45,anim:'fade',align:'center',start:0,end:0,bold:false,shadow:true,box:theme==='modern',alpha:55});
const sceneDefaults=(kind,name,file=null)=>({id:uid(),kind,name:plain(name,70),file,duration:kind==='video'?3:4,trim:0,transition:'fade',transitionTime:.5,fit:'cover',motion:'none',background:'#e4d8c6',rotate:0,zoom:1,x:0,y:0,brightness:100,contrast:100,saturation:100,layers:[],mediaDuration:0});
const freshProject=()=>({version:1,projectId:uid(),name:'Magnolija – novi Reel',format:'9:16',quality:1080,fps:30,theme:'elegant',scenes:[],audioFile:null,audioVolume:45,audioLoop:true,originalAudio:false,brandEnabled:true,brandName:'Cvjećara Magnolija',brandSite:'cvjecaramagnolija.com',brandPos:'bottom',brandColor:'#ffffff',caption:''});
function openDB(){return new Promise((resolve,reject)=>{if(!globalThis.indexedDB)return reject(Error('Lokalna pohrana nije dostupna'));const r=indexedDB.open('magnolija-video-studio',1);r.onupgradeneeded=()=>r.result.createObjectStore('projects');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
async function draftRead(){const db=await openDB();try{return await new Promise((res,rej)=>{const t=db.transaction('projects','readonly'),r=t.objectStore('projects').get('draft');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}finally{db.close();}}
async function draftWrite(p,key='draft'){const db=await openDB();try{await new Promise((res,rej)=>{const t=db.transaction('projects','readwrite');t.objectStore('projects').put(p,key);t.oncomplete=res;t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error);});}finally{db.close();}}
async function savedProjects(){const db=await openDB();try{return await new Promise((resolve,reject)=>{const list=[],t=db.transaction('projects','readonly'),r=t.objectStore('projects').openCursor();r.onsuccess=()=>{const c=r.result;if(!c){resolve(list.sort((a,b)=>String(b.savedAt).localeCompare(String(a.savedAt))));return;}if(String(c.key).startsWith('project:')){const v=c.value;list.push({key:String(c.key),name:v.name,count:v.scenes?.length||0,savedAt:v.savedAt||''});}c.continue();};r.onerror=()=>reject(r.error);});}finally{db.close();}}
async function savedRead(key){const db=await openDB();try{return await new Promise((resolve,reject)=>{const t=db.transaction('projects','readonly'),r=t.objectStore('projects').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}finally{db.close();}}
async function savedDelete(key){const db=await openDB();try{await new Promise((resolve,reject)=>{const t=db.transaction('projects','readwrite');t.objectStore('projects').delete(key);t.oncomplete=resolve;t.onerror=()=>reject(t.error);});}finally{db.close();}}
function loadMedia(file,kind){return new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),el=kind==='video'?document.createElement('video'):new Image();const timer=setTimeout(()=>fail(),15000);const fail=()=>{clearTimeout(timer);URL.revokeObjectURL(url);reject(Error('Preglednik ne može otvoriti '+file.name));};const ok=()=>{clearTimeout(timer);resolve({el,url,kind});};el.onerror=fail;if(kind==='video'){el.preload='auto';el.playsInline=true;el.muted=true;el.onloadeddata=ok;}else el.onload=ok;el.src=url;});}
function mimeForExport(){
 if(!globalThis.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return null;
 const options=['video/mp4;codecs=avc1.42001E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
 return options.find(t=>{try{return MediaRecorder.isTypeSupported(t)}catch{return false}})||'';
}
function createStudio(root){
 const $=id=>root.querySelector('#'+id),canvas=$('vsCanvas'),ctx=canvas.getContext('2d',{alpha:false});
 let p=freshProject(),selected=null,selectedLayer=null,media=new Map(),audio=null,audioURL='',audioCtx=null,audioMaster=null,audioDestination=null,audioGain=null,audioSource=null;
 let time=0,playing=false,exporting=false,recorder=null,startedAt=0,startTime=0,raf=0,saveTimer=0,opened=false,busy=false,downloadURL='',catalogItems=null;
 const scene=()=>p.scenes.find(s=>s.id===selected),layer=()=>scene()?.layers.find(l=>l.id===selectedLayer);
 const total=()=>p.scenes.reduce((a,s)=>a+durationOf(s),0);
 const sceneStart=id=>{let n=0;for(const s of p.scenes){if(s.id===id)return n;n+=durationOf(s);}return 0;};
 const status=(msg='',error=false)=>{$('vsStatus').textContent=msg;$('vsStatus').dataset.error=String(error);};
 const reformat=()=>{const [a,b]=p.format.split(':').map(Number),short=Number(p.quality)||1080;canvas.width=Math.round(a>b?short*a/b:short);canvas.height=Math.round(b>a?short*b/a:short);$('vsResolution').textContent=canvas.width+' × '+canvas.height;};
 const formatTime=n=>{n=Math.max(0,n);return Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')+'.'+Math.floor((n%1)*10)};
 function setVal(id,v){const el=$(id);if(!el)return;if(el.type==='checkbox')el.checked=!!v;else el.value=v??'';}
 function syncProject(){for(const [k,id] of Object.entries({name:'vsName',format:'vsFormat',quality:'vsQuality',fps:'vsFPS',theme:'vsTheme',audioVolume:'vsAudioVolume',audioLoop:'vsAudioLoop',originalAudio:'vsOriginalAudio',brandEnabled:'vsBrandEnabled',brandName:'vsBrandName',brandSite:'vsBrandSite',brandPos:'vsBrandPos',brandColor:'vsBrandColor',caption:'vsCaption'}))setVal(id,p[k]);$('vsAudioName').textContent=p.audioFile?.name||'Bez dodatne audio trake.';reformat();}
 const sceneFields={name:'vsSceneName',duration:'vsDuration',trim:'vsTrim',transition:'vsTransition',transitionTime:'vsTransitionTime',fit:'vsFit',motion:'vsMotion',background:'vsBackground',rotate:'vsRotate',zoom:'vsZoom',x:'vsX',y:'vsY',brightness:'vsBrightness',contrast:'vsContrast',saturation:'vsSaturation'};
 const layerFields={text:'vsText',font:'vsFont',size:'vsSize',color:'vsColor',bg:'vsTextBG',x:'vsTextX',y:'vsTextY',anim:'vsTextAnim',align:'vsAlign',start:'vsTextStart',end:'vsTextEnd',bold:'vsBold',shadow:'vsTextShadow',box:'vsTextBox',alpha:'vsTextAlpha'};
 function syncInspector(){
  const s=scene(),l=layer();$('vsSceneEmpty').hidden=!!s;$('vsSceneFields').hidden=!s;
  for(const id of ['vsUp','vsDown','vsDuplicate','vsRemove','vsAddText'])$(id).disabled=!s;
  if(s){for(const [k,id] of Object.entries(sceneFields))setVal(id,s[k]);$('vsTrim').disabled=s.kind!=='video';$('vsDuration').max=s.kind==='video'&&s.mediaDuration?Math.min(60,Math.max(.5,s.mediaDuration-s.trim)):60;}
  $('vsTextFields').hidden=!l;$('vsResetTextPos').disabled=!l;
  const list=$('vsLayers');list.replaceChildren();if(s)for(const [i,entry] of s.layers.entries()){const b=document.createElement('button');b.type='button';b.textContent=entry.text.trim().slice(0,24)||'Tekst '+(i+1);b.setAttribute('aria-pressed',String(entry.id===selectedLayer));b.onclick=()=>{stop();selectedLayer=entry.id;syncInspector();render();};list.append(b);}
  if(l)for(const [k,id] of Object.entries(layerFields))setVal(id,l[k]);
 }
 function updateLists(){
  const list=$('vsSceneList'),timeline=$('vsTimeline');list.replaceChildren();timeline.replaceChildren();
  if(!p.scenes.length){const e=document.createElement('div');e.className='vs-empty';e.textContent='Dodaj fotografije, video ili tekst.';list.append(e);}
  for(const [i,s] of p.scenes.entries()){
   const button=document.createElement('button');button.type='button';button.className='vs-scene';button.setAttribute('aria-pressed',String(s.id===selected));
   const m=media.get(s.id);let thumb;if(m&&s.kind==='image'){thumb=document.createElement('img');thumb.src=m.url;thumb.alt='';}else{thumb=document.createElement('span');thumb.className='vs-thumb';thumb.textContent=s.kind==='video'?'▶':'Aa';}button.append(thumb);
   const content=document.createElement('span'),title=document.createElement('strong'),subtitle=document.createElement('small');title.textContent=(i+1)+'. '+s.name;subtitle.textContent=durationOf(s).toFixed(1)+' s · '+({image:'Fotografija',video:'Video',title:'Tekst'}[s.kind]);content.append(title,subtitle);button.append(content);button.onclick=()=>select(s.id);list.append(button);
   const t=document.createElement('button');t.type='button';t.textContent=(i+1)+' · '+durationOf(s).toFixed(1)+'s';t.style.width=Math.max(50,Math.min(150,durationOf(s)*17))+'px';t.title=s.name;t.setAttribute('aria-pressed',String(s.id===selected));t.onclick=()=>select(s.id);timeline.append(t);
  }
  $('vsSeek').max=total();$('vsExport').disabled=exporting||!p.scenes.length;$('vsPlay').disabled=!p.scenes.length||exporting;$('vsStart').disabled=exporting||!p.scenes.length;
  $('vsMediaInfo').textContent=p.scenes.length?p.scenes.length+' scena · '+formatTime(total())+' ukupno. Projekat se čuva samo na ovom uređaju.':'Dodaj više fotografija ili videoisječaka istovremeno.';
 }
 function updateTransport(){
  $('vsSeek').value=String(Math.min(total(),time));$('vsTime').textContent=formatTime(time)+' / '+formatTime(total());$('vsPlay').textContent=playing&&!exporting?'❚❚ Pauza':'▶ Play';if(exporting)$('vsProgress').value=total()?Math.min(1,time/total()):0;
 }
 function atTime(t){
  let start=0;for(let i=0;i<p.scenes.length;i++){const s=p.scenes[i],d=durationOf(s);if(t<start+d||i===p.scenes.length-1)return {s,i,local:clamp(t-start,0,d),start};start+=d;}return null;
 }
 const fontFace=l=>l.font==='sans'?'Arial, sans-serif':l.font==='hand'?'Georgia, serif':'Georgia, Times New Roman, serif';
 function wrapText(c,text,width){const lines=[];for(const para of String(text).split('\n')){let line='';for(const w of para.split(/\s+/)){if(!w)continue;const candidate=line?line+' '+w:w;if(c.measureText(candidate).width>width&&line){lines.push(line);line=w;}else line=candidate;while(c.measureText(line).width>width&&line.length>1){let cut=line.length-1;while(cut>1&&c.measureText(line.slice(0,cut)).width>width)cut--;lines.push(line.slice(0,cut));line=line.slice(cut);}}lines.push(line);}return lines.slice(0,12);}
 function drawLayer(c,l,local,w,h,duration){
  const end=Number(l.end)>0?Number(l.end):duration;if(local+0.001<Number(l.start)||local>end+.001||!l.text.trim())return;
  let f=1,offset=0;if(l.anim!=='none'){f=clamp((local-Number(l.start||0))/.42,0,1);if(l.anim==='up')offset=(1-f)*h*.045;}
  // Show a readable first frame while editing text, but retain the animation during preview/export.
  if(!playing&&!exporting&&f===0){f=1;offset=0;}
  const size=w*clamp(l.size,3,15)/100,lh=size*1.23,x=w*clamp(l.x,5,95)/100,y=h*clamp(l.y,5,95)/100+offset;
  c.save();c.globalAlpha*=f;c.font=(l.font==='hand'?'italic ':'')+(l.bold?'700 ':'500 ')+size+'px '+fontFace(l);c.textAlign=l.align;c.textBaseline='middle';
  const lines=wrapText(c,l.text,w*.84),width=Math.min(w*.9,Math.max(0,...lines.map(t=>c.measureText(t).width))),block=lines.length*lh;
  let bx=l.align==='left'?x:l.align==='right'?x-width:x-width/2;
  if(l.box){c.save();c.globalAlpha*=clamp(l.alpha,0,100)/100;c.fillStyle=l.bg;c.fillRect(bx-size*.30,y-block/2-size*.15,width+size*.60,block+size*.30);c.restore();}
  if(l.shadow){c.shadowColor='#0009';c.shadowBlur=size*.13;c.shadowOffsetY=size*.06;}
  c.fillStyle=l.color;lines.forEach((line,i)=>c.fillText(line,x,y-block/2+lh*(i+.5),w*.9));c.restore();
 }
 function drawScene(c,s,local,w,h){
  c.save();c.fillStyle=s.background||'#e4d8c6';c.fillRect(0,0,w,h);
  const m=media.get(s.id),el=m?.el,iw=s.kind==='video'?el?.videoWidth:el?.naturalWidth,ih=s.kind==='video'?el?.videoHeight:el?.naturalHeight;
  if(el&&iw&&ih&&(s.kind!=='video'||el.readyState>=2)){
   const angle=(Number(s.rotate)||0)*Math.PI/180,rotated=Number(s.rotate)%180!==0;
   const targetW=rotated?h:w,targetH=rotated?w:h;
   let scale=(s.fit==='contain'?Math.min(targetW/iw,targetH/ih):Math.max(targetW/iw,targetH/ih))*Number(s.zoom||1);
   const progress=clamp(local/durationOf(s),0,1);let motionX=0;
   if(s.motion==='in')scale*=1+.16*progress;if(s.motion==='out')scale*=1.16-.16*progress;
   if(s.motion==='left'||s.motion==='right'){scale*=1.13;motionX=(s.motion==='left'?1:-1)*(.5-progress)*w*.12;}
   const dw=iw*scale,dh=ih*scale;const x=w/2+Number(s.x||0)*w*.28+motionX,y=h/2+Number(s.y||0)*h*.28;
   c.translate(x,y);c.rotate(angle);c.filter='brightness('+s.brightness+'%) contrast('+s.contrast+'%) saturate('+s.saturation+'%)';
   try{c.drawImage(el,-dw/2,-dh/2,dw,dh);}catch{}c.filter='none';
  }
  c.restore();for(const l of s.layers)drawLayer(c,l,local,w,h,durationOf(s));
 }
 function drawBrand(c,w,h){
  if(!p.brandEnabled||(!p.brandName&&!p.brandSite))return;const bottom=p.brandPos==='bottom',baseY=bottom?h*.91:h*.09;
  c.save();c.textAlign='center';c.textBaseline='middle';c.shadowColor='#000b';c.shadowBlur=w*.012;c.shadowOffsetY=2;c.fillStyle=p.brandColor;c.font='600 '+w*.037+'px Georgia,serif';
  if(p.brandName)c.fillText(p.brandName,w/2,baseY,w*.88);if(p.brandSite){c.font='500 '+w*.024+'px Arial,sans-serif';c.fillText(p.brandSite,w/2,baseY+w*.049,w*.88);}c.restore();
 }
 function mediaSync(pos){
  for(const [id,m] of media){if(m.kind!=='video')continue;const active=pos?.s.id===id;const v=m.el;if(active){const target=Math.min(Math.max(0,v.duration-.04)||0,Number(pos.s.trim||0)+pos.local);if(Number.isFinite(target)&&Math.abs(v.currentTime-target)>(playing?.24:.035))try{v.currentTime=target;}catch{};if(playing&&v.paused)v.play().catch(()=>{});else if(!playing&&!v.paused)v.pause();}else if(!v.paused)v.pause();if(m.gain)m.gain.gain.value=active&&p.originalAudio?1:0;}
  if(audio){const dur=audio.duration;if(Number.isFinite(dur)&&dur>0){let at=p.audioLoop?time%dur:Math.min(time,dur);if(Math.abs(audio.currentTime-at)>(playing?.3:.04))try{audio.currentTime=at}catch{}if(playing&&(p.audioLoop||time<dur)&&audio.paused)audio.play().catch(()=>{});else if(!playing||(!p.audioLoop&&time>=dur))audio.pause();}if(audioGain)audioGain.gain.value=clamp(p.audioVolume,0,100)/100;}
 }
 function render(){
  const w=canvas.width,h=canvas.height,pos=atTime(time);ctx.globalAlpha=1;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#e5ddcf';ctx.fillRect(0,0,w,h);
  if(!pos){ctx.textAlign='center';ctx.fillStyle='#32513f';ctx.font='600 '+w*.075+'px Georgia,serif';ctx.fillText('Magnolija',w/2,h*.44);ctx.font=w*.035+'px Arial,sans-serif';ctx.fillText('Dodaj fotografije ili video',w/2,h*.53,w*.88);updateTransport();return;}
  mediaSync(pos);
  const s=pos.s,previous=p.scenes[pos.i-1],cross=Math.min(Number(s.transitionTime)||.5,durationOf(s)/2);
  if(previous&&pos.local<cross&&s.transition!=='cut'&&(playing||exporting)){
   const progress=clamp(pos.local/cross,0,1);
   if(s.transition==='fade'){drawScene(ctx,previous,durationOf(previous)-.01,w,h);ctx.save();ctx.globalAlpha=progress;drawScene(ctx,s,pos.local,w,h);ctx.restore();}
   else if(s.transition==='slide'){drawScene(ctx,previous,durationOf(previous)-.01,w,h);ctx.save();ctx.translate((1-progress)*w,0);drawScene(ctx,s,pos.local,w,h);ctx.restore();}
   else{drawScene(ctx,s,pos.local,w,h);ctx.fillStyle='rgba(0,0,0,'+(1-progress)+')';ctx.fillRect(0,0,w,h);}
  }else drawScene(ctx,s,pos.local,w,h);
  drawBrand(ctx,w,h);updateTransport();
 }
 function select(id){if(exporting)return;stop();selected=id;selectedLayer=scene()?.layers[0]?.id||null;time=sceneStart(id);updateLists();syncInspector();render();}
 function scheduleSave(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>draftWrite(p).catch(()=>{}),850);}
 function edit(refresh=false){if(refresh){updateLists();syncInspector();}render();scheduleSave();}
 function updatePlaybackSelection(){const pos=atTime(time);if(pos&&pos.s.id!==selected){selected=pos.s.id;selectedLayer=pos.s.layers[0]?.id||null;updateLists();syncInspector();}}
 function stop(){if(exporting)return;playing=false;cancelAnimationFrame(raf);for(const m of media.values())if(m.kind==='video')m.el.pause();audio?.pause();updateTransport();}
 async function ensureAudio(){
  const AudioC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AudioC)return;
  if(!audioCtx){audioCtx=new AudioC();audioDestination=audioCtx.createMediaStreamDestination();audioMaster=audioCtx.createGain();audioMaster.connect(audioCtx.destination);audioMaster.connect(audioDestination);}
  if(audioCtx.state==='suspended')await audioCtx.resume();
  for(const m of media.values())if(m.kind==='video'&&!m.source){m.source=audioCtx.createMediaElementSource(m.el);m.gain=audioCtx.createGain();m.gain.gain.value=0;m.source.connect(m.gain);m.gain.connect(audioMaster);m.el.muted=false;}
  if(audio&&!audioSource){audioSource=audioCtx.createMediaElementSource(audio);audioGain=audioCtx.createGain();audioSource.connect(audioGain);audioGain.connect(audioMaster);}
 }
 function loop(now){if(!playing)return;time=Math.min(total(),startTime+(now-startedAt)/1000);render();if(!exporting)updatePlaybackSelection();if(time>=total()){if(exporting)finishRecording(false);else{stop();updatePlaybackSelection();}return;}raf=requestAnimationFrame(loop);}
 async function play(){if(exporting||!p.scenes.length)return;if(playing){stop();return;}try{await ensureAudio();}catch{}if(time>=total()-.01)time=0;playing=true;startTime=time;startedAt=performance.now();render();raf=requestAnimationFrame(loop);}
 async function addFiles(files){
  if(exporting||busy)return;const selectedFiles=[...files];if(!selectedFiles.length)return;busy=true;status('Učitavam odabrane medije…');let added=0;const failures=[];
  try{for(const file of selectedFiles){if(p.scenes.length>=60){failures.push('Najviše 60 scena po projektu.');break;}if(file.size>180*1024*1024){failures.push(file.name+' je veći od 180 MB.');continue;}const kind=file.type.startsWith('video/')?'video':file.type.startsWith('image/')?'image':null;if(!kind){failures.push(file.name+' nije podržan format.');continue;}
    try{const m=await loadMedia(file,kind),s=sceneDefaults(kind,file.name.replace(/\.[^.]+$/,''),file);if(kind==='video'){s.mediaDuration=Number.isFinite(m.el.duration)?m.el.duration:0;s.duration=clamp(s.mediaDuration||3,.5,60);}media.set(s.id,m);if(kind==='video')m.el.addEventListener('seeked',()=>{if(!playing)render()});p.scenes.push(s);added++;selected=s.id;}
    catch(e){failures.push(e.message);}
   }if(added)select(selected);scheduleSave();status(added+' medija dodano.'+(failures.length?' '+failures.join(' '):''),!!failures.length);
  }finally{busy=false;}
 }
 function titleScene(cta=false){if(exporting||p.scenes.length>=60)return;const s=sceneDefaults('title',cta?'Završni kadar':'Tekstualna scena');s.background=cta?'#28483a':'#e8dac7';s.duration=cta?3:4;const l=layerDefaults(p.theme);l.text=cta?'Naručite svoj buket':'Cvijeće za posebne trenutke';l.color=cta?'#ffffff':'#314a3a';l.y=43;l.size=7;l.shadow=cta;s.layers.push(l);if(cta){const l2=layerDefaults('modern');l2.text=p.brandSite||'cvjecaramagnolija.com';l2.size=3.6;l2.y=56;l2.box=false;s.layers.push(l2);}p.scenes.push(s);select(s.id);scheduleSave();}
 function releaseMedia(id){const m=media.get(id);if(!m)return;try{m.el.pause?.();m.source?.disconnect();m.gain?.disconnect();m.el.removeAttribute?.('src');}catch{}URL.revokeObjectURL(m.url);media.delete(id);}
 function releaseAudio(){try{audio?.pause();audioSource?.disconnect();audioGain?.disconnect();}catch{}if(audioURL)URL.revokeObjectURL(audioURL);audio=null;audioURL='';audioSource=null;audioGain=null;}
 function loadAudio(file){releaseAudio();if(!file)return;audioURL=URL.createObjectURL(file);audio=new Audio();audio.preload='auto';audio.src=audioURL;audio.loop=!!p.audioLoop;audio.addEventListener('error',()=>status('Audio format nije podržan u ovom pregledniku.',true));}
 function move(dir){const i=p.scenes.findIndex(s=>s.id===selected),j=i+dir;if(i<0||j<0||j>=p.scenes.length)return;[p.scenes[i],p.scenes[j]]=[p.scenes[j],p.scenes[i]];select(selected);scheduleSave();}
 async function duplicate(){const s=scene();if(!s||exporting||busy||p.scenes.length>=60)return;busy=true;try{const copy={...s,id:uid(),name:plain(s.name+' kopija',70),layers:s.layers.map(l=>({...l,id:uid()}))};if(copy.file){const m=await loadMedia(copy.file,copy.kind);media.set(copy.id,m);if(copy.kind==='video')m.el.addEventListener('seeked',()=>{if(!playing)render()});}p.scenes.splice(p.scenes.indexOf(s)+1,0,copy);select(copy.id);scheduleSave();}catch(e){status(e.message,true);}finally{busy=false;}}
 async function hydrate(value){clearTimeout(saveTimer);for(const id of [...media.keys()])releaseMedia(id);releaseAudio();p={...freshProject(),...value};p.scenes=Array.isArray(p.scenes)?p.scenes.slice(0,60):[];const failed=[];for(const s of p.scenes){if(!s.file||s.kind==='title')continue;try{const m=await loadMedia(s.file,s.kind);media.set(s.id,m);if(s.kind==='video')m.el.addEventListener('seeked',()=>{if(!playing)render()});}catch{failed.push(s.name);}}if(p.audioFile)loadAudio(p.audioFile);selected=p.scenes[0]?.id||null;selectedLayer=scene()?.layers[0]?.id||null;time=0;syncProject();syncInspector();updateLists();render();if(failed.length)status('Nije učitano: '+failed.join(', '),true);}
 const changers={name:'vsName',format:'vsFormat',quality:'vsQuality',fps:'vsFPS',theme:'vsTheme',audioVolume:'vsAudioVolume',audioLoop:'vsAudioLoop',originalAudio:'vsOriginalAudio',brandEnabled:'vsBrandEnabled',brandName:'vsBrandName',brandSite:'vsBrandSite',brandPos:'vsBrandPos',brandColor:'vsBrandColor',caption:'vsCaption'};
 const fieldValue=e=>e.type==='checkbox'?e.checked:['range','number'].includes(e.type)?Number(e.value):e.value;
 for(const [k,id] of Object.entries(changers))$(id).addEventListener('input',e=>{if(exporting)return;p[k]=fieldValue(e.target);if(k==='quality'||k==='fps')p[k]=Number(p[k]);if(k==='quality'||k==='format'){stop();reformat();}if(k==='audioLoop'&&audio)audio.loop=p.audioLoop;edit();});
 for(const [k,id] of Object.entries(sceneFields))$(id).addEventListener('input',e=>{const s=scene();if(!s||exporting)return;stop();s[k]=fieldValue(e.target);if(k==='rotate')s[k]=Number(s[k]);
  if(k==='duration'){s.duration=clamp(s.duration,.5,s.kind==='video'&&s.mediaDuration?Math.min(60,Math.max(.5,s.mediaDuration-s.trim)):60);}
  if(k==='trim'){s.trim=clamp(s.trim,0,Math.max(0,s.mediaDuration-.5));s.duration=Math.min(s.duration,Math.max(.5,s.mediaDuration-s.trim));}
  if(k==='duration'||k==='trim'||k==='name'){time=sceneStart(s.id);updateLists();}if(k==='transitionTime')s.transitionTime=clamp(s.transitionTime,.1,2);
  render();scheduleSave();
 });
 for(const [k,id] of Object.entries(layerFields))$(id).addEventListener('input',e=>{const l=layer();if(!l||exporting)return;stop();l[k]=fieldValue(e.target);const s=scene();if(k==='start'||k==='end'){l[k]=clamp(l[k],0,durationOf(s));}if(time<sceneStart(s.id)+l.start||time>sceneStart(s.id)+(l.end||s.duration))time=sceneStart(s.id)+l.start+.02;render();scheduleSave();});
 for(const id of ['vsDuration','vsTrim','vsTransitionTime','vsTextStart','vsTextEnd'])$(id).addEventListener('change',()=>syncInspector());
 $('vsFiles').onchange=e=>{addFiles(e.target.files);e.target.value='';};
 $('vsAddTitle').onclick=()=>titleScene(false);$('vsAddCTA').onclick=()=>titleScene(true);$('vsUp').onclick=()=>move(-1);$('vsDown').onclick=()=>move(1);$('vsDuplicate').onclick=duplicate;
 $('vsRemove').onclick=()=>{if(exporting||!scene())return;stop();const i=p.scenes.findIndex(s=>s.id===selected);releaseMedia(selected);p.scenes.splice(i,1);selected=p.scenes[Math.min(i,p.scenes.length-1)]?.id||null;selectedLayer=scene()?.layers[0]?.id||null;time=selected?sceneStart(selected):0;edit(true);};
 $('vsAuto').onclick=()=>{if(!scene())return;Object.assign(scene(),{brightness:106,contrast:107,saturation:112});edit(true);};
 $('vsAddText').onclick=()=>{const s=scene();if(!s||exporting)return;const l=layerDefaults(p.theme);l.y=Math.max(18,45-10*s.layers.length);s.layers.push(l);selectedLayer=l.id;edit(true);$('vsText').focus();$('vsText').select();};
 $('vsDeleteText').onclick=()=>{if(!scene()||!layer()||exporting)return;scene().layers=scene().layers.filter(l=>l.id!==selectedLayer);selectedLayer=scene().layers[0]?.id||null;edit(true);};
 $('vsCopyText').onclick=()=>{if(!scene()||!layer()||exporting)return;const l={...layer(),id:uid(),y:clamp(layer().y+10,5,95)};scene().layers.push(l);selectedLayer=l.id;edit(true);};
 $('vsResetTextPos').onclick=()=>{if(!layer()||exporting)return;layer().x=50;layer().y=50;edit(true);};
 let dragging=false;
 function dragText(e){if(!dragging||!layer()||exporting)return;const r=canvas.getBoundingClientRect();layer().x=clamp((e.clientX-r.left)/r.width*100,5,95);layer().y=clamp((e.clientY-r.top)/r.height*100,5,95);setVal('vsTextX',layer().x);setVal('vsTextY',layer().y);render();scheduleSave();}
 canvas.addEventListener('pointerdown',e=>{if(!layer()||exporting)return;stop();dragging=true;canvas.setPointerCapture(e.pointerId);dragText(e);});canvas.addEventListener('pointermove',dragText);canvas.addEventListener('pointerup',()=>dragging=false);canvas.addEventListener('pointercancel',()=>dragging=false);
 $('vsAudio').onchange=e=>{if(exporting)return;const file=e.target.files[0];if(file&&file.size<=80*1024*1024){stop();p.audioFile=file;loadAudio(file);syncProject();render();scheduleSave();status('Audio dodan.');}else if(file)status('Audio mora biti manji od 80 MB.',true);e.target.value='';};
 $('vsAudioRemove').onclick=()=>{if(exporting)return;stop();p.audioFile=null;releaseAudio();syncProject();render();scheduleSave();status('Audio uklonjen.');};
 $('vsPlay').onclick=play;$('vsStart').onclick=()=>{stop();time=0;updatePlaybackSelection();render();};
 $('vsSeek').addEventListener('input',e=>{if(exporting)return;stop();time=clamp(e.target.value,0,total());updatePlaybackSelection();render();});
 $('vsNew').onclick=async()=>{if(exporting||busy)return;if(p.scenes.length&&!confirm('Započeti novi projekt? Trenutni lokalni nacrt bit će zamijenjen.'))return;stop();await hydrate(freshProject());scheduleSave();status('Novi projekt je spreman.');};
 $('vsSave').onclick=async()=>{try{p.savedAt=new Date().toISOString();await draftWrite(p,'project:'+p.projectId);await draftWrite(p);status('Projekt i mediji sačuvani su na ovom uređaju.');}catch(e){status('Nije moguće sačuvati projekt: '+e.message,true);}};
 const projectsDialog=$('vsProjectsDialog'),projectsList=$('vsProjectsList');
 async function showProjects(){projectsList.replaceChildren();try{const items=await savedProjects();if(!items.length){projectsList.textContent='Nema sačuvanih projekata. Prvo klikni Sačuvaj projekt.';return;}for(const item of items){const row=document.createElement('div');row.className='vs-card';const heading=document.createElement('h4');heading.textContent=item.name||'Bez naziva';const caption=document.createElement('p');caption.textContent=item.count+' scena · '+(item.savedAt?new Date(item.savedAt).toLocaleString('bs-BA'):'');const actions=document.createElement('div');actions.className='vs-row';const open=document.createElement('button');open.textContent='Otvori';open.onclick=async()=>{if(p.scenes.length&&!confirm('Otvoriti sačuvani projekt i zamijeniti trenutni nacrt?'))return;stop();const saved=await savedRead(item.key);if(saved){await hydrate(saved);scheduleSave();projectsDialog.close();status('Sačuvani projekt je učitan.');}};const del=document.createElement('button');del.textContent='Obriši kopiju';del.className='vs-danger';del.onclick=async()=>{if(!confirm('Obrisati ovu sačuvanu kopiju?'))return;await savedDelete(item.key);await showProjects();};actions.append(open,del);row.append(heading,caption,actions);projectsList.append(row);}}catch(e){projectsList.textContent='Pohrana nije dostupna: '+e.message;}}
 $('vsProjects').onclick=()=>{projectsDialog.showModal();showProjects();};
 $('vsProjectsClose').onclick=()=>projectsDialog.close();
 function download(blob,name){if(downloadURL)URL.revokeObjectURL(downloadURL);downloadURL=URL.createObjectURL(blob);const a=$('vsDownload');a.href=downloadURL;a.download=name;a.hidden=false;a.click();}
 const safeName=()=>p.name.replace(/[^\p{L}\p{N}_-]+/gu,'-').replace(/^-|-$/g,'').slice(0,70)||'magnolija-video';
 $('vsCover').onclick=()=>{if(exporting)return;render();canvas.toBlob(blob=>{if(blob){download(blob,safeName()+'-cover.png');status('Naslovna fotografija je spremna.');}},'image/png');};
 let chunks=[],recordedMime='',cancelled=false,recordingStream=null,disabledBefore=[];
 function lockUI(on){const controls=[...root.querySelectorAll('input,select,textarea,button')].filter(e=>e.id!=='vsCancel');if(on){disabledBefore=controls.map(e=>[e,e.disabled]);controls.forEach(e=>e.disabled=true);}else{for(const [e,d] of disabledBefore)e.disabled=d;disabledBefore=[];updateLists();syncInspector();}}
 function finishRecording(cancel){if(!exporting)return;cancelled=cancel;playing=false;cancelAnimationFrame(raf);for(const m of media.values())if(m.kind==='video')m.el.pause();audio?.pause();try{if(recorder?.state!=='inactive')recorder.stop();else endRecording();}catch{endRecording();}}
 function endRecording(){
  const wasCancelled=cancelled;exporting=false;playing=false;for(const track of recordingStream?.getVideoTracks()||[])track.stop();recordingStream=null;recorder=null;$('vsProgress').hidden=true;$('vsCancel').hidden=true;lockUI(false);
  if(!wasCancelled&&chunks.length){const blob=new Blob(chunks,{type:recordedMime||chunks[0].type||'video/webm'}),mp4=blob.type.includes('mp4');download(blob,safeName()+ (mp4?'.mp4':'.webm'));status(mp4?'MP4 video je spreman za preuzimanje.':'WebM video je spreman. Za Instagram ga po potrebi pretvori u MP4.',false);}else status(wasCancelled?'Izvoz zaustavljen.':'Izvoz nije proizveo video. Pokušaj drugi kvalitet.',!wasCancelled);
  chunks=[];updatePlaybackSelection();render();
 }
 $('vsCancel').onclick=()=>finishRecording(true);
 $('vsExport').onclick=async()=>{
  if(exporting||busy||!p.scenes.length)return;
  if(total()>180){status('Za stabilan izvoz skrati video na najviše 180 sekundi.',true);return;}
  const mime=mimeForExport();if(mime===null){status('Ovaj preglednik ne podržava izvoz. Koristi ažurirani Chrome ili Edge na računaru.',true);return;}
  if(p.scenes.some(s=>s.kind!=='title'&&!media.has(s.id))){status('Neke scene nemaju učitan medij. Dodaj ih ponovo prije izvoza.',true);return;}
  stop();try{
   await ensureAudio();time=0;render();
   const source=canvas.captureStream(p.fps),track=source.getVideoTracks()[0];const includeAudio=!!p.audioFile||p.originalAudio&&p.scenes.some(s=>s.kind==='video');recordingStream=new MediaStream([track,...(includeAudio?(audioDestination?.stream.getAudioTracks()||[]):[])]);
   const options={videoBitsPerSecond:p.quality===1080?8_000_000:4_000_000,audioBitsPerSecond:128_000};if(mime)options.mimeType=mime;
   try{recorder=new MediaRecorder(recordingStream,options);}catch(e){if(!MediaRecorder.isTypeSupported('video/webm'))throw e;options.mimeType='video/webm';recorder=new MediaRecorder(recordingStream,options);}recordedMime=recorder.mimeType||mime;chunks=[];cancelled=false;recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=endRecording;recorder.onerror=()=>{status('Greška pri snimanju videa.',true);finishRecording(true);};
   exporting=true;playing=true;lockUI(true);$('vsProgress').hidden=false;$('vsProgress').value=0;$('vsCancel').hidden=false;$('vsDownload').hidden=true;status('Izvozim video u '+(recordedMime.includes('mp4')?'MP4':'WebM')+' formatu. Ostavite karticu otvorenu.');
   recorder.start(250);startTime=0;startedAt=performance.now();render();raf=requestAnimationFrame(loop);
  }catch(e){exporting=false;playing=false;recordingStream?.getVideoTracks().forEach(t=>t.stop());recordingStream=null;lockUI(false);status('Izvoz nije uspio: '+e.message,true);}
 };
 $('vsCaptionTemplate').onclick=()=>{p.caption='🌸 Cvijeće koje govori umjesto vas.\nIzaberite buket za poseban trenutak ili iznenadite dragu osobu. Dostava u Tuzli i Kalesiji.\nNaručite: '+p.brandSite+'\n#CvjecaraMagnolija #Tuzla #Kalesija #Buketi #Cvijece #Poklon';setVal('vsCaption',p.caption);scheduleSave();};
 $('vsCaptionCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('vsCaption').value);status('Opis kopiran.');}catch{$('vsCaption').focus();$('vsCaption').select();status('Označen opis – kopiraj ga ručno.');}};
 const dialog=$('vsCatalogDialog'),catalogGrid=$('vsCatalogGrid');
 function showCatalog(){const q=$('vsCatalogSearch').value.toLocaleLowerCase('bs');catalogGrid.replaceChildren();for(const item of (catalogItems||[]).filter(x=>String(x.name).toLocaleLowerCase('bs').includes(q))){const b=document.createElement('button');b.type='button';const img=new Image();img.src=item.image;img.alt='';img.loading='lazy';const label=document.createElement('span');label.textContent=item.name;b.append(img,label);b.onclick=async()=>{if(busy)return;b.disabled=true;try{const url=new URL(item.image,location.origin);if(url.origin!==location.origin)throw Error('Fotografija nije iz web-shopa.');const r=await fetch(url);if(!r.ok)throw Error('Fotografija nije dostupna.');const blob=await r.blob();if(!blob.type.startsWith('image/'))throw Error('Datoteka nije fotografija.');await addFiles([new File([blob],item.name+'.'+(blob.type.split('/')[1]||'jpg'),{type:blob.type})]);if(dialog.open)dialog.close();}catch(e){$('vsCatalogStatus').textContent=e.message;}finally{b.disabled=false;}};catalogGrid.append(b);}}
 $('vsCatalog').onclick=async()=>{if(exporting)return;dialog.showModal();$('vsCatalogStatus').textContent='Učitavam fotografije…';try{if(!catalogItems){const r=await fetch('/api/storefront?resource=products',{cache:'no-store'});if(!r.ok)throw Error('Katalog nije dostupan.');const data=await r.json();if(!Array.isArray(data))throw Error('Katalog nije dostupan.');catalogItems=data.filter(x=>x.image&&x.name&&x.available!==false);}showCatalog();$('vsCatalogStatus').textContent='Klikni na proizvod da dodaš fotografiju kao novu scenu.';}catch(e){$('vsCatalogStatus').textContent=e.message;}};
 $('vsCatalogClose').onclick=()=>dialog.close();$('vsCatalogSearch').oninput=showCatalog;
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&exporting){finishRecording(true);status('Izvoz je prekinut jer je kartica bila u pozadini.');}});
 syncProject();syncInspector();updateLists();render();
 return {async open(){if(opened){render();return;}opened=true;busy=true;try{const draft=await draftRead();if(draft?.version===1){await hydrate(draft);status('Lokalni projekt je učitan.');}else status('Studio je spreman.');}catch{status('Studio je spreman. Lokalna pohrana nije dostupna u ovom pregledniku.');}finally{busy=false;}},close(){if(exporting)finishRecording(true);else stop();},};
}
