const $ = id => document.getElementById(id);
const canvas=$("studioCanvas"),ctx=canvas?.getContext("2d");
if(canvas&&ctx){
 const fileInput=$("studioFile"),cameraInput=$("studioCamera"),removeBtn=$("studioRemoveBg"),restoreBtn=$("studioRestoreOriginal"),bgSelect=$("studioBackground"),saveBtn=$("studioSaveMedia"),productBtn=$("studioCreateProduct"),status=$("studioStatus"),modelStatus=$("studioModelStatus"),empty=$("studioEmpty");
 const controls={scale:$("studioScale"),x:$("studioX"),y:$("studioY"),shadow:$("studioShadow"),cropZoom:$("studioCropZoom"),cropX:$("studioCropX"),cropY:$("studioCropY")};
 const outputs={scale:$("studioScaleValue"),x:$("studioXValue"),y:$("studioYValue"),shadow:$("studioShadowValue"),cropZoom:$("studioCropZoomValue"),cropX:$("studioCropXValue"),cropY:$("studioCropYValue")};
 const backgrounds={
  sand:["#e9dfd2","#f7f1e8","#d6c5b1"],ivory:["#f4f0e9","#fffdf8","#ded6ca"],rose:["#ead8d5","#f8ece9","#d9bfc0"],sage:["#cbd2c3","#edf0e7","#aab49f"],mocha:["#9c8170","#d4c0ae","#765d50"],charcoal:["#292b2a","#55534e","#171a18"],marble:["#e6e4df","#faf9f5","#c9c5bd"],lilac:["#d9d0e2","#f4eff8","#b9abc9"],linen:["#d8cdbb","#f1e9db","#b9aa95"],champagne:["#d8c5a5","#f6edda","#b59a70"],forest:["#35483d","#718071","#202f27"],terracotta:["#b77f69","#e8c9b7","#8c5c4d"]
 };
 let original=null,previewImage=null,subject=null,logo=null,drag=null,modelPromise=null,busy=false,drawQueued=false;
 const say=(msg,error=false)=>{if(status){status.textContent=msg;status.classList.toggle("error",error);}};
 const setModel=msg=>{if(modelStatus)modelStatus.textContent=msg;};
 const imgFromFile=file=>new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),im=new Image();im.onload=()=>{URL.revokeObjectURL(url);resolve(im)};im.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Fotografija se ne može otvoriti."))};im.src=url;});
 const loadLogo=()=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src="/uploads/magnolija-logo.jpg";});
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const val=(key,def)=>Number(controls[key]?.value??def);
 function drawBackground(){
  const [top,mid,bottom]=backgrounds[bgSelect?.value]||backgrounds.sand;
  const g=ctx.createLinearGradient(0,0,0,canvas.height);g.addColorStop(0,top);g.addColorStop(.62,mid);g.addColorStop(1,bottom);ctx.fillStyle=g;ctx.fillRect(0,0,canvas.width,canvas.height);
  // Soft architectural wall and a tabletop, designed as a reusable product-photo set.
  ctx.save();ctx.globalAlpha=.16;ctx.fillStyle="#fff";ctx.beginPath();ctx.roundRect(105,95,990,930,28);ctx.fill();ctx.restore();
  const horizon=1040;const table=ctx.createLinearGradient(0,horizon,0,1500);table.addColorStop(0,"rgba(90,67,48,.04)");table.addColorStop(1,"rgba(66,48,35,.20)");ctx.fillStyle=table;ctx.fillRect(0,horizon,1200,460);
  ctx.strokeStyle="rgba(255,255,255,.38)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,horizon);ctx.lineTo(1200,horizon);ctx.stroke();
  // Soft window light.
  ctx.save();ctx.globalAlpha=.18;ctx.fillStyle="#fff";ctx.beginPath();ctx.moveTo(105,90);ctx.lineTo(480,90);ctx.lineTo(700,850);ctx.lineTo(320,850);ctx.closePath();ctx.fill();ctx.restore();
 }
 function drawBrand(){
  if(logo){
   const maxW=255,maxH=100,s=Math.min(maxW/logo.width,maxH/logo.height);
   ctx.save();ctx.globalAlpha=.92;ctx.drawImage(logo,canvas.width-285,112,logo.width*s,logo.height*s);ctx.restore();
  }else{
   ctx.save();ctx.fillStyle="#29392e";ctx.font="600 28px Georgia";ctx.textAlign="right";ctx.fillText("Cvjećara Magnolija",1080,170);ctx.restore();
  }
 }
 function draw(){
  if(!ctx)return;
  drawBackground();
  // Restrained display plinth gives the bouquet a natural grounding point.
  ctx.save();ctx.fillStyle="rgba(66,48,35,.09)";ctx.beginPath();ctx.ellipse(600,1285,350,54,0,0,Math.PI*2);ctx.fill();ctx.restore();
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
  // Editorial border and tiny corner details.
  ctx.save();ctx.strokeStyle="rgba(111,84,62,.42)";ctx.lineWidth=3;ctx.strokeRect(38,38,1124,1424);ctx.strokeStyle="rgba(255,255,255,.65)";ctx.lineWidth=2;ctx.strokeRect(51,51,1098,1398);
  ctx.fillStyle="rgba(117,86,66,.62)";for(const [x,y] of [[70,70],[1130,70],[70,1430],[1130,1430]]){ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();}
  ctx.restore();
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
 bgSelect?.addEventListener("change",draw);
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
 draw();setModel("Spremno. Model će se preuzeti kada zatražiš izdvajanje.");
}