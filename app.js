let products=[], settings={}, cart=JSON.parse(localStorage.getItem("magnolija-cart")||"[]");
const money=n=>Number(n||0).toLocaleString("bs-BA")+" KM";
async function init(){
 try{
  const [p,s]=await Promise.all([fetch("/data/products.json").then(r=>r.json()),fetch("/data/settings.json").then(r=>r.json())]);
  products=p; settings=s; renderProducts(); document.getElementById("shipping").textContent=money(settings.shipping);
  document.getElementById("phoneLink").textContent=settings.phone||"062 149 150";
  document.getElementById("phoneLink").href="tel:"+(settings.phone||"062149150").replace(/\s/g,"");
  document.getElementById("facebookLink").href=settings.facebook||"#";
  document.querySelectorAll('a[href="https://wa.me/38762149150"]').forEach(a=>a.href="https://wa.me/"+(settings.whatsapp||"38762149150"));
 }catch(e){document.getElementById("products").innerHTML="<p>Ponuda trenutno nije dostupna. Pokušajte ponovo kasnije.</p>";}
 document.getElementById("year").textContent=new Date().getFullYear(); updateCart();
}
function renderProducts(){
 const visible=products.filter(p=>p.available!==false);
 document.getElementById("products").innerHTML=visible.map(p=>`<article class="product-card"><div class="product-image"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"></div><div class="product-info"><span class="product-category">${esc(p.category||"Cvjetni aranžman")}</span><h3>${esc(p.name)}</h3><p>${esc(p.description||"Aranžman pripremljen s posebnom pažnjom.")}</p><div class="product-bottom"><span class="price">${Number(p.price)>0?money(p.price):"Cijena na upit"}</span><button class="add" onclick="addToCart('${esc(p.id)}')">Dodaj u korpu +</button></div></div></article>`).join("");
}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function addToCart(id){let item=cart.find(x=>x.id===id);if(item)item.qty++;else cart.push({id,qty:1});saveCart();openCart();}
function saveCart(){localStorage.setItem("magnolija-cart",JSON.stringify(cart));updateCart();}
function updateCart(){
 document.getElementById("cartCount").textContent=cart.reduce((n,x)=>n+x.qty,0);
 let sum=0;document.getElementById("cartItems").innerHTML=cart.length?cart.map(x=>{let p=products.find(p=>p.id===x.id);if(!p)return "";sum+=Number(p.price||0)*x.qty;return `<div class="cart-row"><span>${esc(p.name)} × ${x.qty}<br><small>${Number(p.price)>0?money(p.price):"Cijena na upit"}</small></span><button onclick="removeItem('${esc(x.id)}')">Ukloni</button></div>`}).join(""):'<p class="empty">Vaša korpa je trenutno prazna.</p>';
 document.getElementById("subtotal").textContent=money(sum);
}
function removeItem(id){cart=cart.filter(x=>x.id!==id);saveCart();}
function openCart(){document.getElementById("cartPanel").classList.add("open");document.getElementById("overlay").classList.add("show");}
function closeCart(){document.getElementById("cartPanel").classList.remove("open");document.getElementById("overlay").classList.remove("show");}
document.getElementById("openCart").onclick=openCart;document.getElementById("closeCart").onclick=closeCart;document.getElementById("overlay").onclick=closeCart;
document.getElementById("sendOrder").onclick=()=>{
 if(!cart.length){alert("Vaša korpa je prazna.");return;}
 const name=document.getElementById("customerName").value.trim(),address=document.getElementById("customerAddress").value.trim(),phone=document.getElementById("customerPhone").value.trim(),dedication=document.getElementById("dedication").value.trim();
 if(!name||!address||!phone){alert("Molimo vas da unesete ime i prezime, adresu za dostavu i broj telefona.");return;}
 let lines=cart.map(x=>{let p=products.find(p=>p.id===x.id);return `- ${p.name} x ${x.qty}: ${Number(p.price)>0?money(Number(p.price)*x.qty):"cijena na upit"}`});
 const total=cart.reduce((n,x)=>{let p=products.find(p=>p.id===x.id);return n+Number(p?.price||0)*x.qty},0);
 const msg=`NARUDŽBA – CVJEĆARA MAGNOLIJA\n\nIme: ${name}\nAdresa: ${address}\nTelefon: ${phone}\n\nProizvodi:\n${lines.join("\n")}\n\nDostava: ${money(settings.shipping||10)}\nUkupno proizvodi: ${money(total)}\n\nPosveta: ${dedication||"Nije navedena"}\n\nMolim potvrdu narudžbe i konačne cijene.`;
 window.open("https://wa.me/"+(settings.whatsapp||"38762149150")+"?text="+encodeURIComponent(msg),"_blank");
};
init();