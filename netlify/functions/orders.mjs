import { getStore } from "@netlify/blobs";
const clean=(v,n=500)=>String(v??"").trim().slice(0,n);
async function readData(store,key,origin,file){const saved=await store.get(key,{type:"json",consistency:"strong"});if(saved!==null)return saved;const r=await fetch(`${origin}/data/${file}`);if(!r.ok)throw Error("Missing "+file);return r.json();}
export default async request=>{
 if(request.method!=="POST")return Response.json({error:"Metoda nije podržana."},{status:405});
 try{
  const body=await request.json();
  if(clean(body.website,100))return Response.json({ok:true});
  const name=clean(body.name,120),phone=clean(body.phone,40),address=clean(body.address,300),dedication=clean(body.dedication,1000);
  if(!name||!phone||!address||!Array.isArray(body.items)||body.items.length<1||body.items.length>30)return Response.json({error:"Nedostaju obavezni podaci narudžbe."},{status:400});
  const store=getStore("magnolija-data"),origin=new URL(request.url).origin;
  const [products,settings]=await Promise.all([readData(store,"products",origin,"products.json"),readData(store,"settings",origin,"settings.json")]);
  const items=[];
  for(const item of body.items){const p=products.find(x=>x.id===clean(item.id,100)&&x.available!==false);const qty=Math.max(1,Math.min(20,Math.floor(Number(item.qty)||1)));if(!p)return Response.json({error:"Jedan od proizvoda više nije dostupan."},{status:400});items.push({id:p.id,name:clean(p.name,160),qty,unitPrice:Number(p.price)>0?Number(p.price):null});}
  const subtotal=items.every(x=>x.unitPrice!==null)?items.reduce((s,x)=>s+x.unitPrice*x.qty,0):null;
  const shipping=Number(settings.shipping)||10,free=Number(settings.freeShippingFrom)||0,delivery=subtotal!==null&&free>0&&subtotal>=free?0:shipping;
  const order={id:crypto.randomUUID(),createdAt:new Date().toISOString(),status:"Novo",customer:{name,phone,address},items,dedication,paymentMethod:"Pouzećem",subtotal,shipping:delivery,total:subtotal===null?null:subtotal+delivery,currency:clean(settings.currency||"KM",8)};
  await store.setJSON(`orders/${order.id}.json`,order);
  return Response.json({ok:true,id:order.id,status:order.status},{status:201,headers:{"Cache-Control":"no-store"}});
 }catch(error){console.error("orders:",error);return Response.json({error:"Narudžbu trenutno nije moguće evidentirati."},{status:500});}
};