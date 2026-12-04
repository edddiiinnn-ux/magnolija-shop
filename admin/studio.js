const $ = id => document.getElementById(id);
const canvas=$("studioCanvas"),ctx=canvas?.getContext("2d");
if(canvas&&ctx){
 const fileInput=$("studioFile"),cameraInput=$("studioCamera"),removeBtn=$("studioRemoveBg"),restoreBtn=$("studioRestoreOriginal"),bgSelect=$("studioBackground"),saveBtn=$("studioSaveMedia"),productBtn=$("studioCreateProduct"),status=$("studioStatus"),modelStatus=$("studioModelStatus"),empty=$("studioEmpty");
 const controls={scale:$("studioScale"),x:$("studioX"),y:$("studioY"),shadow:$("studioShadow"),cropZoom:$("studioCropZoom"),cropX:$("studioCropX"),cropY:$("studioCropY")};
 const outputs={scale:$("studioScaleValue"),x:$("studioXValue"),y:$("studioYValue"),shadow:$("studioShadowValue"),cropZoom:$("studioCropZoomValue"),cropX:$("studioCropXValue"),cropY:$("studioCropYValue")};
 let original=null,previewImage=null,subject=null,logo=null,sceneImage=null,drag=null,modelPromise=null,busy=false,drawQueued=false;
 const say=(msg,error=false)=>{if(status){status.textContent=msg;status.classList.toggle("error",error);}};
 const setModel=msg=>{if(modelStatus)modelStatus.textContent=msg;};
 const imgFromFile=file=>new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),im=new Image();im.onload=()=>{URL.revokeObjectURL(url);resolve(im)};im.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Fotografija se ne može otvoriti."))};im.src=url;});
 const loadLogo=()=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src="/uploads/magnolija-logo.jpg";});
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const val=(key,def)=>Number(controls[key]?.value??def);
 function drawBackground(){
 if(sceneImage&&sceneImage.complete&&sceneImage.naturalWidth){ctx.drawImage(sceneImage,0,0,1200,1500);}
 else{ctx.fillStyle="#eee0d1";ctx.fillRect(0,0,1200,1500);}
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
   const baseW=790*(val("scale",100)/100),ratio=subject.height/subject.width,baseH=baseW*ratio;
   const w=Math.min(baseW,1080),h=baseH*(w/baseW);
   const x=(600-w/2)+(val("x",0)*7.2),y=(1190-h)+(val("y",0)*7.2);
   const shadow=val("shadow",55)/100;
   if(shadow){ctx.save();ctx.globalAlpha=shadow*.25;ctx.filter="blur(30px)";ctx.fillStyle="#38291f";ctx.beginPath();ctx.ellipse(600+val("x",0)*7,1270,260,35,0,0,Math.PI*2);ctx.fill();ctx.restore();}
   ctx.drawImage(subject,x,y,w,h);
  }else if(original){
   // Before background removal, preview the original image cropped into the catalogue frame.
   const src=previewImage||original;
   const zoom=val("cropZoom",100)/100,scale=Math.max(canvas.width/src.width,canvas.height/src.height)*zoom;
   const sw=canvas.width/scale,sh=canvas.height/scale;
   const sx=clamp((src.width-sw)/2+(val("cropX",0)/100)*src.width*.35,0,Math.max(0,src.width-sw));
   const sy=clamp((src.height-sh)/2+(val("cropY",0)/100)*src.height*.35,0,Math.max(0,src.height-sh));
   ctx.save();ctx.globalAlpha=.96;ctx.drawImage(src,sx,sy,sw,sh,110,240,980,1120);ctx.restore();
  }
  drawBrand();
    if(empty)empty.hidden=!!original;
  const ready=!!original;
  if(saveBtn)saveBtn.disabled=!ready||busy;
  if(productBtn)productBtn.disabled=!ready||busy;
 }
 function updateControls(){
  for(const key of Object.keys(controls)){const el=controls[key],out=outputs[key];if(el&&out)out.value=(key==="scale"||key==="cropZoom"?Math.round(val(key,100))+"%":Math.round(val(key,0))+"%");}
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
   original=await imgFromFile(file);subject=null;
   previewImage=await new Promise(resolve=>{const max=1400,ratio=Math.min(1,max/Math.max(original.width,original.height));if(ratio===1){resolve(original);return;}const p=document.createElement("canvas");p.width=Math.max(1,Math.round(original.width*ratio));p.height=Math.max(1,Math.round(original.height*ratio));p.getContext("2d",{alpha:false}).drawImage(original,0,0,p.width,p.height);const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(p);im.src=p.toDataURL("image/jpeg",.82);});
   if(removeBtn)removeBtn.disabled=false;if(restoreBtn)restoreBtn.disabled=false;
   if(empty)empty.hidden=true;
   say("Fotografija je učitana. Možeš je kropovati ili izdvojiti buket.");
   draw();
  }catch(e){say(e.message,true);}
 }
 fileInput?.addEventListener("change",e=>acceptFile(e.target.files?.[0]));
 cameraInput?.addEventListener("change",e=>acceptFile(e.target.files?.[0]));
 restoreBtn?.addEventListener("click",()=>{subject=null;draw();say("Vraćen je original. Možeš ponovo izdvojiti buket.");});
 async function getRemovalModule(){
  if(!modelPromise)modelPromise=import("https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm");
  return modelPromise;
 }
 removeBtn?.addEventListener("click",async()=>{
  if(!original||busy)return;busy=true;removeBtn.disabled=true;if(restoreBtn)restoreBtn.disabled=true;
  const progress=$("studioProgress"),bar=$("studioProgressBar");if(progress)progress.hidden=false;if(bar)bar.style.width="12%";
  setModel("Učitavam alat za izdvajanje…");say("Pripremam automatsko izdvajanje buketa…");
  try{
   const mod=await getRemovalModule();if(bar)bar.style.width="35%";
   setModel("Model se preuzima i obrađuje fotografiju…");
   const inputBlob=await new Promise(resolve=>{
    const iw=original.naturalWidth||original.width,ih=original.naturalHeight||original.height;
    const zoom=val("cropZoom",100)/100,scale=Math.max(canvas.width/iw,canvas.height/ih)*zoom;
    const sw=canvas.width/scale,sh=canvas.height/scale;
    const sx=clamp((iw-sw)/2+(val("cropX",0)/100)*iw*.35,0,Math.max(0,iw-sw));
    const sy=clamp((ih-sh)/2+(val("cropY",0)/100)*ih*.35,0,Math.max(0,ih-sh));
    const crop=document.createElement("canvas");crop.width=1200;crop.height=1500;
    crop.getContext("2d").drawImage(original,sx,sy,sw,sh,0,0,1200,1500);crop.toBlob(resolve,"image/png");
   });
   const result=await mod.removeBackground(inputBlob,{model:"small",output:{format:"image/png",quality:0.9}});
   const url=URL.createObjectURL(result);const cut=new Image();await new Promise((res,rej)=>{cut.onload=res;cut.onerror=rej;cut.src=url;});subject=cut;URL.revokeObjectURL(url);
   if(bar)bar.style.width="100%";setModel("Buket je izdvojen. Možeš ga namjestiti na sceni.");say("Uspješno izdvojeno. Odaberi pozadinu i prilagodi položaj.");draw();
  }catch(e){console.error("Magnolija studio background removal:",e);setModel("Automatsko izdvajanje trenutno nije dostupno.");say("Nije uspjelo automatsko izdvajanje. Fotografija je sačuvana u editoru; možeš je kropovati i pokušati ponovo.",true);}
  finally{busy=false;removeBtn.disabled=!original;if(restoreBtn)restoreBtn.disabled=!original;if(progress)progress.hidden=true;}
 });
 function canvasToBlob(image,callback){const c=document.createElement("canvas");c.width=image.width;c.height=image.height;c.getContext("2d").drawImage(image,0,0);c.toBlob(callback,"image/png");}
 // Pointer drag moves the cut-out around the composition.
 canvas.addEventListener("pointerdown",e=>{if(!subject)return;drag={x:e.clientX,y:e.clientY,startX:val("x",0),startY:val("y",0)};canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener("pointermove",e=>{if(!drag)return;const r=canvas.getBoundingClientRect();controls.x.value=clamp(drag.startX+(e.clientX-drag.x)/r.width*100,-25,25);controls.y.value=clamp(drag.startY+(e.clientY-drag.y)/r.height*100,-20,20);updateControls();});
 canvas.addEventListener("pointerup",()=>drag=null);canvas.addEventListener("pointercancel",()=>drag=null);
 $("studioReset")?.addEventListener("click",()=>{for(const [key,el] of Object.entries(controls))if(el)el.value=({scale:100,x:0,y:0,shadow:55,cropZoom:100,cropX:0,cropY:0})[key];updateControls();say("Postavke su vraćene na početne vrijednosti.");});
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
 sceneImage.src="data:image/jpeg;base64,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";
 draw();setModel("Spremno. Model će se preuzeti kada zatražiš izdvajanje.");
}