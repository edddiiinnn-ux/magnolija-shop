const $=id=>document.getElementById(id);
const money=n=>Number(n||0).toLocaleString("bs-BA",{minimumFractionDigits:2,maximumFractionDigits:2})+" KM";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const auth=()=>{const token=sessionStorage.getItem("magnolija-admin-token");return token?{Authorization:"Bearer "+token}:{}};
async function api(resource){const response=await fetch("/api/admin?resource="+encodeURIComponent(resource),{headers:auth(),credentials:"include"});const data=await response.json().catch(()=>[]);if(!response.ok)throw new Error(data.error||"Greška "+response.status);return data;}
let lastRows=[];
async function load(){
 const status=$("financeStatus");if(status)status.textContent="Učitavam finansijske podatke…";
 try{
  const [orders,products]=await Promise.all([api("orders"),api("products")]);
  const days=$("financePeriod")?.value||"30",cutoff=days==="all"?0:Date.now()-Number(days)*86400000;
  const done=(Array.isArray(orders)?orders:[]).filter(o=>o.status==="Završeno"&&(!cutoff||new Date(o.createdAt).getTime()>=cutoff));
  let revenue=0,cost=0,knownOrders=0,missingOrders=0,units=0;
  const byProduct=new Map();
  for(const order of done){
   const orderItems=Array.isArray(order.items)?order.items:[];
   const grossItems=orderItems.reduce((s,i)=>s+(Number(i.unitPrice)||0)*Number(i.qty||0),0);const orderRevenue=Number(order.subtotal??grossItems)-Number(order.customer?.discount||0);const discountFactor=grossItems>0?Math.max(0,orderRevenue)/grossItems:1;
   revenue+=Math.max(0,orderRevenue);
   const hasCosts=orderItems.every(i=>i.unitPrice!==null&&i.unitPrice!==undefined&&Number.isFinite(Number(i.unitPrice))&&i.unitCost!==null&&i.unitCost!==undefined&&Number.isFinite(Number(i.unitCost)));
   if(hasCosts)knownOrders++;else missingOrders++;
   for(const item of orderItems){
    const q=Math.max(0,Number(item.qty)||0),sales=Math.max(0,Number(item.unitPrice)||0)*q*discountFactor,cogs=hasCosts?Math.max(0,Number(item.unitCost)||0)*q:null;
    units+=q;if(hasCosts)cost+=cogs;
    const key=String(item.id||item.name),row=byProduct.get(key)||{name:item.name||key,qty:0,sales:0,cost:0,known:true};
    row.qty+=q;row.sales+=sales;if(cogs===null)row.known=false;else row.cost+=cogs;byProduct.set(key,row);
   }
  }
  const profit=revenue-cost;
  const kpis=[["Promet završenih narudžbi",money(revenue),"bez dostave"],["Nabavna vrijednost prodanog",money(cost),knownOrders+" narudžbi s potpunim troškom"],["Bruto zarada",money(profit),knownOrders?((profit/Math.max(1,revenue))*100).toFixed(1)+"% marža":"Nema dovoljno podataka"],["Završene narudžbe",done.length,"u odabranom periodu"]];
  $("financeKpis").innerHTML=kpis.map(([l,v,n])=>'<article class="analytics-stat"><span>'+esc(l)+'</span><strong>'+esc(v)+'</strong><small>'+esc(n)+'</small></article>').join("");
  const tracked=(Array.isArray(products)?products:[]).filter(p=>p.stockQty!==null&&p.stockQty!==undefined&&Number.isFinite(Number(p.stockQty)));
  const stockValue=tracked.reduce((s,p)=>s+Math.max(0,Number(p.stockQty)||0)*Math.max(0,Number(p.costPrice)||0),0);
  $("financeInventory").innerHTML='<div class="finance-stock-line"><span>Artikala s praćenjem zalihe</span><b>'+tracked.length+'</b></div><div class="finance-stock-line"><span>Ukupna količina</span><b>'+tracked.reduce((s,p)=>s+Math.max(0,Number(p.stockQty)||0),0)+'</b></div><div class="finance-stock-line"><span>Procijenjena nabavna vrijednost</span><b>'+money(stockValue)+'</b></div><p class="finance-note">Vrijednost zaliha računa se samo za artikle koji imaju unesenu nabavnu cijenu.</p>';
  $("financeCoverage").innerHTML='<div class="finance-stock-line"><span>Narudžbe s evidentiranim troškom</span><b>'+knownOrders+'</b></div><div class="finance-stock-line"><span>Narudžbe bez historijskog troška</span><b>'+missingOrders+'</b></div><div class="finance-stock-line"><span>Broj prodanih komada</span><b>'+units+'</b></div><p class="finance-note">Trošak se čuva u trenutku narudžbe. Stare narudžbe ne koriste današnju nabavnu cijenu, jer to ne bi bio tačan obračun.</p>';
  lastRows=[...byProduct.values()].sort((a,b)=>b.sales-a.sales);
  $("financeProducts").innerHTML=lastRows.length?'<div class="finance-table-wrap"><table class="finance-table"><thead><tr><th>Proizvod</th><th class="num">Kom.</th><th class="num">Prodaja</th><th class="num">Trošak</th><th class="num">Bruto zarada</th></tr></thead><tbody>'+lastRows.map(r=>'<tr><td>'+esc(r.name)+'</td><td class="num">'+r.qty+'</td><td class="num">'+money(r.sales)+'</td><td class="num">'+(r.known?money(r.cost):"Nedostaje")+'</td><td class="num">'+(r.known?money(r.sales-r.cost):"—")+'</td></tr>').join("")+'</tbody></table></div>':'<div class="analytics-empty">Nema završenih narudžbi u odabranom periodu.</div>';
  if(status)status.textContent="Izvještaj ažuriran. Učitano "+(Array.isArray(orders)?orders.length:0)+" narudžbi (posljednjih najviše 500).";
 }catch(error){if(status)status.textContent=error.message;}
}
$("financeRefresh")?.addEventListener("click",load);$("financePeriod")?.addEventListener("change",load);
$("financeExport")?.addEventListener("click",()=>{const rows=[["Proizvod","Komada","Prodaja KM","Trošak KM","Bruto zarada KM"],...lastRows.map(r=>[r.name,r.qty,r.sales,r.known?r.cost:"",r.known?r.sales-r.cost:""])];const csv="\uFEFF"+rows.map(row=>row.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(";")).join("\r\n");const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="magnolija-finansijski-izvjestaj.csv";a.click();URL.revokeObjectURL(url);});
document.querySelector('[data-tab="finance"]')?.addEventListener("click",()=>load());
