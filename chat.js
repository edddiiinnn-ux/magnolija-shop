(()=>{"use strict";
 const KEY="magnolija-public-chat-v1";
 let session=null,opened=false,pollTimer=null,busy=false,lastSignature="";
 const api=async(method,body=null,query="")=>{
  const response=await fetch("/api/chat"+query,{method,headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined,credentials:"same-origin",cache:"no-store"});
  const data=await response.json().catch(()=>({error:"Server nije vratio ispravan odgovor."}));
  if(!response.ok)throw new Error(data.error||"Poruka nije poslana.");
  return data;
 };
 try{session=JSON.parse(localStorage.getItem(KEY)||"null");}catch{session=null;}
 const root=document.createElement("div");root.id="magnolija-chat-root";
 root.innerHTML='<button type="button" class="mg-chat-launch" aria-label="Otvori razgovor s Cvjećarom Magnolija"><span class="mg-chat-flower" aria-hidden="true">✿</span><span class="mg-chat-launch-label">Pišite nam</span><i class="mg-chat-dot"></i></button><section class="mg-chat-window" role="dialog" aria-label="Razgovor s Cvjećarom Magnolija" aria-modal="false" hidden><header class="mg-chat-head"><span class="mg-chat-brand-mark">✿</span><div><strong>Cvjećara Magnolija</strong><small>Tu smo da pomognemo pri odabiru</small></div><button type="button" class="mg-chat-close" aria-label="Zatvori razgovor">×</button></header><div class="mg-chat-body"><div class="mg-chat-welcome"><span>Dobro došli u Magnoliju</span><p>Imate pitanje o buketu, poklonu ili dostavi? Pišite nam.</p></div><div class="mg-chat-messages" aria-live="polite"></div><form class="mg-chat-start"><label>Vaše ime <span>(opcionalno)</span><input name="name" maxlength="80" placeholder="Kako da vam se obraćamo?"></label><label>Vaša poruka<textarea name="message" rows="3" maxlength="2000" required placeholder="Napišite nam kako vam možemo pomoći…"></textarea></label><input name="website" class="mg-chat-honey" tabindex="-1" autocomplete="off" aria-hidden="true"><button type="submit">Pošalji poruku <span>→</span></button></form><form class="mg-chat-reply" hidden><textarea name="message" rows="2" maxlength="2000" required placeholder="Napišite poruku…"></textarea><button type="submit" aria-label="Pošalji poruku">➤</button></form><p class="mg-chat-status" role="status" aria-live="polite">Odgovaramo u toku radnog vremena.</p></div></section>';
 document.body.appendChild(root);
 const launch=root.querySelector(".mg-chat-launch"),panel=root.querySelector(".mg-chat-window"),close=root.querySelector(".mg-chat-close"),messages=root.querySelector(".mg-chat-messages"),startForm=root.querySelector(".mg-chat-start"),replyForm=root.querySelector(".mg-chat-reply"),status=root.querySelector(".mg-chat-status");
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(session));}catch{}};
 const addMessage=(item)=>{
  const node=document.createElement("div");node.className="mg-chat-message "+(item.sender==="admin"?"from-shop":"from-customer");
  const text=document.createElement("p");text.textContent=item.body||"";node.appendChild(text);
  const time=document.createElement("time");const date=new Date(item.createdAt||Date.now());time.textContent=date.toLocaleTimeString("bs-BA",{hour:"2-digit",minute:"2-digit"});node.appendChild(time);
  messages.appendChild(node);
 };
 const render=items=>{
  const signature=(items||[]).map(x=>(x.sender||"")+":"+(x.createdAt||"")+":"+(x.body||"")).join("|");
  if(signature===lastSignature)return;
  lastSignature=signature;messages.replaceChildren();(items||[]).forEach(addMessage);messages.scrollTop=messages.scrollHeight;
 };
 const setBusy=value=>{busy=value;const button=startForm.querySelector("button");if(button)button.disabled=value;const send=replyForm.querySelector("button");if(send)send.disabled=value;};
 const showSession=()=>{
  startForm.hidden=true;replyForm.hidden=false;root.querySelector(".mg-chat-welcome").hidden=true;
 };
 const load=async()=>{
  if(!session?.id||!session?.accessToken)return;
  const data=await api("GET",null,"?id="+encodeURIComponent(session.id)+"&token="+encodeURIComponent(session.accessToken));
  render(data.messages||[]);
  if(data.conversation?.status==="closed"){
   replyForm.hidden=true;status.textContent="Ovaj razgovor je zatvoren. Ako imate novo pitanje, pokrenite novi razgovor.";
   const restart=document.createElement("button");restart.type="button";restart.className="mg-chat-restart";restart.textContent="Započni novi razgovor";
   restart.addEventListener("click",()=>{session=null;save();lastSignature="";messages.replaceChildren();startForm.hidden=false;replyForm.hidden=true;root.querySelector(".mg-chat-welcome").hidden=false;status.textContent="Odgovaramo u toku radnog vremena.";restart.remove();});
   if(!root.querySelector(".mg-chat-restart"))status.after(restart);
  }else{showSession();status.textContent="Razgovor je aktivan. Odgovorit ćemo vam čim budemo dostupni.";}
 };
 const open=async()=>{
  opened=true;panel.hidden=false;launch.setAttribute("aria-expanded","true");launch.classList.add("is-open");
  if(session?.id&&session?.accessToken){showSession();try{await load();}catch(error){status.textContent=error.message;}}
  else startForm.hidden=false;
  if(pollTimer)clearInterval(pollTimer);
  pollTimer=setInterval(()=>{if(opened&&session?.id)load().catch(()=>{});},5000);
  setTimeout(()=>{(session?replyForm.querySelector("textarea"):startForm.querySelector("textarea"))?.focus();},100);
 };
 const shut=()=>{opened=false;panel.hidden=true;launch.setAttribute("aria-expanded","false");launch.classList.remove("is-open");if(pollTimer)clearInterval(pollTimer);pollTimer=null;};
 launch.addEventListener("click",()=>panel.hidden?open():shut());close.addEventListener("click",shut);
 startForm.addEventListener("submit",async event=>{
  event.preventDefault();if(busy)return;
  const fd=new FormData(startForm),message=String(fd.get("message")||"").trim();if(!message)return;
  setBusy(true);status.textContent="Šaljemo vašu poruku…";
  try{
   const data=await api("POST",{action:"start",name:String(fd.get("name")||"").trim(),message,website:String(fd.get("website")||"")});
   session={id:data.id,accessToken:data.accessToken};save();startForm.reset();showSession();lastSignature="";render(data.messages||[]);status.textContent="Poruka je poslana. Odgovorit ćemo vam čim budemo dostupni.";
  }catch(error){status.textContent=error.message;}
  finally{setBusy(false);}
 });
 replyForm.addEventListener("submit",async event=>{
  event.preventDefault();if(busy||!session)return;
  const field=replyForm.querySelector("textarea"),message=field.value.trim();if(!message)return;
  setBusy(true);status.textContent="Šaljemo poruku…";
  try{
   await api("POST",{action:"message",id:session.id,accessToken:session.accessToken,message});field.value="";await load();status.textContent="Poruka je poslana.";
  }catch(error){status.textContent=error.message;}
  finally{setBusy(false);}
 });
 if(session?.id){launch.classList.add("has-history");}
})();