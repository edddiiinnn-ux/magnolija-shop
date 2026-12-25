const $=id=>document.getElementById(id);
const token=()=>localStorage.getItem("magnolija-admin-token")||sessionStorage.getItem("magnolija-admin-token")||"";
let started=false,poll=null,conversations=[],selectedId=null,selectedStatus="open",lastUnread=null,threadPoll=null;
const esc=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const api=async(method="GET",body=null,query="")=>{
 const response=await fetch("/api/admin/chat"+query,{method,headers:{"Content-Type":"application/json",Authorization:"Bearer "+token()},body:body?JSON.stringify(body):undefined,credentials:"same-origin",cache:"no-store"});
 const data=await response.json().catch(()=>({error:"Server nije vratio ispravan odgovor."}));
 if(!response.ok)throw new Error(data.error||"Chat trenutno nije dostupan.");
 return data;
};
let chatAudioContext=null;
function unlockChatSound(){
 try{const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;if(!chatAudioContext)chatAudioContext=new Ctx();if(chatAudioContext.state==="suspended")chatAudioContext.resume();}catch{}
}
function beep(){
 try{if(!chatAudioContext||chatAudioContext.state!=="running")return;const ctx=chatAudioContext,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type="sine";osc.frequency.value=880;gain.gain.setValueAtTime(.0001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.12,ctx.currentTime+.025);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+.32);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.34);}catch{}
}
function badge(total){const node=$("chatUnreadBadge");if(!node)return;node.textContent=total>99?"99+":String(total);node.hidden=total<=0;}
function formatDate(value){const d=new Date(value||Date.now());return Number.isNaN(d.getTime())?"":d.toLocaleString("bs-BA",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"});}
function renderList(){
 const box=$("chatAdminList");if(!box)return;
 const unread=conversations.reduce((sum,c)=>sum+Number(c.unread_admin||0),0);badge(unread);
 $("chatAdminCount").textContent=conversations.length+" razgovora";
 if(!conversations.length){box.innerHTML='<div class="mg-chat-admin-empty">Još nema poruka kupaca. Novi razgovori će se pojaviti ovdje.</div>';return;}
 box.innerHTML=conversations.map(c=>'<button type="button" class="mg-admin-chat-item '+(c.id===selectedId?"is-selected":"")+'" data-chat-id="'+esc(c.id)+'"><span class="mg-admin-chat-avatar">✿</span><span class="mg-admin-chat-item-copy"><strong>'+esc(c.visitor_name||"Posjetilac web-shopa")+'</strong><small>'+esc(c.last_message||"Novi razgovor")+'</small><time>'+esc(formatDate(c.last_message_at))+'</time></span>'+(Number(c.unread_admin)>0?'<span class="mg-admin-unread">'+Number(c.unread_admin)+'</span>':"")+'<i class="mg-admin-chat-state '+(c.status==="open"?"is-open":"")+'"></i></button>').join("");
 box.querySelectorAll("[data-chat-id]").forEach(button=>button.addEventListener("click",()=>openConversation(button.dataset.chatId)));
}
function renderMessages(items){
 const box=$("chatAdminMessages");if(!box)return;
 const nearBottom=box.scrollHeight-box.scrollTop-box.clientHeight<90;
 box.replaceChildren();
 (items||[]).forEach(item=>{
  const node=document.createElement("article");node.className="mg-admin-message "+(item.sender==="admin"?"from-admin":"from-customer");
  const sender=document.createElement("span");sender.className="mg-admin-message-sender";sender.textContent=item.sender==="admin"?"Magnolija":"Kupac";
  const body=document.createElement("p");body.textContent=item.body||"";
  const time=document.createElement("time");time.textContent=formatDate(item.createdAt);
  node.append(sender,body,time);box.appendChild(node);
 });
 if(nearBottom||!box.dataset.loaded)box.scrollTop=box.scrollHeight;box.dataset.loaded="1";
}
function setThread(data){
 const c=data.conversation;selectedStatus=c.status||"open";
 $("chatAdminEmpty").hidden=true;$("chatAdminConversation").hidden=false;
 $("chatAdminCustomer").textContent=c.visitor_name||"Posjetilac web-shopa";
 $("chatAdminMeta").textContent="Razgovor započet: "+formatDate(c.created_at);
 $("chatAdminStatus").textContent=selectedStatus==="open"?"Aktivan":"Zatvoren";
 $("chatAdminStatus").classList.toggle("is-closed",selectedStatus!=="open");
 $("chatAdminToggleStatus").textContent=selectedStatus==="open"?"Zatvori razgovor":"Ponovo otvori";
 const form=$("chatAdminReplyForm");form.hidden=selectedStatus!=="open";
 renderMessages(data.messages||[]);
}
async function openConversation(id){
 selectedId=id;renderList();
 try{const data=await api("GET",null,"?id="+encodeURIComponent(id));setThread(data);await refreshList(false);}
 catch(error){$("chatAdminReplyStatus").textContent=error.message;}
}
async function refreshList(sound=true){
 try{
  conversations=await api();
  const unread=conversations.reduce((sum,c)=>sum+Number(c.unread_admin||0),0);
  if(sound&&!window.MagnoliaNative?.postMessage&&lastUnread!==null&&unread>lastUnread&&document.visibilityState==="visible")beep();
  lastUnread=unread;renderList();
  if(selectedId&&$("panel-chat")?.classList.contains("active")){
   const data=await api("GET",null,"?id="+encodeURIComponent(selectedId));setThread(data);
   conversations=conversations.map(c=>c.id===selectedId?{...c,unread_admin:0}:c);renderList();
  }
 }catch(error){const box=$("chatAdminList");if(box&&!conversations.length)box.innerHTML='<div class="mg-chat-admin-empty">'+esc(error.message)+'</div>';}
}
function start(){
 if(started)return;started=true;
 $("chatAdminRefresh")?.addEventListener("click",()=>refreshList(false));
 $("chatAdminToggleStatus")?.addEventListener("click",async()=>{
  if(!selectedId)return;
  const action=selectedStatus==="open"?"close":"reopen";
  try{await api("PATCH",{id:selectedId,action});await refreshList(false);const data=await api("GET",null,"?id="+encodeURIComponent(selectedId));setThread(data);}
  catch(error){$("chatAdminReplyStatus").textContent=error.message;}
 });
 $("chatAdminReplyForm")?.addEventListener("submit",async event=>{
  event.preventDefault();const form=event.currentTarget,field=form.elements.message,message=String(field.value||"").trim();if(!message||!selectedId)return;
  const button=form.querySelector("button");button.disabled=true;$("chatAdminReplyStatus").textContent="Šaljemo odgovor…";
  try{await api("POST",{id:selectedId,message});field.value="";const data=await api("GET",null,"?id="+encodeURIComponent(selectedId));setThread(data);await refreshList(false);$("chatAdminReplyStatus").textContent="Odgovor je poslan kupcu.";}
  catch(error){$("chatAdminReplyStatus").textContent=error.message;}
  finally{button.disabled=false;}
 });
 refreshList(false);
 poll=setInterval(()=>{if(document.visibilityState==="visible")refreshList(true);},12000);
}
document.querySelector('[data-tab="chat"]')?.addEventListener("click",()=>{unlockChatSound();start();});
document.addEventListener("visibilitychange",()=>{if(started&&!document.hidden)refreshList(false);});
if(window.MagnoliaAdminDataReady)start();
else window.addEventListener("magnolia-admin-data-ready",start,{once:true});
