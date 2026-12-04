const $ = id => document.getElementById(id);
const canvas=$("studioCanvas"),ctx=canvas?.getContext("2d");
if(canvas&&ctx){
 const fileInput=$("studioFile"),cameraInput=$("studioCamera"),removeBtn=$("studioRemoveBg"),restoreBtn=$("studioRestoreOriginal"),bgSelect=$("studioBackground"),saveBtn=$("studioSaveMedia"),productBtn=$("studioCreateProduct"),status=$("studioStatus"),modelStatus=$("studioModelStatus"),empty=$("studioEmpty");
 const controls={scale:$("studioScale"),x:$("studioX"),y:$("studioY"),shadow:$("studioShadow"),cropZoom:$("studioCropZoom"),cropX:$("studioCropX"),cropY:$("studioCropY"),brightness:$("studioBrightness"),contrast:$("studioContrast"),saturation:$("studioSaturation"),warmth:$("studioWarmth"),sharpness:$("studioSharpness")};
 const outputs={scale:$("studioScaleValue"),x:$("studioXValue"),y:$("studioYValue"),shadow:$("studioShadowValue"),cropZoom:$("studioCropZoomValue"),cropX:$("studioCropXValue"),cropY:$("studioCropYValue"),brightness:$("studioBrightnessValue"),contrast:$("studioContrastValue"),saturation:$("studioSaturationValue"),warmth:$("studioWarmthValue"),sharpness:$("studioSharpnessValue")};
 let original=null,previewImage=null,subject=null,subjectBase=null,subjectEditCanvas=null,subjectSourceCanvas=null,subjectRect=null,brushActive=false,logo=null,sceneImage=null,drag=null,modelPromise=null,busy=false,drawQueued=false;
 const say=(msg,error=false)=>{if(status){status.textContent=msg;status.classList.toggle("error",error);}};
 const setModel=msg=>{if(modelStatus)modelStatus.textContent=msg;};
 const imgFromFile=file=>new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),im=new Image();im.onload=()=>{URL.revokeObjectURL(url);resolve(im)};im.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Fotografija se ne može otvoriti."))};im.src=url;});
 const loadLogo=()=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src="/uploads/magnolija-logo.jpg";});
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const val=(key,def)=>Number(controls[key]?.value??def);
 function drawBackground(){
 if(sceneImage&&sceneImage.complete&&sceneImage.naturalWidth){
  const sw=sceneImage.naturalWidth,sh=sceneImage.naturalHeight;
  const scale=Math.max(1200/sw,1500/sh),cw=1200/scale,ch=1500/scale,sx=(sw-cw)/2,sy=(sh-ch)/2;
  ctx.drawImage(sceneImage,sx,sy,cw,ch,0,0,1200,1500);
 }else{ctx.clearRect(0,0,1200,1500);}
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
  drawBackground();
    if(subject){
   const baseW=790*(val("scale",100)/100)*(val("cropZoom",100)/100),ratio=subject.height/subject.width,baseH=baseW*ratio;
   const w=Math.min(baseW,1080),h=baseH*(w/baseW);
   const x=(600-w/2)+((val("x",0)+val("cropX",0))*7.2),y=(1190-h)+((val("y",0)+val("cropY",0))*7.2);subjectRect={x,y,w,h};
   const shadow=val("shadow",55)/100;
   if(shadow){ctx.save();ctx.globalAlpha=shadow*.25;ctx.filter="blur(30px)";ctx.fillStyle="#38291f";ctx.beginPath();ctx.ellipse(600+val("x",0)*7,1270,260,35,0,0,Math.PI*2);ctx.fill();ctx.restore();}
   ctx.save();ctx.filter=`brightness(${val("brightness",100)}%) contrast(${val("contrast",100)}%) saturate(${val("saturation",100)}%) sepia(${val("warmth",0)/250})`;ctx.drawImage(subject,x,y,w,h);ctx.restore();
  }else if(original){
   // Before background removal, preview the original image cropped into the catalogue frame.
   const src=previewImage||original;
   const zoom=val("cropZoom",100)/100,scale=Math.max(canvas.width/src.width,canvas.height/src.height)*zoom;
   const sw=canvas.width/scale,sh=canvas.height/scale;
   const sx=clamp((src.width-sw)/2+(val("cropX",0)/100)*src.width*.35,0,Math.max(0,src.width-sw));
   const sy=clamp((src.height-sh)/2+(val("cropY",0)/100)*src.height*.35,0,Math.max(0,src.height-sh));
   ctx.save();ctx.globalAlpha=.96;ctx.filter=`brightness(${val("brightness",100)}%) contrast(${val("contrast",100)}%) saturate(${val("saturation",100)}%) sepia(${val("warmth",0)/250})`;ctx.drawImage(src,sx,sy,sw,sh,110,240,980,1120);ctx.restore();
  }
  drawBrand();
  const sharp=val("sharpness",0);
  if(sharp>0){try{const w=canvas.width,h=canvas.height,im=ctx.getImageData(0,0,w,h),src=im.data,out=new Uint8ClampedArray(src),a=sharp/100*0.9,center=1+4*a;for(let y=1;y<h-1;y++){for(let x=1;x<w-1;x++){const i=(y*w+x)*4;for(let c=0;c<3;c++)out[i+c]=Math.max(0,Math.min(255,src[i+c]*center-a*(src[i-4+c]+src[i+4+c]+src[i-w*4+c]+src[i+w*4+c])));}}im.data.set(out);ctx.putImageData(im,0,0);}catch(e){console.warn("Magnolija sharpen skipped",e);}}
    if(empty)empty.hidden=!!original;
  const ready=!!original;
  if(saveBtn)saveBtn.disabled=!ready||busy;
  if(productBtn)productBtn.disabled=!ready||busy;
 }
 function updateControls(){
  for(const key of Object.keys(controls)){const el=controls[key],out=outputs[key];if(el&&out){const fallback=({scale:100,cropZoom:100,brightness:100,contrast:100,saturation:100})[key]??0;out.value=(key==="scale"||key==="cropZoom"||key==="brightness"||key==="contrast"||key==="saturation"?Math.round(val(key,fallback))+"%":Math.round(val(key,0))+"%");}}
  if(!drawQueued){drawQueued=true;requestAnimationFrame(()=>{drawQueued=false;draw();});}
 }
 Object.entries(controls).forEach(([key,el])=>el?.addEventListener("input",updateControls));
 bgSelect?.addEventListener("change",()=>{draw();say("Odabrana je pozadina: "+(bgSelect.selectedOptions[0]?.textContent||bgSelect.value)+".");});
  bgSelect?.addEventListener("input",draw);
 async function acceptFile(file){
  if(!file)return;
  if(!/^image\/(jpeg|png|webp)$/i.test(file.type)){say("Koristi JPG, PNG ili WEBP fotografiju.",true);return;}
  if(file.size>15*1024*1024){say("Fotografija je prevelika. Maksimalna ulazna veličina je 15 MB.",true);return;}
  try{
   original=await imgFromFile(file);subject=null;subjectBase=null;subjectEditCanvas=null;subjectSourceCanvas=null;subjectRect=null;
   previewImage=await new Promise(resolve=>{const max=1400,ratio=Math.min(1,max/Math.max(original.width,original.height));if(ratio===1){resolve(original);return;}const p=document.createElement("canvas");p.width=Math.max(1,Math.round(original.width*ratio));p.height=Math.max(1,Math.round(original.height*ratio));p.getContext("2d",{alpha:false}).drawImage(original,0,0,p.width,p.height);const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(p);im.src=p.toDataURL("image/jpeg",.82);});
   if(removeBtn)removeBtn.disabled=false;if(restoreBtn)restoreBtn.disabled=false;
   if(empty)empty.hidden=true;
   say("Fotografija je učitana. Možeš je kropovati ili izdvojiti buket.");
   draw();
  }catch(e){say(e.message,true);}
 }
 fileInput?.addEventListener("change",e=>acceptFile(e.target.files?.[0]));
 cameraInput?.addEventListener("change",e=>acceptFile(e.target.files?.[0]));
 restoreBtn?.addEventListener("click",()=>{subject=null;subjectBase=null;subjectEditCanvas=null;subjectRect=null;draw();say("Vraćen je original. Možeš ponovo izdvojiti buket.");});
 async function getRemovalModule(){
  if(!modelPromise)modelPromise=import("https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm");
  return modelPromise;
 }
 removeBtn?.addEventListener("click",async()=>{
  if(!original||busy)return;busy=true;removeBtn.disabled=true;if(restoreBtn)restoreBtn.disabled=true;
  const progress=$("studioProgress"),bar=$("studioProgressBar");if(progress)progress.hidden=false;if(bar)bar.style.width="12%";
  setModel("Učitavam alat za izdvajanje…");say("Pripremam automatsko izdvajanje cijelog buketa, bez prethodnog kropovanja…");
  try{
   const mod=await getRemovalModule();if(bar)bar.style.width="35%";
   setModel("Pokrećem model najveće preciznosti. Prva obrada može duže trajati…");
   // Obradi CIJELU originalnu fotografiju. Kropovanje prije AI izdvajanja je ranije odsijecalo latice i rubove buketa.
   const inputBlob=await new Promise((resolve,reject)=>{
    const full=document.createElement("canvas");full.width=original.naturalWidth||original.width;full.height=original.naturalHeight||original.height;
    const fullCtx=full.getContext("2d");if(!fullCtx){reject(new Error("Ne mogu pripremiti originalnu fotografiju."));return;}
    fullCtx.drawImage(original,0,0,full.width,full.height);full.toBlob(blob=>blob?resolve(blob):reject(new Error("Ne mogu pripremiti originalnu fotografiju.")),"image/png");
   });
   const result=await mod.removeBackground(inputBlob,{model:"large",output:{format:"image/png",quality:1}});
   const url=URL.createObjectURL(result);const cut=new Image();await new Promise((res,rej)=>{cut.onload=res;cut.onerror=rej;cut.src=url;});URL.revokeObjectURL(url);
   // Ukloni samo praznu transparentnu marginu, uz sigurnu rezervu oko cijelog buketa.
   const trimCanvas=document.createElement("canvas");trimCanvas.width=cut.naturalWidth;trimCanvas.height=cut.naturalHeight;
   const trimCtx=trimCanvas.getContext("2d",{willReadFrequently:true});trimCtx.drawImage(cut,0,0);
   const pixels=trimCtx.getImageData(0,0,trimCanvas.width,trimCanvas.height).data;let minX=trimCanvas.width,minY=trimCanvas.height,maxX=-1,maxY=-1,sourceCropX=0,sourceCropY=0;
   for(let py=0;py<trimCanvas.height;py++){for(let px=0;px<trimCanvas.width;px++){if(pixels[(py*trimCanvas.width+px)*4+3]>8){if(px<minX)minX=px;if(px>maxX)maxX=px;if(py<minY)minY=py;if(py>maxY)maxY=py;}}}
   if(maxX>=minX&&maxY>=minY){
    const pad=Math.max(12,Math.round(Math.max(maxX-minX+1,maxY-minY+1)*.025));
    minX=Math.max(0,minX-pad);minY=Math.max(0,minY-pad);maxX=Math.min(trimCanvas.width-1,maxX+pad);maxY=Math.min(trimCanvas.height-1,maxY+pad);sourceCropX=minX;sourceCropY=minY;
    const trimmed=document.createElement("canvas");trimmed.width=maxX-minX+1;trimmed.height=maxY-minY+1;
    trimmed.getContext("2d").drawImage(trimCanvas,minX,minY,trimmed.width,trimmed.height,0,0,trimmed.width,trimmed.height);
    const trimmedBlob=await new Promise(resolve=>trimmed.toBlob(resolve,"image/png"));
    if(trimmedBlob){const trimmedUrl=URL.createObjectURL(trimmedBlob);const finalCut=new Image();await new Promise((res,rej)=>{finalCut.onload=res;finalCut.onerror=rej;finalCut.src=trimmedUrl;});URL.revokeObjectURL(trimmedUrl);subject=finalCut;}else subject=cut;
   }else subject=cut;
   if(bar)bar.style.width="100%";subjectBase=subject;subjectEditCanvas=document.createElement("canvas");subjectEditCanvas.width=subjectBase.naturalWidth||subjectBase.width;subjectEditCanvas.height=subjectBase.naturalHeight||subjectBase.height;subjectEditCanvas.getContext("2d").drawImage(subjectBase,0,0);subjectSourceCanvas=document.createElement("canvas");subjectSourceCanvas.width=subjectEditCanvas.width;subjectSourceCanvas.height=subjectEditCanvas.height;subjectSourceCanvas.getContext("2d").drawImage(original,sourceCropX,sourceCropY,subjectSourceCanvas.width,subjectSourceCanvas.height,0,0,subjectSourceCanvas.width,subjectSourceCanvas.height);subject=subjectEditCanvas;setModel("Izdvajanje završeno. Ako AI ukloni dio latice ili lista, vrati ga četkicom direktno iz originala.");say("Buket je izdvojen. Četkica sada može vratiti i dijelove koje je AI pogrešno uklonio.");draw();
  }catch(e){console.error("Magnolija studio background removal:",e);setModel("Automatsko izdvajanje trenutno nije dostupno.");say("Nije uspjelo automatsko izdvajanje. Fotografija je sačuvana u editoru; možeš je kropovati i pokušati ponovo.",true);}
  finally{busy=false;removeBtn.disabled=!original;if(restoreBtn)restoreBtn.disabled=!original;if(progress)progress.hidden=true;}
 });
 function canvasToBlob(image,callback){const c=document.createElement("canvas");c.width=image.width;c.height=image.height;c.getContext("2d").drawImage(image,0,0);c.toBlob(callback,"image/png");}
 // Move the bouquet or refine the AI mask with a brush.
 const brushMode=$("studioBrushMode"),brushSize=$("studioBrushSize"),brushValue=$("studioBrushSizeValue");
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
 canvas.addEventListener("pointerdown",e=>{
  if(!subject)return;
  if(subjectEditCanvas&&brushMode&&brushMode.value!=="move"){brushActive=true;canvas.setPointerCapture(e.pointerId);paintMask(e);return;}
  drag={x:e.clientX,y:e.clientY,startX:val("x",0),startY:val("y",0)};canvas.setPointerCapture(e.pointerId);
 });
 canvas.addEventListener("pointermove",e=>{
  if(brushActive){paintMask(e);return;}
  if(!drag)return;const r=canvas.getBoundingClientRect();controls.x.value=clamp(drag.startX+(e.clientX-drag.x)/r.width*100,-25,25);controls.y.value=clamp(drag.startY+(e.clientY-drag.y)/r.height*100,-20,20);updateControls();
 });
 canvas.addEventListener("pointerup",()=>{drag=null;brushActive=false;});canvas.addEventListener("pointercancel",()=>{drag=null;brushActive=false;});
 $("studioMaskReset")?.addEventListener("click",()=>{if(!subjectBase||!subjectEditCanvas)return;const c=subjectEditCanvas.getContext("2d");c.clearRect(0,0,subjectEditCanvas.width,subjectEditCanvas.height);c.drawImage(subjectBase,0,0);subject=subjectEditCanvas;draw();say("Vraćena je originalna AI maska.");});
 $("studioReset")?.addEventListener("click",()=>{for(const [key,el] of Object.entries(controls))if(el)el.value=({scale:100,x:0,y:0,shadow:55,cropZoom:100,cropX:0,cropY:0,brightness:100,contrast:100,saturation:100,warmth:0,sharpness:0})[key];updateControls();say("Sve postavke su vraćene na početne vrijednosti.");});
 async function save(){
  if(!original||busy)return;busy=true;saveBtn.disabled=true;if(productBtn)productBtn.disabled=true;say("Pripremam fotografiju za biblioteku…");
  try{
   let blob=null;
   for(const quality of [.88,.80,.72,.64,.56]){
    blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",quality));
    if(blob&&blob.size<=470*1024)break;
   }
   if(!blob)throw new Error("Preglednik nije uspio izvesti fotografiju.");
   if(blob.size>480*1024)throw new Error("Fotografija je prevelika i nakon automatske kompresije. Pokušaj s jednostavnijom fotografijom.");
   const base64=await new Promise((resolve,reject)=>{const fr=new FileReader();fr.onload=()=>resolve(String(fr.result).split(",")[1]);fr.onerror=()=>reject(new Error("Ne mogu pročitati pripremljenu fotografiju."));fr.readAsDataURL(blob);});
   const token=sessionStorage.getItem("magnolija-admin-token");if(!token)throw new Error("Administratorska sesija je istekla. Prijavi se ponovo.");
   const response=await fetch("/api/admin?resource=image",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({contentType:"image/webp",base64}),credentials:"same-origin"});
   const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Greška pri spremanju fotografije.");
   say("Fotografija je sačuvana u biblioteci. Putanja: "+data.url);
   return data.url;
  }catch(e){say(e.message||"Greška pri spremanju.",true);return null;}
  finally{busy=false;draw();}
 }
 saveBtn?.addEventListener("click",save);
 productBtn?.addEventListener("click",async()=>{const url=await save();if(url){sessionStorage.setItem("magnolija-studio-product-image",url);document.querySelector('[data-tab="products"]')?.click();$("newProduct")?.click();}});
 loadLogo().then(im=>{logo=im;draw();});
 sceneImage=new Image();
 sceneImage.onload=()=>{draw();say("Pozadina Magnolija je učitana.");};
 sceneImage.onerror=()=>{say("Greška pri učitavanju ugrađene Magnolija pozadine.",true);};
 sceneImage.src="/data/magnolia-studio-background-hq.jpg?v=20261204-hq-1";
 draw();setModel("Spremno. Model će se preuzeti kada zatražiš izdvajanje.");
}