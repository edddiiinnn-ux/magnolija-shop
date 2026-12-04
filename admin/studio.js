const $ = id => document.getElementById(id);
const canvas=$("studioCanvas"),ctx=canvas?.getContext("2d");
if(canvas&&ctx){
 const fileInput=$("studioFile"),cameraInput=$("studioCamera"),removeBtn=$("studioRemoveBg"),restoreBtn=$("studioRestoreOriginal"),bgSelect=$("studioBackground"),saveBtn=$("studioSaveMedia"),productBtn=$("studioCreateProduct"),status=$("studioStatus"),modelStatus=$("studioModelStatus"),empty=$("studioEmpty");
 const controls={scale:$("studioScale"),x:$("studioX"),y:$("studioY"),shadow:$("studioShadow"),cropZoom:$("studioCropZoom"),cropX:$("studioCropX"),cropY:$("studioCropY")};
 const outputs={scale:$("studioScaleValue"),x:$("studioXValue"),y:$("studioYValue"),shadow:$("studioShadowValue"),cropZoom:$("studioCropZoomValue"),cropX:$("studioCropXValue"),cropY:$("studioCropYValue")};
 const backgrounds={
  sand:{colors:["#d8c7b4","#f3e9dc","#bda58e"],wood:"#b99b7b",wall:"#f1e7dc",trim:"#d8c9b8",style:"classic"},
  ivory:{colors:["#e9e3d8","#fffaf2","#cfc5b7"],wood:"#d8c9b6",wall:"#f6f0e7",trim:"#ddd3c7",style:"classic"},
  rose:{colors:["#d9bfc0","#f6e7e3","#b88e91"],wood:"#c5a29a",wall:"#f3e2df",trim:"#dfc8c4",style:"classic"},
  sage:{colors:["#aeb9a8","#e7e9df","#7d8b78"],wood:"#9b9d86",wall:"#e4e8df",trim:"#c5cdbf",style:"botanical"},
  mocha:{colors:["#8e7160","#c6ad99","#624a3f"],wood:"#775746",wall:"#bca391",trim:"#d1bba7",style:"wood"},
  charcoal:{colors:["#242a27","#444944","#161c19"],wood:"#493d32",wall:"#303a34",trim:"#7c7062",style:"dark"},
  marble:{colors:["#d5d1c9","#f5f3ed","#aaa69d"],wood:"#c4bdb1",wall:"#f0eee8",trim:"#d5d0c7",style:"marble3d"},
  lilac:{colors:["#c9bed5","#eee8f2","#9685a7"],wood:"#b5a5b8",wall:"#ece5ef",trim:"#d8cddd",style:"classic"},
  linen:{colors:["#cfc1aa","#eee5d5","#a7977d"],wood:"#b9a68a",wall:"#e9dfce",trim:"#d5c6af",style:"classic"},
  champagne:{colors:["#c9b18d","#f0e5d0","#947a56"],wood:"#aa906b",wall:"#eee3d0",trim:"#d9c6a5",style:"classic"},
  forest:{colors:["#34483c","#687d6a","#1d3026"],wood:"#574a3a",wall:"#43584a",trim:"#879482",style:"botanical"},
  terracotta:{colors:["#a96e59","#e1b9a6","#784b3f"],wood:"#9a705a",wall:"#dcb8a5",trim:"#c9957f",style:"classic"},
  atelier3d:{colors:["#d8c7b5","#f4eadf","#ad9278"],wood:"#b89470",wall:"#eee3d7",trim:"#d8c8b7",style:"atelier3d"},
  travertine3d:{colors:["#d6c8b7","#f2e9dc","#a9937d"],wood:"#b9a58c",wall:"#e8ddcf",trim:"#d5c7b6",style:"travertine3d"},
  blush3d:{colors:["#d9bdbb","#f4e6e1","#a98184"],wood:"#c6a19a",wall:"#f0dfdb",trim:"#ddc4bf",style:"blush3d"},
  botanical3d:{colors:["#aebba9","#e7e9df","#73836f"],wood:"#9a987d",wall:"#e4e9df",trim:"#c8d0c2",style:"botanical3d"},
  walnut3d:{colors:["#6f5749","#b69a83","#45372f"],wood:"#6c4e3b",wall:"#b59b88",trim:"#d2bda8",style:"walnut3d"},
  marble3d:{colors:["#d2d0ca","#f7f5ef","#a5a29a"],wood:"#b8b1a5",wall:"#efeee9",trim:"#d6d3cb",style:"marble"},
  calacatta3d:{colors:["#e8e2d8","#fbf8f2","#c8bba9"],wood:"#e4ded4",wall:"#f5f0e8",trim:"#d8cbb9",style:"calacatta3d"}
 };
 let original=null,previewImage=null,subject=null,logo=null,drag=null,modelPromise=null,busy=false,drawQueued=false;
 const say=(msg,error=false)=>{if(status){status.textContent=msg;status.classList.toggle("error",error);}};
 const setModel=msg=>{if(modelStatus)modelStatus.textContent=msg;};
 const imgFromFile=file=>new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),im=new Image();im.onload=()=>{URL.revokeObjectURL(url);resolve(im)};im.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Fotografija se ne može otvoriti."))};im.src=url;});
 const loadLogo=()=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>resolve(null);im.src="/uploads/magnolija-logo.jpg";});
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const val=(key,def)=>Number(controls[key]?.value??def);
 function drawBackground(){
  const scene=backgrounds[bgSelect?.value]||backgrounds.sand;
  const [top,mid,bottom]=scene.colors;
  const wall=ctx.createLinearGradient(0,0,0,1030);
  wall.addColorStop(0,top);wall.addColorStop(.58,scene.wall);wall.addColorStop(1,mid);
  ctx.fillStyle=wall;ctx.fillRect(0,0,1200,1500);
  // Soft studio light and architectural wall panels.
  ctx.save();
  const glow=ctx.createRadialGradient(260,230,30,300,300,850);
  glow.addColorStop(0,"rgba(255,255,255,.58)");glow.addColorStop(1,"rgba(255,255,255,0)");
  ctx.fillStyle=glow;ctx.fillRect(0,0,1200,1050);
  ctx.strokeStyle="rgba(255,255,255,.28)";ctx.lineWidth=5;
  ctx.strokeRect(66,70,1068,820);ctx.strokeRect(88,92,1024,776);
  ctx.strokeStyle="rgba(80,60,45,.10)";ctx.lineWidth=2;
  ctx.strokeRect(118,120,964,720);
  // Distinct architectural features for the six premium 3D-style scenes.
  if(scene.style==="atelier3d"){
   ctx.save();ctx.fillStyle="rgba(255,255,255,.24)";ctx.beginPath();ctx.roundRect(390,155,470,690,225);ctx.fill();ctx.strokeStyle="rgba(255,255,255,.42)";ctx.lineWidth=12;ctx.stroke();ctx.fillStyle="rgba(117,91,68,.13)";ctx.fillRect(80,820,1040,18);ctx.fillRect(80,845,1040,8);ctx.restore();
  }else if(scene.style==="travertine3d"){
   ctx.save();ctx.strokeStyle="rgba(128,105,82,.18)";ctx.lineWidth=3;for(let x=145;x<1120;x+=190){ctx.beginPath();ctx.moveTo(x,95);ctx.lineTo(x,875);ctx.stroke();}ctx.strokeStyle="rgba(255,255,255,.45)";ctx.lineWidth=8;ctx.strokeRect(145,130,910,690);ctx.restore();
  }else if(scene.style==="blush3d"){
   ctx.save();ctx.fillStyle="rgba(255,255,255,.25)";ctx.beginPath();ctx.roundRect(230,190,740,650,320);ctx.fill();ctx.strokeStyle="rgba(255,255,255,.48)";ctx.lineWidth=10;ctx.stroke();ctx.fillStyle="rgba(169,112,116,.10)";ctx.beginPath();ctx.ellipse(1020,750,95,160,-.25,0,Math.PI*2);ctx.fill();ctx.restore();
  }else if(scene.style==="botanical3d"){
   ctx.save();ctx.strokeStyle="rgba(71,94,70,.28)";ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(1030,820);ctx.bezierCurveTo(960,610,1080,420,1000,180);ctx.stroke();for(let i=0;i<7;i++){const y=270+i*78;ctx.fillStyle="rgba(92,122,88,.20)";ctx.beginPath();ctx.ellipse(970+(i%2)*95,y,75,24,-.55,0,Math.PI*2);ctx.fill();}ctx.restore();
  }else if(scene.style==="walnut3d"){
   ctx.save();ctx.fillStyle="rgba(36,25,19,.18)";ctx.fillRect(90,120,1020,730);ctx.strokeStyle="rgba(225,203,178,.22)";ctx.lineWidth=7;for(let x=125;x<1100;x+=38){ctx.beginPath();ctx.moveTo(x,130);ctx.lineTo(x,845);ctx.stroke();}ctx.fillStyle="rgba(238,222,201,.18)";ctx.fillRect(145,190,910,8);ctx.restore();
  }else if(scene.style==="calacatta3d"){
   // Calacatta wall: creamy stone panels, a soft architectural arch and fine champagne-metal accents.
   ctx.save();
   ctx.fillStyle="rgba(255,255,255,.34)";ctx.beginPath();ctx.roundRect(300,135,600,730,285);ctx.fill();
   ctx.strokeStyle="rgba(255,255,255,.72)";ctx.lineWidth=12;ctx.stroke();
   ctx.strokeStyle="rgba(177,148,111,.28)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(160,165);ctx.lineTo(160,850);ctx.moveTo(1040,165);ctx.lineTo(1040,850);ctx.stroke();
   ctx.strokeStyle="rgba(143,132,116,.19)";ctx.lineWidth=5;
   for(const [x,y] of [[180,230],[930,330],[250,670],[890,760]]){ctx.beginPath();ctx.moveTo(x-70,y-65);ctx.bezierCurveTo(x+25,y-10,x-35,y+65,x+75,y+120);ctx.stroke();}
   ctx.strokeStyle="rgba(190,157,111,.30)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(210,875);ctx.lineTo(990,875);ctx.stroke();
   ctx.restore();
  }else if(scene.style==="marble3d"){
   ctx.save();ctx.strokeStyle="rgba(126,128,128,.20)";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(170,180);ctx.bezierCurveTo(380,290,260,500,480,650);ctx.moveTo(730,130);ctx.bezierCurveTo(620,330,900,430,790,830);ctx.stroke();ctx.fillStyle="rgba(255,255,255,.26)";ctx.beginPath();ctx.roundRect(165,140,870,700,24);ctx.fill();ctx.restore();
  }
  // A softly lit window and its diagonal daylight.
  ctx.fillStyle="rgba(255,255,255,.18)";ctx.fillRect(115,145,220,430);
  ctx.strokeStyle="rgba(255,255,255,.26)";ctx.lineWidth=8;
  ctx.beginPath();ctx.moveTo(225,145);ctx.lineTo(225,575);ctx.moveTo(115,360);ctx.lineTo(335,360);ctx.stroke();
  ctx.globalAlpha=.16;ctx.fillStyle="#fff";ctx.beginPath();ctx.moveTo(335,145);ctx.lineTo(520,145);ctx.lineTo(810,900);ctx.lineTo(585,900);ctx.closePath();ctx.fill();
  ctx.restore();
  // Perspective tabletop with a real front edge and subtle material grain.
  const table=ctx.createLinearGradient(0,900,0,1500);
  table.addColorStop(0,scene.wood);table.addColorStop(.16,mid);table.addColorStop(1,bottom);
  ctx.fillStyle=table;ctx.beginPath();ctx.moveTo(0,900);ctx.lineTo(1200,900);ctx.lineTo(1200,1500);ctx.lineTo(0,1500);ctx.closePath();ctx.fill();
  ctx.save();
  ctx.strokeStyle="rgba(255,255,255,.17)";ctx.lineWidth=3;
  for(let i=0;i<7;i++){const y=950+i*78;ctx.beginPath();ctx.moveTo(0,y);ctx.bezierCurveTo(320,y-12,780,y+12,1200,y-4);ctx.stroke();}
  ctx.fillStyle="rgba(50,35,25,.10)";ctx.fillRect(0,900,1200,13);
  if(scene.style==="calacatta3d"){
   // Polished ivory Calacatta marble slab with fine branching grey and champagne veins.
   ctx.save();ctx.globalAlpha=.62;ctx.lineCap="round";
   const veins=[
    [[-30,1015],[210,970],[310,1060],[510,1035],[640,1120],[850,1080],[1230,990]],
    [[90,1190],[260,1140],[390,1195],[560,1160],[760,1230],[930,1180],[1210,1210]],
    [[420,930],[470,1010],[430,1080],[520,1150],[500,1260]],
    [[900,920],[820,1000],[900,1080],[830,1160],[870,1290]],
    [[-10,1370],[190,1310],[350,1355],[510,1300],[690,1370],[910,1325],[1210,1380]]
   ];
   for(let i=0;i<veins.length;i++){const pts=veins[i];ctx.beginPath();ctx.moveTo(...pts[0]);ctx.bezierCurveTo(...pts[1],...pts[2],...pts[3]);if(pts[4])ctx.bezierCurveTo(...pts[4],...pts[4],...pts[4]);ctx.strokeStyle=i%2?"rgba(174,157,135,.42)":"rgba(117,126,128,.35)";ctx.lineWidth=i%2?3:5;ctx.stroke();}
   ctx.strokeStyle="rgba(199,169,123,.30)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,1080);ctx.bezierCurveTo(320,1040,680,1130,1200,1060);ctx.stroke();
   ctx.restore();
  }

  ctx.fillStyle="rgba(255,255,255,.22)";ctx.fillRect(0,914,1200,4);
  // Front fascia creates a visible 3D table edge.
  const fascia=ctx.createLinearGradient(0,1365,0,1500);fascia.addColorStop(0,"rgba(70,48,34,.10)");fascia.addColorStop(1,"rgba(35,25,20,.26)");
  ctx.fillStyle=fascia;ctx.fillRect(0,1365,1200,135);
  ctx.fillStyle="rgba(255,255,255,.25)";ctx.fillRect(0,1365,1200,5);
  // Small ceramic vase on the far side, kept outside the bouquet placement zone.
  if(scene.style==="botanical"||scene.style==="classic"){
   ctx.save();ctx.globalAlpha=.28;ctx.fillStyle=scene.trim;
   ctx.beginPath();ctx.ellipse(1030,875,54,13,0,0,Math.PI*2);ctx.fill();
   ctx.beginPath();ctx.moveTo(990,870);ctx.quadraticCurveTo(1000,780,1030,780);ctx.quadraticCurveTo(1060,780,1070,870);ctx.closePath();ctx.fill();
   ctx.fillStyle="#fff";ctx.fillRect(1021,765,18,25);ctx.restore();
  }
  ctx.restore();
 }
 function drawBrand(){
  // Use the exact shop header logo, presented as a small wall-mounted atelier plaque.
  ctx.save();
  ctx.shadowColor="rgba(50,38,29,.16)";ctx.shadowBlur=18;ctx.shadowOffsetY=7;
  ctx.fillStyle="rgba(250,247,240,.78)";ctx.beginPath();ctx.roundRect(842,122,250,104,12);ctx.fill();
  ctx.shadowColor="transparent";ctx.strokeStyle="rgba(255,255,255,.8)";ctx.lineWidth=2;ctx.stroke();
  if(logo){
   const maxW=184,maxH=72,scale=Math.min(maxW/logo.width,maxH/logo.height);
   const w=logo.width*scale,hh=logo.height*scale;
   ctx.globalAlpha=.94;ctx.drawImage(logo,967-w/2,174-hh/2,w,hh);
  }else{
   ctx.fillStyle="#29392e";ctx.font="600 22px Georgia";ctx.textAlign="center";ctx.fillText("Cvjećara Magnolija",967,181);
  }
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