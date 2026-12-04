const $ = id => document.getElementById(id);
const canvas=$("studioCanvas"),ctx=canvas?.getContext("2d");
if(canvas&&ctx){
 const fileInput=$("studioFile"),cameraInput=$("studioCamera"),removeBtn=$("studioRemoveBg"),restoreBtn=$("studioRestoreOriginal"),bgSelect=$("studioBackground"),saveBtn=$("studioSaveMedia"),productBtn=$("studioCreateProduct"),status=$("studioStatus"),modelStatus=$("studioModelStatus"),empty=$("studioEmpty");
 const controls={scale:$("studioScale"),x:$("studioX"),y:$("studioY"),shadow:$("studioShadow"),cropZoom:$("studioCropZoom"),cropX:$("studioCropX"),cropY:$("studioCropY")};
 const outputs={scale:$("studioScaleValue"),x:$("studioXValue"),y:$("studioYValue"),shadow:$("studioShadowValue"),cropZoom:$("studioCropZoomValue"),cropX:$("studioCropXValue"),cropY:$("studioCropYValue")};
 const backgrounds={
 magnolia:{colors:["#d7c2ad","#f2e7d9","#b59a80"],wood:"#d8c8b5",wall:"#efe3d6",trim:"#d7c4b1"},
 ivory:{colors:["#e5ded2","#faf6ef","#c9bdae"],wood:"#d7cabb",wall:"#f5f0e7",trim:"#e2d8ca"},
 blush:{colors:["#d9bdb9","#f4e5e0","#b58d8b"],wood:"#d5b8b0",wall:"#f0dfda",trim:"#dfc7c1"},
 sage:{colors:["#b4bdad","#e8e9df","#85917e"],wood:"#b0ad98",wall:"#e3e8df",trim:"#cbd2c5"},
 mocha:{colors:["#8e7464","#c7ae9c","#624b40"],wood:"#9a7a65",wall:"#bda796",trim:"#d3bca9"},
 noir:{colors:["#353b37","#555b54","#202824"],wood:"#5c5045",wall:"#3e4841",trim:"#858174"}
 };
let original=null,previewImage=null,subject=null,logo=null,drag=null,modelPromise=null,busy=false,drawQueued=false;
 const say=(msg,error=false)=>{if(status){status.textContent=msg;status.classList.toggle("error",error);}};
 const setModel=msg=>{if(modelStatus)modelStatus.textContent=msg;};
 const imgFromFile=file=>new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),im=new Image();im.onload=()=>{URL.revokeObjectURL(url);resolve(im)};im.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Fotografija se ne može otvoriti."))};im.src=url;});
 const loadLogo=()=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src="/uploads/magnolija-logo.jpg";});
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const val=(key,def)=>Number(controls[key]?.value??def);
 function drawBackground(){
 const scene=backgrounds[bgSelect?.value]||backgrounds.magnolia;
 const [top,mid,bottom]=scene.colors;
 const wall=ctx.createLinearGradient(0,0,0,980);
 wall.addColorStop(0,top);wall.addColorStop(.56,scene.wall);wall.addColorStop(1,mid);
 ctx.fillStyle=wall;ctx.fillRect(0,0,1200,1500);
 ctx.save();
 const glow=ctx.createRadialGradient(175,330,20,220,360,900);
 glow.addColorStop(0,"rgba(255,248,232,.72)");glow.addColorStop(.58,"rgba(255,250,242,.20)");glow.addColorStop(1,"rgba(255,255,255,0)");
 ctx.fillStyle=glow;ctx.fillRect(0,0,1200,1040);
 for(let i=0;i<19;i++){
  const x=34+(i%3)*34,y=130+i*39,r=7+(i%4)*4;
  const b=ctx.createRadialGradient(x,y,1,x,y,r*2.8);
  b.addColorStop(0,"rgba(255,255,239,.88)");b.addColorStop(1,"rgba(255,247,225,0)");
  ctx.fillStyle=b;ctx.beginPath();ctx.arc(x,y,r*2.8,0,Math.PI*2);ctx.fill();
 }
 ctx.fillStyle="rgba(255,255,255,.18)";ctx.beginPath();ctx.moveTo(600,90);ctx.bezierCurveTo(420,90,275,230,275,410);ctx.lineTo(275,940);ctx.lineTo(925,940);ctx.lineTo(925,410);ctx.bezierCurveTo(925,230,780,90,600,90);ctx.closePath();ctx.fill();
 ctx.strokeStyle="rgba(255,255,255,.48)";ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(600,90);ctx.bezierCurveTo(420,90,275,230,275,410);ctx.lineTo(275,940);ctx.lineTo(925,940);ctx.lineTo(925,410);ctx.bezierCurveTo(925,230,780,90,600,90);ctx.closePath();ctx.stroke();
 ctx.strokeStyle="rgba(117,91,69,.12)";ctx.lineWidth=3;ctx.strokeRect(92,110,1016,770);
 ctx.strokeStyle="rgba(255,255,255,.32)";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(80,870);ctx.lineTo(1120,870);ctx.stroke();
 ctx.strokeStyle="rgba(99,112,87,.12)";ctx.lineWidth=9;ctx.lineCap="round";
 ctx.beginPath();ctx.moveTo(1090,180);ctx.bezierCurveTo(1000,300,1120,430,1035,600);ctx.stroke();
 for(let i=0;i<5;i++){ctx.fillStyle="rgba(112,132,98,.10)";ctx.beginPath();ctx.ellipse(1050-(i%2)*58,250+i*88,55,17,-.55,0,Math.PI*2);ctx.fill();}
 ctx.restore();
 const table=ctx.createLinearGradient(0,900,0,1500);
 table.addColorStop(0,scene.wood);table.addColorStop(.10,mid);table.addColorStop(1,bottom);
 ctx.fillStyle=table;ctx.beginPath();ctx.moveTo(0,900);ctx.lineTo(1200,900);ctx.lineTo(1200,1500);ctx.lineTo(0,1500);ctx.closePath();ctx.fill();
 ctx.save();ctx.globalAlpha=.58;ctx.lineCap="round";
 const veins=[
  [[-30,1015],[210,970],[310,1060],[510,1035],[640,1120],[850,1080],[1230,990]],
  [[90,1190],[260,1140],[390,1195],[560,1160],[760,1230],[930,1180],[1210,1210]],
  [[420,930],[470,1010],[430,1080],[520,1150],[500,1260]],
  [[900,920],[820,1000],[900,1080],[830,1160],[870,1290]],
  [[-10,1370],[190,1310],[350,1355],[510,1300],[690,1370],[910,1325],[1210,1380]]
 ];
 for(let i=0;i<veins.length;i++){const p=veins[i];ctx.beginPath();ctx.moveTo(...p[0]);ctx.bezierCurveTo(...p[1],...p[2],...p[3]);if(p[4])ctx.bezierCurveTo(...p[4],...p[4],...p[4]);ctx.strokeStyle=i%2?"rgba(168,145,119,.35)":"rgba(255,255,255,.54)";ctx.lineWidth=i%2?3:6;ctx.stroke();}
 ctx.restore();
 ctx.fillStyle="rgba(255,255,255,.34)";ctx.fillRect(0,912,1200,5);
 const fascia=ctx.createLinearGradient(0,1365,0,1500);fascia.addColorStop(0,"rgba(70,48,34,.08)");fascia.addColorStop(1,"rgba(35,25,20,.22)");
 ctx.fillStyle=fascia;ctx.fillRect(0,1365,1200,135);ctx.fillStyle="rgba(255,255,255,.24)";ctx.fillRect(0,1365,1200,5);
}
function drawBrand(){
 ctx.save();ctx.shadowColor="rgba(50,38,29,.13)";ctx.shadowBlur=13;ctx.shadowOffsetY=5;
 ctx.fillStyle="rgba(250,247,240,.62)";ctx.beginPath();ctx.rect(902,138,190,68);ctx.fill();
 ctx.shadowColor="transparent";ctx.strokeStyle="rgba(255,255,255,.55)";ctx.lineWidth=1.5;ctx.stroke();
 if(logo){const maxW=146,maxH=48,scale=Math.min(maxW/logo.width,maxH/logo.height),w=logo.width*scale,hh=logo.height*scale;ctx.globalAlpha=.84;ctx.drawImage(logo,997-w/2,172-hh/2,w,hh);}
 else{ctx.fillStyle="#29392e";ctx.font="500 17px Georgia";ctx.textAlign="center";ctx.fillText("Cvjećara Magnolija",997,178);}
 ctx.restore();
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
 draw();setModel("Spremno. Model će se preuzeti kada zatražiš izdvajanje.");
}