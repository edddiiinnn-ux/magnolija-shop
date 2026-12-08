const $ = id => document.getElementById(id);
const apkSimpleMode=Number(new URLSearchParams(location.search).get("app")||0)>=51;
if(apkSimpleMode){document.documentElement.classList.add("magnolia-apk-photo-only");document.body.classList.add("magnolia-apk-photo-only");}
const canvas=$("studioCanvas"),ctx=canvas?.getContext("2d");
if(canvas&&ctx){
 const fileInput=$("studioFile"),cameraInput=$("studioCamera"),removeBtn=$("studioRemoveBg"),fallbackBtn=$("studioRemoveBgFallback"),restoreBtn=$("studioRestoreOriginal"),saveBtn=$("studioSaveMedia"),saveOriginalBtn=$("studioSaveOriginal"),productBtn=$("studioCreateProduct"),updateProductBtn=$("studioUpdateProduct"),status=$("studioStatus"),modelStatus=$("studioModelStatus"),empty=$("studioEmpty");
 const controls={scale:$("studioScale"),x:$("studioX"),y:$("studioY"),shadow:$("studioShadow"),cropZoom:$("studioCropZoom"),cropX:$("studioCropX"),cropY:$("studioCropY"),brightness:$("studioBrightness"),contrast:$("studioContrast"),saturation:$("studioSaturation"),warmth:$("studioWarmth"),sharpness:$("studioSharpness")};
 const outputs={scale:$("studioScaleValue"),x:$("studioXValue"),y:$("studioYValue"),shadow:$("studioShadowValue"),cropZoom:$("studioCropZoomValue"),cropX:$("studioCropXValue"),cropY:$("studioCropYValue"),brightness:$("studioBrightnessValue"),contrast:$("studioContrastValue"),saturation:$("studioSaturationValue"),warmth:$("studioWarmthValue"),sharpness:$("studioSharpnessValue")};
 let original=null,previewImage=null,subject=null,subjectBase=null,subjectEditCanvas=null,subjectSourceCanvas=null,subjectRect=null,shadowSilhouette=null,brushActive=false,logo=null,sceneImage=null,scenePreset="cream",generatedScene=null,drag=null,modelPromise=null,transformersModulePromise=null,birefnetPromise=null,ormbgPromise=null,busy=false,loadingSource=false,drawQueued=false,editingProduct=null,editingProductImageMode=false,lastSavedCutoutUrl=null,lastOperationError="",bouquetRotation=0,bouquetOffsetX=0,bouquetOffsetY=0,activePointers=new Map(),gesture=null,sceneReady=Promise.resolve(false);
 const say=(msg,error=false)=>{if(status){status.textContent=msg;status.classList.toggle("error",error);}};
 const describeAIError=(value)=>{
  try{
   if(value instanceof Error)return [value.name||"Error",value.message||"(prazna poruka)",value.cause?"cause="+(value.cause?.stack||value.cause?.message||String(value.cause)):"",value.stack||""].filter(Boolean).join(" | ").slice(0,1800);
   if(typeof value==="string")return value.slice(0,1800)||"(prazan tekst)";
   if(value===null)return "null";
   if(value===undefined)return "undefined";
   if(typeof value==="object"){let json;try{json=JSON.stringify(value);}catch(_){json=String(value);}return (value.name?String(value.name)+": ":"")+(value.message?String(value.message)+" | ":"")+String(json||Object.prototype.toString.call(value)).slice(0,1800);}
   return String(value).slice(0,1800);
  }catch(_){return "Nepoznat tip greške (nije moguće serijalizovati).";}
 };
 const setModel=msg=>{if(modelStatus)modelStatus.textContent=msg;};
 const imgFromFile=file=>new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),im=new Image();im.onload=()=>{URL.revokeObjectURL(url);resolve(im)};im.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Fotografija se ne može otvoriti."))};im.src=url;});
 const makeStudioPreview=(source,max=1400)=>{const width=source.naturalWidth||source.width,height=source.naturalHeight||source.height,ratio=Math.min(1,max/Math.max(width,height));if(ratio===1)return source;const preview=document.createElement("canvas");preview.width=Math.max(1,Math.round(width*ratio));preview.height=Math.max(1,Math.round(height*ratio));const previewCtx=preview.getContext("2d",{alpha:false});if(!previewCtx)throw new Error("Ne mogu pripremiti pregled fotografije.");previewCtx.imageSmoothingEnabled=true;previewCtx.imageSmoothingQuality="high";previewCtx.drawImage(source,0,0,preview.width,preview.height);return preview;};
 const loadLogo=()=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src="/uploads/magnolija-logo.jpg";});
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const val=(key,def)=>Number(controls[key]?.value??def);
 const scheduleDraw=()=>{if(drawQueued)return;drawQueued=true;requestAnimationFrame(()=>{drawQueued=false;draw();});};
 function buildStudioScene(preset){
 const c=document.createElement("canvas");c.width=1200;c.height=1500;const g=c.getContext("2d");
 const palettes={
  marble:["#f8f5ef","#e8e0d5","#d4c8b8"],stone:["#eee5d9","#d8c8b7","#bda996"],linen:["#f5eee3","#e7dac9","#d8c8b5"],dark:["#334238","#1e2b24","#17211c"],
  cream:["#eee1d1","#e5d4c0","#d8c2aa"],magnoliaSoft:["#f7f0e8","#eaded1","#cdb9a7"],magnoliaWindow:["#f6f0e6","#e6d8c7","#cbb69f"],magnoliaArch:["#f5eee5","#e5d7c8","#c8b39f"],magnoliaGarden:["#eee9df","#d9d7c9","#b7b7a4"],magnoliaEvening:["#e8ddd2","#bca99b","#786f65"]
 };
 const colors=palettes[preset]||palettes.magnoliaSoft,grad=g.createLinearGradient(0,0,1200,1500);grad.addColorStop(0,colors[0]);grad.addColorStop(.58,colors[1]);grad.addColorStop(1,colors[2]);g.fillStyle=grad;g.fillRect(0,0,1200,1500);
 const randFactory=()=>{let seed=29;return()=>{seed=(seed*9301+49297)%233280;return seed/233280;};};const rand=randFactory();
 // Soft plaster texture and natural light falloff.
 const glow=g.createRadialGradient(260,260,30,330,390,1050);glow.addColorStop(0,preset==="cream"?"rgba(255,250,241,.24)":"rgba(255,255,255,.62)");glow.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=glow;g.fillRect(0,0,1200,1200);
 g.save();g.globalAlpha=preset==="cream"?.055:.035;for(let i=0;i<5200;i++){g.fillStyle=rand()>.5?"#fff":"#766657";g.fillRect(rand()*1200,rand()*1500,1+rand()*2,1+rand()*2);}g.restore();
 // The catalogue default is a quiet cream-white sweep: no props, foliage, lettering or decorative objects.
 if(preset==="cream"){
  const floorY=1090,soft=g.createLinearGradient(0,floorY-35,0,1500);
  soft.addColorStop(0,"rgba(232,215,194,.16)");soft.addColorStop(.18,"rgba(218,197,173,.30)");soft.addColorStop(1,"rgba(207,183,155,.38)");
  g.fillStyle=soft;g.fillRect(0,floorY,1200,410);
  g.save();g.globalAlpha=.025;g.strokeStyle="#b7aa98";g.lineWidth=1;
  for(let i=0;i<24;i++){const y=floorY+18+i*18;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(360,y-3,820,y+4,1200,y);g.stroke();}
  g.restore();
  return c;
 }
 // Architectural backdrop: soft rounded niche or an elegant wall panel.
 if(["magnoliaArch","magnoliaEvening","magnoliaGarden"].includes(preset)){
  g.save();g.fillStyle=preset==="magnoliaEvening"?"rgba(42,48,41,.12)":"rgba(255,255,255,.22)";
  g.beginPath();g.moveTo(250,1010);g.lineTo(250,440);g.bezierCurveTo(250,170,950,170,950,440);g.lineTo(950,1010);g.closePath();g.fill();
  g.strokeStyle=preset==="magnoliaEvening"?"rgba(255,255,255,.16)":"rgba(255,255,255,.48)";g.lineWidth=5;g.stroke();g.restore();
 }
 if(preset==="magnoliaWindow"){
  g.save();g.globalAlpha=.2;g.fillStyle="#fff";g.fillRect(90,110,365,710);g.fillStyle="#c7b9a8";g.fillRect(265,110,8,710);g.fillRect(90,455,365,8);
  g.filter="blur(22px)";g.fillStyle="rgba(255,255,255,.7)";g.beginPath();g.moveTo(455,150);g.lineTo(880,900);g.lineTo(540,900);g.closePath();g.fill();g.restore();
 }
 // Delicate botanical shadows on the wall, deliberately subtle behind the bouquet.
 if(["magnoliaSoft","magnoliaWindow","magnoliaArch","magnoliaGarden"].includes(preset)){
  g.save();g.translate(preset==="magnoliaGarden"?1060:100,250);g.rotate(-.32);g.globalAlpha=.09;g.fillStyle="#53604c";
  for(let branch=0;branch<4;branch++){g.save();g.rotate(branch*.22);g.strokeStyle="#52604d";g.lineWidth=7;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(80,180,120,320,240,500);g.stroke();
   for(let k=0;k<7;k++){const x=45+k*26,y=90+k*55;g.save();g.translate(x,y);g.rotate((k%2?-.8:.8));g.beginPath();g.ellipse(0,0,26,75,0,0,Math.PI*2);g.fill();g.restore();}g.restore();}
  g.restore();
 }
 // Countertop with a softly lit edge and subtle stone grain.
 const horizon=preset==="magnoliaGarden"?1080:1060,table=g.createLinearGradient(0,horizon,0,1500);
 const tableTop=preset==="magnoliaEvening"?"#88796d":preset==="magnoliaGarden"?"#c3c0b1":"#ddcbbb";
 table.addColorStop(0,tableTop);table.addColorStop(.12,preset==="magnoliaEvening"?"#6f665c":"#cbb8a5");table.addColorStop(1,preset==="magnoliaEvening"?"#514b44":"#b69f8a");
 g.fillStyle=table;g.fillRect(0,horizon,1200,440);
 g.save();g.globalAlpha=.22;g.strokeStyle=preset==="magnoliaEvening"?"#eee1d2":"#fff";g.lineWidth=3;g.beginPath();g.moveTo(0,horizon+8);g.lineTo(1200,horizon+8);g.stroke();
 for(let i=0;i<18;i++){g.globalAlpha=.035;g.lineWidth=1+rand()*2;g.beginPath();const y=horizon+55+i*24;g.moveTo(0,y);g.bezierCurveTo(300,y-15,780,y+18,1200,y-8);g.stroke();}g.restore();
 // Small styling props at the far edges, leaving the central bouquet area clear.
 if(["magnoliaSoft","magnoliaArch","magnoliaEvening"].includes(preset)){
  g.save();g.globalAlpha=.16;g.fillStyle=preset==="magnoliaEvening"?"#e8d9c7":"#fffaf3";
  g.beginPath();g.ellipse(1020,1030,72,22,0,0,Math.PI*2);g.fill();g.fillRect(980,915,80,115);g.beginPath();g.ellipse(1020,915,40,13,0,0,Math.PI*2);g.fill();
  g.strokeStyle=preset==="magnoliaEvening"?"#d7c6b4":"#a79a89";g.lineWidth=3;g.beginPath();g.moveTo(1020,915);g.bezierCurveTo(970,850,1000,820,1020,790);g.bezierCurveTo(1060,840,1070,870,1020,915);g.stroke();g.restore();
 }
 return c;
}
function drawBackground(){
 if(!apkSimpleMode&&scenePreset!=="signature"){
  if(!generatedScene)generatedScene=buildStudioScene(scenePreset);
  ctx.drawImage(generatedScene,0,0,1200,1500);return;
 }
 if(sceneImage&&sceneImage.complete&&sceneImage.naturalWidth){
  const sw=sceneImage.naturalWidth,sh=sceneImage.naturalHeight;
  const scale=Math.max(1200/sw,1500/sh),cropW=1200/scale,cropH=1500/scale,sx=(sw-cropW)/2,sy=(sh-cropH)/2;
  ctx.drawImage(sceneImage,sx,sy,cropW,cropH,0,0,1200,1500);
 }else{ctx.fillStyle="#eee7de";ctx.fillRect(0,0,1200,1500);ctx.fillStyle="#5c5148";ctx.font="28px sans-serif";ctx.textAlign="center";ctx.fillText("Učitavam Magnolija posteljinu…",600,750);}
}
function drawBrand(){
 if(!logo)return;
 ctx.save();ctx.beginPath();ctx.arc(1090,1400,62,0,Math.PI*2);ctx.clip();
 ctx.globalAlpha=.14;ctx.globalCompositeOperation="multiply";
 const side=Math.min(logo.width,logo.height),sx=(logo.width-side)/2,sy=(logo.height-side)/2;
 ctx.drawImage(logo,sx,sy,side,side,1028,1338,124,124);ctx.restore();
}
function draw(){
  if(!ctx)return;
  if(editingProductImageMode&&original&&!subject){
   ctx.clearRect(0,0,canvas.width,canvas.height);
   drawBackground();
   ctx.save();
   ctx.fillStyle="rgba(38,34,30,.76)";
   ctx.fillRect(90,650,1020,200);
   ctx.fillStyle="#fff";
   ctx.textAlign="center";
   ctx.font="600 34px sans-serif";
   ctx.fillText("Buket još nije izdvojen",600,730);
   ctx.font="24px sans-serif";
   ctx.fillText("Fotografija artikla je sigurna. Sačekaj AI obradu ili pokušaj ponovo.",600,785);
   ctx.restore();
   if(empty)empty.hidden=true;
   if(saveBtn)saveBtn.disabled=true;
   if(saveOriginalBtn)saveOriginalBtn.disabled=true;
   if(productBtn)productBtn.disabled=true;
   if(updateProductBtn)updateProductBtn.disabled=true;
   return;
  }
  drawBackground();
    if(subject){
   const requestedW=790*(val("scale",100)/100)*(val("cropZoom",100)/100),ratio=subject.height/subject.width;
   const fit=Math.min(1,1080/requestedW,1120/(requestedW*ratio));
   const w=requestedW*fit,h=w*ratio;
   const x=600-w/2+bouquetOffsetX+(editingProductImageMode?0:val("x",0)*7.2)+val("cropX",0)*7.2,y=750-h/2+bouquetOffsetY+(editingProductImageMode?0:val("y",0)*7.2)+val("cropY",0)*7.2;subjectRect={x,y,w,h};
   const shadow=val("shadow",55)/100,cx=x+w/2,cy=y+h/2;
   if(shadow){const sil=shadowSilhouette||subject;ctx.save();ctx.translate(cx,cy);ctx.rotate(bouquetRotation*Math.PI/180);ctx.globalAlpha=shadow*.20;ctx.filter="blur("+Math.max(5,Math.min(16,w*.018))+"px)";ctx.drawImage(sil,-w/2+3,-h/2+Math.max(4,h*.012),w,h);ctx.globalAlpha=shadow*.24;ctx.filter="blur("+Math.max(16,Math.min(38,w*.042))+"px)";ctx.drawImage(sil,-w/2+8,-h/2+Math.max(10,h*.028),w,h);ctx.restore();ctx.save();ctx.globalAlpha=shadow*.09;ctx.filter="blur(18px)";ctx.fillStyle="#54473c";ctx.beginPath();ctx.ellipse(cx,Math.min(1490,cy+h*.42),Math.max(50,w*.25),Math.max(10,w*.028),0,0,Math.PI*2);ctx.fill();ctx.restore();}
   ctx.save();ctx.translate(cx,cy);ctx.rotate(bouquetRotation*Math.PI/180);ctx.filter=`brightness(${val("brightness",100)}%) contrast(${val("contrast",100)}%) saturate(${val("saturation",100)}%) sepia(${val("warmth",0)/250})`;ctx.drawImage(subject,-w/2,-h/2,w,h);ctx.restore();
  }else if(original&&!editingProductImageMode){
   // Before background removal, preview a newly uploaded bouquet cropped into the catalogue frame.
   const src=previewImage||original;
   const zoom=val("cropZoom",100)/100,scale=Math.max(canvas.width/src.width,canvas.height/src.height)*zoom;
   const sw=canvas.width/scale,sh=canvas.height/scale;
   const sx=clamp((src.width-sw)/2+(val("cropX",0)/100)*src.width*.35,0,Math.max(0,src.width-sw));
   const sy=clamp((src.height-sh)/2+(val("cropY",0)/100)*src.height*.35,0,Math.max(0,src.height-sh));
   ctx.save();ctx.globalAlpha=.96;ctx.filter=`brightness(${val("brightness",100)}%) contrast(${val("contrast",100)}%) saturate(${val("saturation",100)}%) sepia(${val("warmth",0)/250})`;ctx.drawImage(src,sx,sy,sw,sh,110,240,980,1120);ctx.restore();
  }
  // Keep catalogue images clean: no watermark or decorative overlay.
  const sharp=val("sharpness",0);
  if(sharp>0){try{const w=canvas.width,h=canvas.height,im=ctx.getImageData(0,0,w,h),src=im.data,out=new Uint8ClampedArray(src),a=sharp/100*0.9,center=1+4*a;for(let y=1;y<h-1;y++){for(let x=1;x<w-1;x++){const i=(y*w+x)*4;for(let c=0;c<3;c++)out[i+c]=Math.max(0,Math.min(255,src[i+c]*center-a*(src[i-4+c]+src[i+4+c]+src[i-w*4+c]+src[i+w*4+c])));}}im.data.set(out);ctx.putImageData(im,0,0);}catch(e){console.warn("Magnolija sharpen skipped",e);}}
    if(empty)empty.hidden=!!original;
  const ready=!!original&&!loadingSource;
  if(saveBtn)saveBtn.disabled=!ready||busy;
  if(saveOriginalBtn)saveOriginalBtn.disabled=!ready||busy;
  if(productBtn)productBtn.disabled=!ready||busy;if(updateProductBtn)updateProductBtn.disabled=!ready||busy||!editingProduct||(editingProductImageMode&&!subject);
 }
 function updateControls(){
  for(const key of Object.keys(controls)){const el=controls[key],out=outputs[key];if(el&&out){const fallback=({scale:100,cropZoom:100,brightness:100,contrast:100,saturation:100})[key]??0;out.value=(key==="scale"||key==="cropZoom"||key==="brightness"||key==="contrast"||key==="saturation"?Math.round(val(key,fallback))+"%":Math.round(val(key,0))+"%");}}
  scheduleDraw();
 }
 Object.entries(controls).forEach(([key,el])=>el?.addEventListener("input",updateControls));
 async function acceptFile(file){
  if(!file)return;
  if(busy||loadingSource){say("Sačekaj da se trenutna obrada fotografije završi prije učitavanja nove.",true);return;}
  if(!/^image\/(jpeg|png|webp)$/i.test(file.type)){say("Koristi JPG, PNG ili WEBP fotografiju.",true);return;}
  if(file.size>15*1024*1024){say("Fotografija je prevelika. Maksimalna ulazna veličina je 15 MB.",true);return;}
  loadingSource=true;draw();
  try{
   const ready=await sceneReady;if(!ready||(apkSimpleMode?!sceneImage?.naturalWidth:!generatedScene))throw new Error("Kremasto-bijela pozadina nije spremna. Osvježi Foto studio i pokušaj ponovo.");
   editingProduct=null;editingProductImageMode=false;if(updateProductBtn)updateProductBtn.hidden=true;
   original=await imgFromFile(file);subject=null;subjectBase=null;subjectEditCanvas=null;subjectSourceCanvas=null;subjectRect=null;shadowSilhouette=null;bouquetRotation=0;activePointers.clear();gesture=null;
   previewImage=makeStudioPreview(original);
   if(removeBtn)removeBtn.disabled=false;if(fallbackBtn)fallbackBtn.disabled=false;if(restoreBtn)restoreBtn.disabled=false;
   if(empty)empty.hidden=true;
   say("Fotografija je učitana. Automatski pokrećem izdvajanje buketa i postavljanje na Magnolija pozadinu.");
   draw();
   loadingSource=false;
   applyBirefnetCutout();
  }catch(e){loadingSource=false;draw();say(e.message,true);}
 }

 async function loadExistingProduct(detail){
  lastOperationError="";
  if(busy||loadingSource){lastOperationError="Foto Studio je zauzet drugom obradom.";say(lastOperationError,true);return false;}
  if(!detail||!detail.id||!detail.image){lastOperationError="Artikal nema ID ili fotografiju.";say(lastOperationError,true);return false;}
  loadingSource=true;
  editingProduct={id:String(detail.id),name:String(detail.name||"Artikal"),image:String(detail.image)};
  editingProductImageMode=true;original=null;previewImage=null;subject=null;subjectBase=null;subjectEditCanvas=null;subjectSourceCanvas=null;subjectRect=null;shadowSilhouette=null;draw();
  if(updateProductBtn){updateProductBtn.hidden=false;updateProductBtn.textContent="Sačuvaj novu sliku na artiklu „"+editingProduct.name+"”";}
  say("Učitavam postojeću fotografiju artikla „"+editingProduct.name+"”…");
  try{
   const response=await fetch(editingProduct.image,{credentials:"same-origin",cache:"no-store"});
   if(!response.ok)throw new Error("Postojeća fotografija nije dostupna (HTTP "+response.status+").");
   const blob=await response.blob();
   if(!/^image\/(jpeg|png|webp)$/i.test(blob.type))throw new Error("Fotografija artikla nije u podržanom JPG, PNG ili WEBP formatu.");
   const file=new File([blob],(editingProduct.id||"artikal")+"-original."+({ "image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[blob.type]||"webp"),{type:blob.type});
   editingProductImageMode=true;
   original=await imgFromFile(file);previewImage=makeStudioPreview(original);
   subject=null;subjectBase=null;subjectEditCanvas=null;subjectSourceCanvas=null;subjectRect=null;shadowSilhouette=null;bouquetRotation=0;bouquetOffsetX=0;bouquetOffsetY=0;lastSavedCutoutUrl=detail.studioCutout||null;
   for(const [key,el] of Object.entries(controls))if(el)el.value=({scale:100,x:0,y:0,shadow:0,cropZoom:100,cropX:0,cropY:0,brightness:100,contrast:100,saturation:100,warmth:0,sharpness:0})[key];
   updateControls();if(empty)empty.hidden=true;if(fileInput)fileInput.value="";
   let restoredCutout=false;
   if(detail.studioCutout){
    const cutoutResponse=await fetch(detail.studioCutout,{credentials:"same-origin",cache:"no-store"});
    if(!cutoutResponse.ok)throw new Error("Sačuvani izdvojeni buket nije dostupan. Original artikla nije izmijenjen.");
    const cutoutBlob=await cutoutResponse.blob();
    if(!/^image\/(png|webp)$/i.test(cutoutBlob.type))throw new Error("Sačuvani sloj buketa nije u ispravnom formatu.");
    const cutoutFile=new File([cutoutBlob],(editingProduct.id||"artikal")+"-buket.webp",{type:cutoutBlob.type});
    const cutoutImage=await imgFromFile(cutoutFile);
    const cutCanvas=document.createElement("canvas");cutCanvas.width=cutoutImage.naturalWidth||cutoutImage.width;cutCanvas.height=cutoutImage.naturalHeight||cutoutImage.height;
    cutCanvas.getContext("2d").drawImage(cutoutImage,0,0);
    subjectBase=cutCanvas;subjectEditCanvas=document.createElement("canvas");subjectEditCanvas.width=cutCanvas.width;subjectEditCanvas.height=cutCanvas.height;
    subjectEditCanvas.getContext("2d").drawImage(cutCanvas,0,0);subject=subjectEditCanvas;shadowSilhouette=cutCanvas;
    const transform=detail.studioTransform&&typeof detail.studioTransform==="object"?detail.studioTransform:{};
    bouquetRotation=Number(transform.rotation)||0;bouquetOffsetX=Number(transform.offsetX)||0;bouquetOffsetY=Number(transform.offsetY)||0;
    for(const [key,value] of Object.entries({scale:transform.scale??100,x:transform.x??0,y:transform.y??0,shadow:transform.shadow??0,cropZoom:100,cropX:0,cropY:0,brightness:transform.brightness??100,contrast:transform.contrast??100,saturation:transform.saturation??100,warmth:transform.warmth??0,sharpness:0}))if(controls[key])controls[key].value=value;
    updateControls();restoredCutout=true;
    say("Učitavam ranije izdvojeni buket. AI obrada nije potrebna — možeš ga odmah pomjerati i rotirati.");
   }
   if(!restoredCutout){
    say("Ovaj artikal još nema sačuvan izdvojeni buket. AI će ga izdvojiti samo ovaj put…");
    loadingSource=false;
    await applyBirefnetCutout();
    if(!subject)throw new Error(lastOperationError||"AI nije uspio izdvojiti buket iz postojeće fotografije. Original artikla nije izmijenjen.");
   }else loadingSource=false;
  }catch(error){loadingSource=false;lastOperationError=error?.message||"Greška pri učitavanju fotografije.";draw();say("Nisam uspio učitati postojeću fotografiju: "+lastOperationError,true);return false;}
  return !!(original&&subject&&!busy&&!loadingSource);
 }
 window.MagnoliaStudioBatchRebuild=async function(products,onProgress){
  if(busy||loadingSource)throw new Error("Foto Studio je zauzet drugom obradom.");
  if(!Array.isArray(products))throw new Error("Lista artikala nije ispravna.");
  const results={total:products.length,success:0,failed:[]};
  await sceneReady;
  if(!generatedScene)throw new Error("Kremasto-bijela pozadina nije učitana.");
  for(let index=0;index<products.length;index++){
   const product=products[index];
   lastOperationError="";
   try{
    onProgress?.({index:index+1,total:products.length,name:product.name||String(product.id),status:"processing"});
    const loaded=await loadExistingProduct(product);
    if(!loaded)throw new Error(lastOperationError||"Učitavanje ili AI izdvajanje nije uspjelo.");
    if(!original||!subject||busy||loadingSource)throw new Error(lastOperationError||"AI nije završio izdvajanje buketa.");
    lastOperationError="";
    const imageUrl=await save();
    if(!imageUrl)throw new Error(lastOperationError||"Čuvanje završne fotografije nije uspjelo.");
    if(!lastSavedCutoutUrl)throw new Error("Prozirni sloj buketa nije sačuvan.");
    if(typeof window.MagnoliaStudioUpdateProductImage!=="function")throw new Error("Veza s katalogom nije dostupna.");
    await window.MagnoliaStudioUpdateProductImage(product.id,imageUrl,lastSavedCutoutUrl,getStudioTransform());
    results.success++;
    onProgress?.({index:index+1,total:products.length,name:product.name||String(product.id),status:"success"});
   }catch(error){
    const message=lastOperationError||describeAIError(error)||"Greška pri obradi.";
    results.failed.push({id:product.id,name:product.name||String(product.id),error:message});
    onProgress?.({index:index+1,total:products.length,name:product.name||String(product.id),status:"failed",error:message});
   }finally{busy=false;loadingSource=false;}
  }
  const reasonCounts={};
  for(const item of results.failed){const reason=item.error.slice(0,700);reasonCounts[reason]=(reasonCounts[reason]||0)+1;}
  const reasons=Object.entries(reasonCounts).map(([reason,count])=>count+"× "+reason).join(" · ");
  say("Grupna obrada završena: "+results.success+" uspješno, "+results.failed.length+" preskočeno."+(reasons?" Detalji: "+reasons:""));
  return results;
 };
 window.MagnoliaStudioLoadProduct=loadExistingProduct;
 window.addEventListener("magnolia:studio-load-product",event=>{sessionStorage.removeItem("magnolija-studio-edit-product");loadExistingProduct(event.detail);});
 const pendingProduct=sessionStorage.getItem("magnolija-studio-edit-product");
 if(pendingProduct){
  try{const detail=JSON.parse(pendingProduct);sessionStorage.removeItem("magnolija-studio-edit-product");loadExistingProduct(detail);}
  catch(error){sessionStorage.removeItem("magnolija-studio-edit-product");say("Podaci o artiklu nisu mogli biti učitani.",true);}
 }
 fileInput?.addEventListener("change",e=>acceptFile(e.target.files?.[0]));
 $("studioAutoEnhance")?.addEventListener("click",()=>{
  if(!original){say("Prvo odaberi fotografiju.",true);return;}
  let average=128;try{const sample=document.createElement("canvas");sample.width=64;sample.height=64;const sc=sample.getContext("2d",{willReadFrequently:true});sc.drawImage(previewImage||original,0,0,64,64);const d=sc.getImageData(0,0,64,64).data;let total=0,count=0;for(let i=0;i<d.length;i+=16){total+=(d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722);count++;}average=total/count;}catch(e){}
  const settings={brightness:clamp(Math.round(108+(128-average)*.12),96,122),contrast:108,saturation:110,warmth:4,sharpness:18,shadow:38};
  for(const [key,value] of Object.entries(settings))if(controls[key])controls[key].value=value;
  updateControls();say("Primijenjeno je automatsko poboljšanje. Po želji dodatno prilagodi boje i oštrinu.");
 });
 $("studioRemoveExtraShadow")?.addEventListener("click",()=>{if(controls.shadow)controls.shadow.value=0;updateControls();say("Uklonjena je dodatna sjena koju Studio dodaje ispod buketa.");});
 cameraInput?.addEventListener("change",e=>acceptFile(e.target.files?.[0]));
 restoreBtn?.addEventListener("click",()=>{if(busy||loadingSource)return;subject=null;subjectBase=null;subjectEditCanvas=null;subjectRect=null;draw();say("Vraćen je original. Možeš ponovo izdvojiti buket.");});
 async function getRemovalModule(){
  if(!modelPromise)modelPromise=(async()=>{
   try{return await import("https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.8/+esm");}
   catch(primaryError){
    console.warn("IMG.LY jsDelivr nije dostupan; pokušavam alternativni CDN.",primaryError);
    return await import("https://esm.sh/@imgly/background-removal@1.5.8");
   }
  })().catch(error=>{modelPromise=null;throw error;});
  return modelPromise;
 }
 async function getTransformersModule(){
  if(!transformersModulePromise)transformersModulePromise=(async()=>{
   let lib;
   try{lib=await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1");}
   catch(primaryError){
    console.warn("Transformers.js jsDelivr nije dostupan; pokušavam alternativni CDN.",primaryError);
    lib=await import("https://esm.sh/@huggingface/transformers@3.8.1");
   }
   // Firefox 115/ESR compatibility: avoid threaded and SIMD WASM variants.
   const firefox=(navigator.userAgent||"").match(/Firefox\/(\d+)/);
   if(firefox&&Number(firefox[1])<=120){
    const wasm=lib.env?.backends?.onnx?.wasm;
    if(wasm){
     wasm.numThreads=1;
     wasm.proxy=false;
     // Transformers.js 3.8.1 uses this exact ONNX Runtime Web build.
     // Its published browser artifacts use the SIMD WASM binary; disabling SIMD
     // makes ORT request a binary that this build does not ship.
     wasm.simd=true;
     wasm.wasmPaths="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0-dev.20250409-89f8206ba4/dist/";
     console.info("Magnolija Studio: Firefox-compatible ONNX Runtime WASM path configured.",{
      firefoxVersion:Number(firefox[1]),
      simd:wasm.simd,
      threads:wasm.numThreads,
      crossOriginIsolated:!!globalThis.crossOriginIsolated
     });
    }
   }
   return lib;
  })().catch(error=>{transformersModulePromise=null;throw error;});
  return transformersModulePromise;
 }
 async function getBirefnet(){
  if(!birefnetPromise)birefnetPromise=(async()=>{
   const lib=await getTransformersModule();
   lib.env.useBrowserCache=true;
   const opts={progress_callback:info=>{
    if(info?.status==="progress"&&Number.isFinite(info.progress)){
     const pct=Math.max(0,Math.min(100,Math.round(info.progress)));
     setModel("Preuzimanje profesionalnog BiRefNet AI modela: "+pct+"%"+(info.file?" · "+String(info.file).split("/").pop():"")+" — ostavi prozor otvoren.");
    }else if(info?.status==="initiate")setModel("Povezujem se s BiRefNet AI modelom…");
   }};
   const load=async(modelId,options)=>{
    const model=await lib.AutoModel.from_pretrained(modelId,{...options,...opts});
    const processor=await lib.AutoProcessor.from_pretrained(modelId);
    return {model,processor,RawImage:lib.RawImage,modelId};
   };
   if(navigator.gpu){
    try{
     setModel("Učitavam BiRefNet Professional u WebGPU režimu…");
     return await load("onnx-community/BiRefNet-ONNX",{device:"webgpu",dtype:"fp16"});
    }catch(error){console.warn("Puni BiRefNet nije dostupan na ovom GPU-u; prelazim na lakšu verziju.",error);}
   }
   setModel("Učitavam BiRefNet Lite za kompatibilan rad na ovom uređaju…");
   return await load("onnx-community/BiRefNet_lite-ONNX",{device:"wasm",dtype:"fp32"});
  })().catch(error=>{birefnetPromise=null;throw error;});
  return birefnetPromise;
 }
 function makeOriginalBlob(max=2400){
  return new Promise((resolve,reject)=>{
   const sourceWidth=original.naturalWidth||original.width,sourceHeight=original.naturalHeight||original.height,ratio=Math.min(1,max/Math.max(sourceWidth,sourceHeight));
   const full=document.createElement("canvas");full.width=Math.max(1,Math.round(sourceWidth*ratio));full.height=Math.max(1,Math.round(sourceHeight*ratio));
   const fullCtx=full.getContext("2d");if(!fullCtx){reject(new Error("Ne mogu pripremiti fotografiju za AI obradu."));return;}
   fullCtx.imageSmoothingEnabled=true;fullCtx.imageSmoothingQuality="high";fullCtx.drawImage(original,0,0,full.width,full.height);
   full.toBlob(blob=>{full.width=1;full.height=1;blob?resolve(blob):reject(new Error("Ne mogu pripremiti fotografiju za AI obradu."));},"image/png");
  });
 }
 async function applyOrmbgCutout(){
  setModel("Pokrećem ORMBG model za izdvajanje buketa…");
  const lib=await getTransformersModule();
  lib.env.useBrowserCache=true;
  if(!ormbgPromise)ormbgPromise=(async()=>{
   const modelId="onnx-community/ormbg-ONNX";
   const opts={progress_callback:info=>{
    if(info?.status==="progress"&&Number.isFinite(info.progress)){
     const pct=Math.max(0,Math.min(100,Math.round(info.progress)));
     setModel("Preuzimanje rezervnog AI modela: "+pct+"%"+(info.file?" · "+String(info.file).split("/").pop():""));
    }else if(info?.status==="initiate")setModel("Povezujem rezervni ORMBG model…");
   }};
   if(navigator.gpu){
    try{return await lib.pipeline("background-removal",modelId,{...opts,device:"webgpu",dtype:"fp16"});}
    catch(e){console.warn("ORMBG WebGPU nije dostupan; prelazim na WASM.",e);}
   }
   return await lib.pipeline("background-removal",modelId,{...opts,device:"wasm",dtype:"uint8"});
  })().catch(e=>{ormbgPromise=null;throw e;});
  const segmenter=await ormbgPromise;
  const progress=$("studioProgressBar");if(progress)progress.style.width="76%";
  setModel("Rezervni AI model odvaja buket od pozadine…");
  const sourceWidth=original.naturalWidth||original.width,sourceHeight=original.naturalHeight||original.height;
  const scale=Math.min(1,1280/Math.max(sourceWidth,sourceHeight));
  const input=document.createElement("canvas");input.width=Math.max(1,Math.round(sourceWidth*scale));input.height=Math.max(1,Math.round(sourceHeight*scale));
  const inputCtx=input.getContext("2d",{alpha:false});if(!inputCtx)throw new Error("Ne mogu pripremiti fotografiju za rezervni AI model.");
  inputCtx.imageSmoothingEnabled=true;inputCtx.imageSmoothingQuality="high";inputCtx.drawImage(original,0,0,input.width,input.height);
  const url=await new Promise((resolve,reject)=>input.toBlob(blob=>{input.width=1;input.height=1;if(!blob){reject(new Error("Ne mogu pripremiti fotografiju za rezervni AI model."));return;}resolve(URL.createObjectURL(blob));},"image/jpeg",.9));
  let result;try{result=await segmenter([url]);}finally{URL.revokeObjectURL(url);}
  const item=result?.[0],cutCanvas=typeof item?.toCanvas==="function"?item.toCanvas():null;
  if(!cutCanvas)throw new Error("ORMBG nije vratio prozirnu sliku. Provjeri preuzimanje modela i podršku preglednika.");
  const width=cutCanvas.width,height=cutCanvas.height,ctx=cutCanvas.getContext("2d",{willReadFrequently:true});
  if(!width||!height||!ctx)throw new Error("ORMBG je vratio neispravnu sliku.");
  let pixels=ctx.getImageData(0,0,width,height).data;
  let minX=width,minY=height,maxX=-1,maxY=-1;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(pixels[(y*width+x)*4+3]>8){if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;}
  pixels=null;
  if(maxX<minX||maxY<minY)throw new Error("ORMBG nije prepoznao buket ili je vratio praznu masku.");
  const pad=Math.max(14,Math.round(Math.max(maxX-minX+1,maxY-minY+1)*.025));
  minX=Math.max(0,minX-pad);minY=Math.max(0,minY-pad);maxX=Math.min(width-1,maxX+pad);maxY=Math.min(height-1,maxY+pad);
  const out=document.createElement("canvas");out.width=maxX-minX+1;out.height=maxY-minY+1;
  const outCtx=out.getContext("2d");outCtx.imageSmoothingEnabled=true;outCtx.imageSmoothingQuality="high";outCtx.drawImage(cutCanvas,minX,minY,out.width,out.height,0,0,out.width,out.height);cutCanvas.width=1;cutCanvas.height=1;
  subjectBase=out;subjectEditCanvas=document.createElement("canvas");subjectEditCanvas.width=out.width;subjectEditCanvas.height=out.height;subjectEditCanvas.getContext("2d").drawImage(out,0,0);
  subjectSourceCanvas=document.createElement("canvas");subjectSourceCanvas.width=out.width;subjectSourceCanvas.height=out.height;
  subjectSourceCanvas.getContext("2d").drawImage(original,minX*sourceWidth/width,minY*sourceHeight/height,out.width*sourceWidth/width,out.height*sourceHeight/height,0,0,out.width,out.height);
  shadowSilhouette=document.createElement("canvas");shadowSilhouette.width=out.width;shadowSilhouette.height=out.height;
  const shadowCtx=shadowSilhouette.getContext("2d");shadowCtx.drawImage(out,0,0);shadowCtx.globalCompositeOperation="source-in";shadowCtx.fillStyle="#30271f";shadowCtx.fillRect(0,0,out.width,out.height);
  subject=subjectEditCanvas;subjectRect=null;
  if(progress)progress.style.width="100%";
  setModel("Rezervni ORMBG model je završio izdvajanje buketa.");
  say("Buket je izdvojen rezervnim AI modelom. Možeš ga pomjerati i rotirati; original je sačuvan.");draw();
 }
 async function applyBirefnetCutout(){
  const progress=$("studioProgress"),bar=$("studioProgressBar");
  busy=true;
  if(removeBtn)removeBtn.disabled=true;
  if(fallbackBtn)fallbackBtn.disabled=true;
  if(restoreBtn)restoreBtn.disabled=true;
  if(progress)progress.hidden=false;
  if(bar)bar.style.width="3%";
  lastOperationError="";
  try{
   setModel("Učitavam novi Magnolija AI sistem za izdvajanje buketa…");
   say("AI obrađuje fotografiju. Original ostaje sačuvan.");
   const sourceWidth=original.naturalWidth||original.width,sourceHeight=original.naturalHeight||original.height;
   if(!sourceWidth||!sourceHeight)throw new Error("Izvorna fotografija nema ispravne dimenzije.");
   const engine=await getBirefnet();
   if(bar)bar.style.width="24%";
   setModel(engine.modelId==="onnx-community/BiRefNet-ONNX"?"BiRefNet Professional analizira rubove latica, listova i grančica…":"BiRefNet Lite analizira buket i čuva meke rubove…");
   const sourceBlob=await makeOriginalBlob(2400);
   const sourceImage=await engine.RawImage.fromBlob(sourceBlob);
   const {pixel_values}=await engine.processor(sourceImage);
   if(bar)bar.style.width="58%";
   setModel("BiRefNet izračunava preciznu prozirnu masku buketa…");
   const prediction=await engine.model({input_image:pixel_values});
   const logits=prediction?.output_image?.[0]||prediction?.output?.[0];
   if(!logits)throw new Error("BiRefNet nije vratio masku izdvajanja.");
   const mask=await engine.RawImage.fromTensor(logits.sigmoid().mul(255).to("uint8")).resize(sourceImage.width,sourceImage.height);
   const rgba=sourceImage.rgba();
   rgba.putAlpha(mask);
   const width=sourceImage.width,height=sourceImage.height;
   const rgbaCanvas=document.createElement("canvas");rgbaCanvas.width=width;rgbaCanvas.height=height;
   const rgbaCtx=rgbaCanvas.getContext("2d",{willReadFrequently:true});
   if(!rgbaCtx)throw new Error("Preglednik ne može pripremiti prozirni rezultat BiRefNet.");
   rgbaCtx.putImageData(new ImageData(new Uint8ClampedArray(rgba.data),width,height),0,0);
   const cutoutBlob=await new Promise((resolve,reject)=>rgbaCanvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Ne mogu sačuvati prozirnu masku BiRefNet.")),"image/png"));
   if(!(cutoutBlob instanceof Blob)||cutoutBlob.size<100)throw new Error("BiRefNet nije vratio ispravnu PNG fotografiju sa prozirnom pozadinom.");
   if(!width||!height)throw new Error("AI rezultat nema ispravne dimenzije.");
   let pixels=rgbaCtx.getImageData(0,0,width,height).data;
   let minX=width,minY=height,maxX=-1,maxY=-1,visible=0;
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const alpha=pixels[(y*width+x)*4+3];
    if(alpha>10){visible++;if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;}
   }
   pixels=null;
   if(maxX<minX||maxY<minY||visible<Math.max(100,width*height*.001))throw new Error("AI nije prepoznao dovoljno dijelova buketa. Originalna fotografija nije izmijenjena.");
   if(visible/(width*height)>.995)throw new Error("BiRefNet nije uklonio dovoljno pozadine. Pokušaj provjeru drugim AI modelom.");
   const pad=Math.max(18,Math.round(Math.max(maxX-minX+1,maxY-minY+1)*.025));
   minX=Math.max(0,minX-pad);minY=Math.max(0,minY-pad);maxX=Math.min(width-1,maxX+pad);maxY=Math.min(height-1,maxY+pad);
   const cut=document.createElement("canvas");cut.width=maxX-minX+1;cut.height=maxY-minY+1;
   const cutCtx=cut.getContext("2d");if(!cutCtx)throw new Error("Ne mogu napraviti završni sloj buketa.");
   cutCtx.imageSmoothingEnabled=true;cutCtx.imageSmoothingQuality="high";
   cutCtx.drawImage(rgbaCanvas,minX,minY,cut.width,cut.height,0,0,cut.width,cut.height);
   rgbaCanvas.width=1;rgbaCanvas.height=1;
   subjectBase=cut;
   subjectEditCanvas=document.createElement("canvas");subjectEditCanvas.width=cut.width;subjectEditCanvas.height=cut.height;
   subjectEditCanvas.getContext("2d").drawImage(cut,0,0);
   subjectSourceCanvas=document.createElement("canvas");subjectSourceCanvas.width=cut.width;subjectSourceCanvas.height=cut.height;
   subjectSourceCanvas.getContext("2d").drawImage(original,minX*sourceWidth/width,minY*sourceHeight/height,cut.width*sourceWidth/width,cut.height*sourceHeight/height,0,0,cut.width,cut.height);
   shadowSilhouette=document.createElement("canvas");shadowSilhouette.width=cut.width;shadowSilhouette.height=cut.height;
   const shadowCtx=shadowSilhouette.getContext("2d");shadowCtx.drawImage(cut,0,0);
   shadowCtx.globalCompositeOperation="source-in";shadowCtx.fillStyle="#30271f";shadowCtx.fillRect(0,0,cut.width,cut.height);
   subject=subjectEditCanvas;subjectRect=null;
   if(bar)bar.style.width="100%";
   setModel("Buket je uspješno izdvojen. Možeš ga pomjerati, povećavati i rotirati.");
   say("AI je izdvojio buket. Originalna fotografija je sačuvana; sada možeš uređivati samo buket.");
   draw();
  }catch(error){
   console.error("Magnolija BiRefNet background removal:",error);
   if(!subject){
    try{
     setModel("BiRefNet nije dostupan. Automatski pokrećem rezervni AI model…");
     await applyOrmbgCutout();
     lastOperationError="";
     return;
    }catch(fallbackError){
     console.error("Magnolija rezervni ORMBG model:",fallbackError);
     error=new Error("BiRefNet nije uspio: "+describeAIError(error)+" | Rezervni AI nije uspio: "+describeAIError(fallbackError));
    }
   }
   lastOperationError="BiRefNet AI izdvajanje: "+describeAIError(error);
   setModel("AI obrada nije završena. Originalna fotografija je sačuvana.");
   say(lastOperationError,true);
  }finally{
   busy=false;
   if(removeBtn)removeBtn.disabled=!original;
   if(fallbackBtn)fallbackBtn.disabled=!original;
   if(restoreBtn)restoreBtn.disabled=!original;
   if(progress)progress.hidden=true;
   draw();
  }
 }
 async function verifyWithOrmbg(){
  if(!original||busy||loadingSource)return;
  const previous={subject,subjectBase,subjectEditCanvas,subjectSourceCanvas,subjectRect,shadowSilhouette};
  busy=true;
  if(removeBtn)removeBtn.disabled=true;if(fallbackBtn)fallbackBtn.disabled=true;if(restoreBtn)restoreBtn.disabled=true;
  const progress=$("studioProgress"),bar=$("studioProgressBar");
  if(progress)progress.hidden=false;if(bar)bar.style.width="8%";
  say("Pokrećem nezavisnu provjeru drugim AI modelom. Postojeći rezultat ostaje sačuvan dok provjera ne uspije.");
  try{
   await applyOrmbgCutout();
   if(!subject)throw new Error("Drugi AI nije napravio ispravan prozirni sloj.");
   say("Drugi AI model je završio. Pregledaj rubove latica, listove i stabljike prije čuvanja.");
  }catch(error){
   subject=previous.subject;subjectBase=previous.subjectBase;subjectEditCanvas=previous.subjectEditCanvas;subjectSourceCanvas=previous.subjectSourceCanvas;subjectRect=previous.subjectRect;shadowSilhouette=previous.shadowSilhouette;
   say("Druga AI provjera nije uspjela: "+(error?.message||error)+". Prethodni rezultat je sačuvan.",true);
  }finally{
   busy=false;if(removeBtn)removeBtn.disabled=!original;if(fallbackBtn)fallbackBtn.disabled=!original;if(restoreBtn)restoreBtn.disabled=!original;
   if(progress)progress.hidden=true;draw();
  }
 }
 removeBtn?.addEventListener("click",()=>{if(original&&!busy&&!loadingSource)applyBirefnetCutout();});
 fallbackBtn?.addEventListener("click",verifyWithOrmbg);
 function canvasToBlob(image,callback){const c=document.createElement("canvas");c.width=image.width;c.height=image.height;c.getContext("2d").drawImage(image,0,0);c.toBlob(callback,"image/png");}
 // Move the bouquet or refine the AI mask with a brush.
 const brushMode=$("studioBrushMode"),brushSize=$("studioBrushSize"),brushValue=$("studioBrushSizeValue");
 function updateGestureBase(){
  const pts=[...activePointers.values()];
  if(pts.length===1)gesture={kind:"move",x:pts[0].x,y:pts[0].y,startX:bouquetOffsetX,startY:bouquetOffsetY};
  else if(pts.length>=2){const a=pts[0],b=pts[1],dx=b.x-a.x,dy=b.y-a.y;gesture={kind:"transform",angle:Math.atan2(dy,dx),distance:Math.max(1,Math.hypot(dx,dy)),rotation:bouquetRotation,scale:val("scale",100),offsetX:bouquetOffsetX,offsetY:bouquetOffsetY,startCenterX:(a.x+b.x)/2,startCenterY:(a.y+b.y)/2};}
  else gesture=null;
 }
 function setRotation(value){bouquetRotation=((Number(value)%360)+360)%360;if(bouquetRotation>180)bouquetRotation-=360;const label=Math.round(bouquetRotation)+"°";for(const id of ["apkBouquetRotation","studioRotation"]){const slider=$(id);if(slider)slider.value=String(Math.round(bouquetRotation));}for(const id of ["apkBouquetRotationValue","studioRotationValue"]){const output=$(id);if(output)output.textContent=label;}scheduleDraw();}
 function addApkPositionControls(){
  if(!apkSimpleMode||$("apkBouquetControls"))return;
  const frame=canvas.closest(".photo-studio-canvas-frame");if(!frame)return;
  const controlsBox=document.createElement("section");controlsBox.id="apkBouquetControls";controlsBox.className="apk-bouquet-controls";
  controlsBox.innerHTML='<div class="apk-bouquet-instructions">Pomjeri buket direktno prstom po fotografiji. Pomoću dva prsta ga rotiraj i povećavaj/smanjuj. Ispod su i precizni klizači.</div><label for="apkBouquetX">Pomjeranje lijevo / desno <output id="apkBouquetXValue">0</output></label><input id="apkBouquetX" type="range" min="-900" max="900" step="5" value="0"><label for="apkBouquetY">Pomjeranje gore / dolje <output id="apkBouquetYValue">0</output></label><input id="apkBouquetY" type="range" min="-1100" max="1100" step="5" value="0"><label for="apkBouquetScale">Veličina buketa <output id="apkBouquetScaleValue">100%</output></label><input id="apkBouquetScale" type="range" min="25" max="180" step="1" value="100"><label for="apkBouquetRotation">Rotacija buketa <output id="apkBouquetRotationValue">0°</output></label><input id="apkBouquetRotation" type="range" min="-180" max="180" step="1" value="0"><button type="button" id="apkBouquetReset">Vrati početni položaj</button>';
  frame.insertAdjacentElement("afterend",controlsBox);
  const sync=()=>{for(const [id,value] of [["X",bouquetOffsetX],["Y",bouquetOffsetY]]){const el=$("apkBouquet"+id),out=$("apkBouquet"+id+"Value");if(el)el.value=String(Math.round(value));if(out)out.textContent=String(Math.round(value));}const scale=$("apkBouquetScale"),scaleOut=$("apkBouquetScaleValue");if(scale)scale.value=String(Math.round(val("scale",100)));if(scaleOut)scaleOut.textContent=Math.round(val("scale",100))+"%";const rot=$("apkBouquetRotation"),rotOut=$("apkBouquetRotationValue");if(rot)rot.value=String(Math.round(bouquetRotation));if(rotOut)rotOut.textContent=Math.round(bouquetRotation)+"°";};
  window.magnoliaStudioSyncPosition=sync;
  $("apkBouquetX").addEventListener("input",e=>{bouquetOffsetX=Number(e.target.value);sync();draw();});
  $("apkBouquetY").addEventListener("input",e=>{bouquetOffsetY=Number(e.target.value);sync();draw();});
  $("apkBouquetScale").addEventListener("input",e=>{if(controls.scale)controls.scale.value=e.target.value;sync();updateControls();});
  $("apkBouquetRotation").addEventListener("input",e=>{setRotation(e.target.value);sync();});
  $("apkBouquetReset").addEventListener("click",()=>{bouquetRotation=0;bouquetOffsetX=0;bouquetOffsetY=0;for(const [key,value] of Object.entries({scale:100,x:0,y:0,cropZoom:100,cropX:0,cropY:0}))if(controls[key])controls[key].value=value;sync();updateControls();setRotation(0);say("Vraćen je početni položaj buketa.");});
 }
 $("studioRotation")?.addEventListener("input",e=>setRotation(e.target.value));
 function syncExistingBouquetPosition(){
  if(!editingProductImageMode)return;
  bouquetOffsetX=clamp(val("x",0)*7.2,-900,900);
  bouquetOffsetY=clamp(val("y",0)*7.2,-1100,1100);
  draw();
 }
 controls.x?.addEventListener("input",syncExistingBouquetPosition);
 controls.y?.addEventListener("input",syncExistingBouquetPosition);
 function paintMask(e){
  if(!subjectEditCanvas||!subjectBase||!subjectRect)return;
  const r=canvas.getBoundingClientRect(),cx=(e.clientX-r.left)/r.width*canvas.width,cy=(e.clientY-r.top)/r.height*canvas.height,q=subjectRect;
  if(cx<q.x||cx>q.x+q.w||cy<q.y||cy>q.y+q.h)return;
  const px=(cx-q.x)/q.w*subjectEditCanvas.width,py=(cy-q.y)/q.h*subjectEditCanvas.height,radius=(Number(brushSize?.value||18)/2)*subjectEditCanvas.width/q.w,c=subjectEditCanvas.getContext("2d");
  if(radius<1)return;
  const softness=.28,inner=radius*(1-softness);
  if(brushMode?.value==="restore"&&subjectSourceCanvas){
   const size=Math.max(2,Math.ceil(radius*2)),left=Math.round(px-radius),top=Math.round(py-radius),layer=document.createElement("canvas");layer.width=size;layer.height=size;
   const lc=layer.getContext("2d");lc.drawImage(subjectSourceCanvas,left,top,size,size,0,0,size,size);
   lc.globalCompositeOperation="destination-in";const gradient=lc.createRadialGradient(size/2,size/2,inner,size/2,size/2,radius);gradient.addColorStop(0,"rgba(0,0,0,1)");gradient.addColorStop(1,"rgba(0,0,0,0)");lc.fillStyle=gradient;lc.fillRect(0,0,size,size);
   c.save();c.globalCompositeOperation="source-over";c.drawImage(layer,left,top);c.restore();
  }else{
   c.save();c.globalCompositeOperation="destination-out";const gradient=c.createRadialGradient(px,py,inner,px,py,radius);gradient.addColorStop(0,"rgba(0,0,0,1)");gradient.addColorStop(1,"rgba(0,0,0,0)");c.fillStyle=gradient;c.beginPath();c.arc(px,py,radius,0,Math.PI*2);c.fill();c.restore();
  }
  draw();
 }
 brushSize?.addEventListener("input",()=>{if(brushValue)brushValue.textContent=brushSize.value+" px";});
 canvas.style.touchAction="none";
 canvas.addEventListener("pointerdown",e=>{
  if(!subject||busy)return;
  if(e.cancelable)e.preventDefault();
  if(editingProductImageMode){
   drag={x:e.clientX,y:e.clientY,startOffsetX:bouquetOffsetX,startOffsetY:bouquetOffsetY};
   try{canvas.setPointerCapture(e.pointerId);}catch(_){}
   return;
  }
  if(!apkSimpleMode&&subjectEditCanvas&&brushMode&&brushMode.value!=="move"){brushActive=true;canvas.setPointerCapture(e.pointerId);paintMask(e);return;}
  if(apkSimpleMode){activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});try{canvas.setPointerCapture(e.pointerId);}catch(_){}updateGestureBase();return;}
  drag={x:e.clientX,y:e.clientY,startX:val("x",0),startY:val("y",0),startOffsetX:bouquetOffsetX,startOffsetY:bouquetOffsetY};canvas.setPointerCapture(e.pointerId);
 });
 canvas.addEventListener("pointermove",e=>{
  if((apkSimpleMode||editingProductImageMode)&&e.cancelable)e.preventDefault();
  if(brushActive){paintMask(e);return;}
  if(apkSimpleMode&&activePointers.has(e.pointerId)){
   activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});const pts=[...activePointers.values()];
   if(pts.length===1&&gesture?.kind==="move"){const r=canvas.getBoundingClientRect();bouquetOffsetX=clamp(gesture.startX+(pts[0].x-gesture.x)/r.width*1200,-900,900);bouquetOffsetY=clamp(gesture.startY+(pts[0].y-gesture.y)/r.height*1500,-1100,1100);window.magnoliaStudioSyncPosition?.();scheduleDraw();}
   else if(pts.length>=2&&gesture?.kind==="transform"){const a=pts[0],b=pts[1],dx=b.x-a.x,dy=b.y-a.y,angle=Math.atan2(dy,dx),distance=Math.max(1,Math.hypot(dx,dy));let delta=(angle-gesture.angle)*180/Math.PI;delta=((delta+540)%360)-180;setRotation(gesture.rotation+delta);controls.scale.value=clamp(gesture.scale*distance/gesture.distance,25,180);updateControls();const rect=canvas.getBoundingClientRect();bouquetOffsetX=clamp(gesture.offsetX+(((a.x+b.x)/2)-gesture.startCenterX)/rect.width*1200,-900,900);bouquetOffsetY=clamp(gesture.offsetY+(((a.y+b.y)/2)-gesture.startCenterY)/rect.height*1500,-1100,1100);window.magnoliaStudioSyncPosition?.();scheduleDraw();}
   return;
  }
  if(!drag)return;const r=canvas.getBoundingClientRect();if(editingProductImageMode){bouquetOffsetX=clamp(drag.startOffsetX+(e.clientX-drag.x)/r.width*1200,-900,900);bouquetOffsetY=clamp(drag.startOffsetY+(e.clientY-drag.y)/r.height*1500,-1100,1100);scheduleDraw();}else{controls.x.value=clamp(drag.startX+(e.clientX-drag.x)/r.width*100,-25,25);controls.y.value=clamp(drag.startY+(e.clientY-drag.y)/r.height*100,-20,20);updateControls();}
 });
 function endPointer(e){if((apkSimpleMode||editingProductImageMode)&&activePointers.has(e.pointerId)){activePointers.delete(e.pointerId);updateGestureBase();}drag=null;brushActive=false;}
 canvas.addEventListener("pointerup",endPointer);canvas.addEventListener("pointercancel",endPointer);
 $("studioMaskReset")?.addEventListener("click",()=>{if(!subjectBase||!subjectEditCanvas)return;const c=subjectEditCanvas.getContext("2d");c.clearRect(0,0,subjectEditCanvas.width,subjectEditCanvas.height);c.drawImage(subjectBase,0,0);subject=subjectEditCanvas;draw();say("Vraćena je originalna AI maska.");});
 $("studioReset")?.addEventListener("click",()=>{for(const [key,el] of Object.entries(controls))if(el)el.value=({scale:100,x:0,y:0,shadow:55,cropZoom:100,cropX:0,cropY:0,brightness:100,contrast:100,saturation:100,warmth:0,sharpness:0})[key];bouquetOffsetX=0;bouquetOffsetY=0;setRotation(0);updateControls();say("Sve postavke su vraćene na početne vrijednosti.");});
 async function saveOriginalCopy(){
  if(!original||busy)return;busy=true;if(saveOriginalBtn)saveOriginalBtn.disabled=true;if(saveBtn)saveBtn.disabled=true;if(productBtn)productBtn.disabled=true;say("Pripremam optimiziranu kopiju originalne fotografije…");
  try{
   const max=2400,ratio=Math.min(1,max/Math.max(original.naturalWidth||original.width,original.naturalHeight||original.height));const source=document.createElement("canvas");source.width=Math.max(1,Math.round((original.naturalWidth||original.width)*ratio));source.height=Math.max(1,Math.round((original.naturalHeight||original.height)*ratio));source.getContext("2d").drawImage(original,0,0,source.width,source.height);
   let blob=null;for(const quality of [.9,.82,.74,.66,.58,.5,.42]){blob=await new Promise(resolve=>source.toBlob(resolve,"image/webp",quality));if(blob&&blob.size<=470*1024)break;}
   if(!blob||blob.size>480*1024)throw new Error("Originalna fotografija je prevelika za postojeću biblioteku čak i nakon optimizacije.");
   const base64=await new Promise((resolve,reject)=>{const fr=new FileReader();fr.onload=()=>resolve(String(fr.result).split(",")[1]);fr.onerror=()=>reject(new Error("Ne mogu pročitati originalnu fotografiju."));fr.readAsDataURL(blob);});
   const token=sessionStorage.getItem("magnolija-admin-token");if(!token)throw new Error("Administratorska sesija je istekla. Prijavi se ponovo.");
   const response=await fetch("/api/admin?resource=image",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({contentType:"image/webp",base64}),credentials:"same-origin"});
   const data=await response.json().catch(()=>({}));if(!response.ok||typeof data.url!=="string"||!data.url.startsWith("/api/media?id="))throw new Error(data.error||"Server nije potvrdio ispravno spremanje originalne fotografije.");
   say("Kopija originalne fotografije je sačuvana u biblioteci: "+data.url);return data.url;
  }catch(e){say(e.message||"Greška pri spremanju originala.",true);return null;}
  finally{busy=false;draw();}
 }
 saveOriginalBtn?.addEventListener("click",saveOriginalCopy);
 async function uploadCutoutAsset(){
  if(!subject)throw new Error("Nema izdvojenog buketa za čuvanje.");
  const source=subjectEditCanvas||subject;
  const sourceWidth=source.width||source.naturalWidth,sourceHeight=source.height||source.naturalHeight;
  const maxDimension=1400,ratio=Math.min(1,maxDimension/Math.max(sourceWidth,sourceHeight));
  let width=Math.max(1,Math.round(sourceWidth*ratio)),height=Math.max(1,Math.round(sourceHeight*ratio)),blob=null;
  for(let resize=0;resize<5;resize++){
   const exportCanvas=document.createElement("canvas");exportCanvas.width=width;exportCanvas.height=height;
   const context=exportCanvas.getContext("2d");if(!context)throw new Error("Ne mogu pripremiti prozirni sloj buketa.");
   context.drawImage(source,0,0,width,height);
   for(const quality of [.9,.82,.74,.66,.58,.5]){
    blob=await new Promise(resolve=>exportCanvas.toBlob(resolve,"image/webp",quality));
    if(blob&&blob.size<=470*1024)break;
   }
   if(blob&&blob.size<=470*1024)break;
   width=Math.max(1,Math.round(width*.82));height=Math.max(1,Math.round(height*.82));
  }
  if(!blob||blob.size>480*1024)throw new Error("Izdvojeni buket je prevelik za sigurno čuvanje. Pokušaj ponovo.");
  const base64=await new Promise((resolve,reject)=>{const fr=new FileReader();fr.onload=()=>resolve(String(fr.result).split(",")[1]);fr.onerror=()=>reject(new Error("Ne mogu pročitati prozirni sloj buketa."));fr.readAsDataURL(blob);});
  const token=sessionStorage.getItem("magnolija-admin-token");if(!token)throw new Error("Administratorska sesija je istekla. Prijavi se ponovo.");
  const response=await fetch("/api/admin?resource=image",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({contentType:"image/webp",base64}),credentials:"same-origin"});
  const data=await response.json().catch(()=>({}));if(!response.ok||typeof data.url!=="string"||!data.url.startsWith("/api/media?id="))throw new Error(data.error||"Server nije potvrdio ispravno spremanje prozirnog sloja buketa.");
  return data.url;
 }
 function getStudioTransform(){
  const offsetX=editingProductImageMode?bouquetOffsetX+val("cropX",0)*7.2:bouquetOffsetX+(val("x",0)+val("cropX",0))*7.2;
  const offsetY=editingProductImageMode?bouquetOffsetY+val("cropY",0)*7.2:bouquetOffsetY+(val("y",0)+val("cropY",0))*7.2;
  return {rotation:bouquetRotation,offsetX,offsetY,scale:val("scale",100)*val("cropZoom",100)/100,x:0,y:0,shadow:val("shadow",0),brightness:val("brightness",100),contrast:val("contrast",100),saturation:val("saturation",100),warmth:val("warmth",0)};
 }
 function renderFinalComposition(){
  if(!subject)throw new Error("Nema izdvojenog buketa za završnu kompoziciju.");
  const sourceCtx=subject.getContext?.("2d",{willReadFrequently:true});
  if(!sourceCtx)throw new Error("Prozirni sloj buketa nije dostupan za provjeru.");
  const sw=subject.width||subject.naturalWidth,sh=subject.height||subject.naturalHeight;
  const sample=sourceCtx.getImageData(0,0,sw,sh).data;let visiblePixels=0;
  for(let i=3;i<sample.length;i+=16)if(sample[i]>24)visiblePixels++;
  if(visiblePixels<20)throw new Error("Sačuvani sloj je prazan ili potpuno proziran. Fotografija proizvoda nije promijenjena.");
  const width=canvas.width||1200,height=canvas.height||1500;
  const output=document.createElement("canvas");output.width=width;output.height=height;
  const out=output.getContext("2d");if(!out)throw new Error("Ne mogu napraviti završnu kompoziciju.");
  // Build the final image on a fresh canvas. Do not rely on the interactive preview,
  // which can temporarily contain a stale frame while the batch workflow is running.
  if(!apkSimpleMode&&scenePreset!=="signature"){
   if(!generatedScene)generatedScene=buildStudioScene(scenePreset);
   out.drawImage(generatedScene,0,0,width,height);
  }else if(sceneImage&&sceneImage.complete&&sceneImage.naturalWidth){
   const sw=sceneImage.naturalWidth,sh=sceneImage.naturalHeight;
   const scale=Math.max(width/sw,height/sh),cropW=width/scale,cropH=height/scale,sx=(sw-cropW)/2,sy=(sh-cropH)/2;
   out.drawImage(sceneImage,sx,sy,cropW,cropH,0,0,width,height);
  }else{
   throw new Error("Pozadina nije spremna; završna fotografija nije sačuvana.");
  }
  const requestedW=790*(val("scale",100)/100)*(val("cropZoom",100)/100),ratio=subject.height/subject.width;
  if(!Number.isFinite(ratio)||ratio<=0)throw new Error("Izdvojeni buket nema ispravne dimenzije.");
  const fit=Math.min(1,1080/requestedW,1120/(requestedW*ratio)),w=requestedW*fit,h=w*ratio;
  const x=600-w/2+bouquetOffsetX+(editingProductImageMode?0:val("x",0)*7.2)+val("cropX",0)*7.2;
  const y=750-h/2+bouquetOffsetY+(editingProductImageMode?0:val("y",0)*7.2)+val("cropY",0)*7.2;
  const cx=x+w/2,cy=y+h/2,shadow=val("shadow",55)/100;
  if(shadow){
   const sil=shadowSilhouette||subject;
   out.save();out.translate(cx,cy);out.rotate(bouquetRotation*Math.PI/180);
   out.globalAlpha=shadow*.20;out.filter="blur("+Math.max(5,Math.min(16,w*.018))+"px)";
   out.drawImage(sil,-w/2+3,-h/2+Math.max(4,h*.012),w,h);
   out.globalAlpha=shadow*.24;out.filter="blur("+Math.max(16,Math.min(38,w*.042))+"px)";
   out.drawImage(sil,-w/2+8,-h/2+Math.max(10,h*.028),w,h);out.restore();
   out.save();out.globalAlpha=shadow*.09;out.filter="blur(18px)";out.fillStyle="#54473c";
   out.beginPath();out.ellipse(cx,Math.min(1490,cy+h*.42),Math.max(50,w*.25),Math.max(10,w*.028),0,0,Math.PI*2);out.fill();out.restore();
  }
  out.save();out.translate(cx,cy);out.rotate(bouquetRotation*Math.PI/180);
  out.filter=`brightness(${val("brightness",100)}%) contrast(${val("contrast",100)}%) saturate(${val("saturation",100)}%) sepia(${val("warmth",0)/250})`;
  out.drawImage(subject,-w/2,-h/2,w,h);out.restore();
  return output;
 }
 async function save(){
  if(editingProductImageMode&&!subject){say("Nije moguće sačuvati: AI još nije izdvojio buket. Originalni artikal nije promijenjen.",true);return null;}
  if(!original||busy)return;busy=true;saveBtn.disabled=true;if(saveOriginalBtn)saveOriginalBtn.disabled=true;if(productBtn)productBtn.disabled=true;say("Pripremam uređenu fotografiju za biblioteku…");
  try{
   if(editingProductImageMode&&!subject)throw new Error("Buket nije spreman za kompoziciju. Fotografija artikla nije promijenjena.");
   const finalCanvas=renderFinalComposition();
   let blob=null;
   for(const quality of [.88,.80,.72,.64,.56]){
    blob=await new Promise(resolve=>finalCanvas.toBlob(resolve,"image/webp",quality));
    if(blob&&blob.size<=470*1024)break;
   }
   finalCanvas.width=1;finalCanvas.height=1;
   if(!blob)throw new Error("Preglednik nije uspio izvesti fotografiju.");
   if(blob.size>480*1024)throw new Error("Fotografija je prevelika i nakon automatske kompresije. Pokušaj s jednostavnijom fotografijom.");
   const base64=await new Promise((resolve,reject)=>{const fr=new FileReader();fr.onload=()=>resolve(String(fr.result).split(",")[1]);fr.onerror=()=>reject(new Error("Ne mogu pročitati pripremljenu fotografiju."));fr.readAsDataURL(blob);});
   const token=sessionStorage.getItem("magnolija-admin-token");if(!token)throw new Error("Administratorska sesija je istekla. Prijavi se ponovo.");
   const response=await fetch("/api/admin?resource=image",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({contentType:"image/webp",base64}),credentials:"same-origin"});
   const data=await response.json().catch(()=>({}));if(!response.ok||typeof data.url!=="string"||!data.url.startsWith("/api/media?id="))throw new Error(data.error||"Server nije potvrdio ispravno spremanje završne fotografije.");
   lastSavedCutoutUrl=await uploadCutoutAsset();
   say("Fotografija i zasebni prozirni sloj buketa su sačuvani. Putanja: "+data.url);
   return data.url;
  }catch(e){lastOperationError=e.message||"Greška pri spremanju.";say(lastOperationError,true);return null;}
  finally{busy=false;draw();}
 }
 saveBtn?.addEventListener("click",save);
 updateProductBtn?.addEventListener("click",async()=>{
  if(!editingProduct||busy)return;
  const url=await save();
  if(!url)return;
  try{
   if(typeof window.MagnoliaStudioUpdateProductImage!=="function")throw new Error("Veza s katalogom nije dostupna. Osvježi administraciju i pokušaj ponovo.");
   await window.MagnoliaStudioUpdateProductImage(editingProduct.id,url,lastSavedCutoutUrl,getStudioTransform());
   editingProduct.image=url;
   say("Nova fotografija je uspješno sačuvana na artiklu „"+editingProduct.name+"”. Originalna fotografija je ostala sačuvana u biblioteci.");
  }catch(error){say("Fotografija je sačuvana u biblioteci, ali artikal nije izmijenjen: "+(error.message||error),true);}
 });

 productBtn?.addEventListener("click",async()=>{const url=await save();if(url){sessionStorage.setItem("magnolija-studio-product-image",url);if(lastSavedCutoutUrl)sessionStorage.setItem("magnolija-studio-cutout",lastSavedCutoutUrl);sessionStorage.setItem("magnolija-studio-transform",JSON.stringify(getStudioTransform()));document.querySelector('[data-tab="products"]')?.click();$("newProduct")?.click();}});
 if(apkSimpleMode){
  addApkPositionControls();
  const firstCard=document.querySelector("#panel-studio .studio-tools article");
  const picker=firstCard?.querySelector(".photo-studio-pick");
  const progressCard=document.querySelector("#panel-studio #studioModelStatus")?.closest("article");
  const modelStatus=$("studioModelStatus"),progress=$("studioProgress");
  if(firstCard&&picker){if(modelStatus)firstCard.appendChild(modelStatus);if(progress)firstCard.appendChild(progress);}
  const saveCard=document.querySelector("#panel-studio .photo-studio-save");
  if(saveCard){
   const originalSave=$("studioSaveOriginal"),createProduct=$("studioCreateProduct");
   if(originalSave)originalSave.hidden=true;if(createProduct)createProduct.hidden=true;
   const saveMedia=$("studioSaveMedia");if(saveMedia)saveMedia.textContent="Sačuvaj gotovu fotografiju";
   const update=$("studioUpdateProduct");if(update)update.textContent="Zamijeni fotografiju na ovom artiklu";
  }
  const camera=document.querySelector("#panel-studio #studioCamera")?.closest("label");if(camera)camera.hidden=true;
  const pickHint=firstCard?.querySelectorAll(".photo-studio-hint");if(pickHint)pickHint.forEach(x=>x.hidden=true);
  const hero=document.querySelector("#panel-studio .photo-studio-hero p:not(.eyebrow)");if(hero)hero.textContent="Jedna fotografija buketa. AI automatski izdvaja buket i postavlja ga na neutralnu kremasto-bijelu scenu.";
 }
  if(apkSimpleMode){
  sceneReady=new Promise(resolve=>{
   sceneImage=new Image();sceneImage.decoding="async";
   sceneImage.onload=()=>{draw();say("Pozadina je spremna.");resolve(true);};
   sceneImage.onerror=()=>{draw();say("Ne mogu učitati pozadinu. Osvježi Studio i pokušaj ponovo.",true);resolve(false);};
   sceneImage.src="/data/magnolia-studio-background-hq.jpg?v=20261206-persist-bouquet-layer-59";
  });
 }else{
  generatedScene=buildStudioScene("cream");
  sceneReady=Promise.resolve(true);
  draw();
  say("Kremasto-bijela pozadina je aktivna. Odaberi fotografiju buketa.");
 }
  draw();setModel("Spremno. Nakon odabira fotografije AI automatski izdvaja buket; prvi put je potrebno preuzeti model.");
}