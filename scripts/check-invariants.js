import fs from "node:fs";
import assert from "node:assert/strict";
const worker=fs.readFileSync("worker.js","utf8");
const admin=fs.readFileSync("admin/admin.js","utf8");
const commerceAdmin=fs.readFileSync("admin/commerce.js","utf8");
const analyticsAdmin=fs.readFileSync("admin/analytics.js","utf8");
const storefrontCss=fs.readFileSync("style.css","utf8");
const storefrontHtml=fs.readFileSync("index.html","utf8");
const storefrontApp=fs.readFileSync("app.js","utf8");
const orderInsert=worker.match(/orderResult=await env\.DB\.prepare\("([^"]*INSERT INTO orders[^"]*)"\)\s*\.bind\(([^;]+)\)\.run\(\);/);
assert.ok(orderInsert,"Checkout must use the guarded atomic order insert.");
const placeholders=(orderInsert[1].match(/\?/g)||[]).length;
function countTopLevelArguments(source){
 let depth=0,quote="",escaped=false,count=1;
 for(const char of source){
  if(quote){if(escaped)escaped=false;else if(char==="\\")escaped=true;else if(char===quote)quote="";continue;}
  if(char==="'"||char==='"'||char==="\x60"){quote=char;continue;}
  if(char==="("||char==="["||char==="{")depth++;
  else if(char===")"||char==="]"||char==="}")depth--;
  else if(char===","&&depth===0)count++;
 }
 return source.trim()?count:0;
}
const bindArgs=countTopLevelArguments(orderInsert[2]);
assert.equal(placeholders,bindArgs,"Checkout SQL placeholders must match bound values.");
assert.ok(worker.includes("env.DB.batch([couponUpdate,guardedOrderInsert])"),"Coupon redemption and order creation must commit in one D1 transaction.");
assert.ok(worker.includes("UPDATE content SET value=?,updated_at=? WHERE key='coupons' AND value=?"),"Coupon counter updates must compare the previously read coupon JSON.");
assert.ok(worker.includes("WHERE EXISTS(SELECT 1 FROM content WHERE key='coupons' AND value=?)"),"Coupon order insertion must require the atomic counter update to succeed.");
assert.ok(!worker.includes('writeResource(env,"coupons",next)'),"Order checkout must not overwrite coupon counters with a stale full-resource write.");
assert.match(worker,/const chosenPrice=variant&&Number\(variant\.price\)>0\?Number\(variant\.price\):Number\(p\.price\)/,"Checkout must calculate product prices from the server catalog.");
assert.match(worker,/if\(Number\(orderResult\.meta\?\.changes\|\|0\)!==1\)\{[\s\S]{0,1200}return json\(\{error:"Termin je upravo popunjen/,"Delivery capacity and idempotency must be checked when the order is inserted.");
assert.match(worker,/checkoutRequestHash=await sha256\(JSON\.stringify\(body\)\)/,"Checkout retries must be tied to an identical payload.");
assert.match(worker,/NOT EXISTS\(SELECT 1 FROM orders WHERE json_extract\(customer_json,\x27\$\.checkoutRequestId\x27\)=\?\)/,"Order inserts must prevent reusing an existing checkout request ID.");
assert.match(fs.readFileSync("app.js","utf8"),/checkoutRequestId:getCheckoutRequestId\(\)/,"The storefront must send a stable checkout request ID.");
assert.match(fs.readFileSync("app.js","utf8"),/sessionStorage\.setItem\("magnolija-pending-checkout"/,"The storefront must retain the checkout request ID across page reloads.");

assert.match(worker,/const SECURITY_HEADERS = \{/,"Responses must define shared security headers.");
assert.match(worker,/\.\.\.SECURITY_HEADERS/,"API JSON responses must include security headers.");
assert.match(worker,/for\(const \[name,value\] of Object\.entries\(SECURITY_HEADERS\)\)headers\.set\(name,value\)/,"Static storefront and admin responses must include security headers.");
assert.doesNotMatch(worker,/detail:String\(error\?\.name\|\|"Error"\)/,"Setup errors must not expose internal exception details to visitors.");
assert.match(worker,/CREATE TABLE IF NOT EXISTS admin_login_attempts/,"Admin login must persist failed-attempt counters.");
assert.match(worker,/julianday\(attempted_at\)>=julianday\(\x27now\x27,\x27-15 minutes\x27\)/,"Admin login must enforce a rolling failure window.");
assert.ok(worker.includes('Number(recentAttempts?.total||0)>=10)return json({error:"Previše neuspješnih pokušaja. Pokušajte ponovo za 15 minuta."},429)'),"Admin login must block repeated failed attempts.");
assert.match(worker,/DELETE FROM admin_login_attempts WHERE ip_hash=\?/,"Successful admin login must clear the IP failure counter.");
assert.match(worker,/UPDATE orders SET status=\?, customer_json=CASE WHEN [^\n]+ WHERE id=\? AND status=\?/,"Order status updates must compare the previously read status to prevent stale concurrent writes.");
assert.match(worker,/Narudžba je u međuvremenu promijenjena/,"Stale order status updates must return a conflict message.");
assert.match(worker,/function validRasterImage\(base64,contentType,maxBytes\)/,"Uploaded images must be checked against their actual file signatures.");
assert.match(worker,/validRasterImage\(body\.base64,body\.contentType,512000\)/,"Admin media uploads must enforce real 500 KB raster-image validation.");
assert.match(worker,/validRasterImage\(photo\.base64,photo\.contentType,480000\)/,"Customer review images must enforce real 480 KB raster-image validation.");
assert.match(worker,/new TextEncoder\(\)\.encode\(raw\)\.byteLength>1000000/,"Admin JSON updates must enforce a byte-accurate payload limit.");
assert.match(worker,/declaredLength>1100000/,"Admin JSON updates must reject oversized declared request bodies before reading them.");
assert.match(worker,/resource==="bootstrap"[\s\S]{0,700}Promise\.all\([\s\S]{0,500}readResource\(env,key,storedByKey/,"Admin bootstrap must load editable resources and their matching stored versions concurrently.");
assert.match(worker,/return json\(\{resources:data,orders\},200,\{"X-Resource-Versions"/,"Admin bootstrap must return resource data, orders and matching version tokens together.");
assert.match(worker,/resource==="recentOrders"[\s\S]{0,300}LIMIT 50/,"Background admin polling must fetch only the newest 50 orders.");
assert.match(worker,/SELECT id,created_at,status,customer_json,items_json,dedication,subtotal,shipping,total,currency,payment_method FROM orders ORDER BY created_at DESC LIMIT 500/,"Order queries must select only the columns used by the admin.");
assert.match(admin,/api\("recentOrders"\)/,"Admin polling must use the lightweight recent-orders endpoint.");
assert.match(commerceAdmin,/const bootstrap=await api\("bootstrap"\)/,"Commerce admin must load shared datasets through one bootstrap request.");
assert.doesNotMatch(commerceAdmin,/api\("products"\),api\("orders"\),api\("commerce"\)/,"Commerce admin must not issue separate requests for shared bootstrap datasets.");
assert.match(analyticsAdmin,/fetch\("\/api\/admin\/analytics\?[\s\S]{0,500}MagnoliaAdminGetSnapshot\?\.\(\)[\s\S]{0,300}snapshot\?\.resources\?\.products/,"Analytics must reuse the authenticated admin product snapshot instead of making a duplicate catalogue request.");
assert.doesNotMatch(analyticsAdmin,/fetch\("\/api\/storefront\?resource=products"/,"Analytics must not make a duplicate public catalogue request.");
assert.match(storefrontCss,/MAGNOLIJA EDITORIAL REFRESH/,"Premium visual refresh must remain present in the storefront stylesheet.");
assert.match(storefrontCss,/prefers-reduced-motion:reduce/,"Storefront motion must respect reduced-motion preferences.");
assert.match(storefrontHtml,/style\.css\?v=20261226-shop-delivery-budget-1/,"Storefront must use the current homepage delivery-banner stylesheet version.");
assert.match(storefrontHtml,/app\.js\?v=20261226-shop-delivery-budget-1/,"Storefront must use the current homepage preview script version.");
assert.match(storefrontApp,/list\.slice\(0,8\)/,"Homepage catalogue must initially render only eight products.");
assert.match(storefrontApp,/showMoreProducts/,"Homepage catalogue must provide an expandable full catalogue control.");
assert.match(storefrontApp,/const movable=el\.closest\("\.home-info-reviews"\)\|\|el/,"Homepage layout must preserve the combined information and reviews wrapper.");
assert.match(storefrontCss,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/,"Wide desktop catalogue must display four products per row.");
assert.match(storefrontCss,/MAGNOLIJA VISUAL REFINEMENT/,"Boutique visual refinement must be present in the storefront stylesheet.");
assert.match(storefrontCss,/header\.header\{[\s\S]*?position:sticky/,"Storefront header must retain refined sticky navigation.");
assert.ok(storefrontCss.includes("aspect-ratio:4/5"),"Mobile product cards must keep consistent image proportions.");
assert.match(admin,/new Map\(\(state\.orders\|\|\[\]\)\.map\(order=>\[order\.id,order\]\)\)/,"Recent polling must merge updates without discarding older orders.");
assert.match(worker,/image\/jpeg[\s\S]{0,350}0xff,0xd8,0xff/,"JPEG uploads must have a matching JPEG signature.");
assert.match(worker,/image\/png[\s\S]{0,350}0x89,0x50,0x4e,0x47/,"PNG uploads must have a matching PNG signature.");
assert.match(worker,/image\/webp[\s\S]{0,500}0x52,0x49,0x46,0x46/,"WebP uploads must have a matching RIFF signature.");

assert.doesNotMatch(fs.readFileSync("app.js","utf8"),/setupDeliveryFields\(\)\.catch/, "Synchronous delivery setup must not call .catch on undefined.");
assert.match(fs.readFileSync("app.js","utf8"),/setupDeliveryFields\(\);byId\("deliveryDate"\)\?\.addEventListener\("change",refreshDeliveryAvailability\);refreshDeliveryAvailability\(\);/, "Checkout must initialize delivery dates and refresh available slots.");

const pagesSource=fs.readFileSync("pages.js","utf8");
const deliveryPage=fs.readFileSync("delivery.html","utf8");
const termsPage=fs.readFileSync("terms.html","utf8");
const deliverySettings=JSON.parse(fs.readFileSync("data/settings.json","utf8"));
const deliveryContent=JSON.parse(fs.readFileSync("data/content.json","utf8"));
const deliveryPages=JSON.parse(fs.readFileSync("data/pages.json","utf8"));
assert.match(worker,/if\(!\["tuzla","kalesija"\]\.includes\(normalizedCity\)\)return json\(\{error:"Trenutno dostavljamo isključivo na području Tuzle i Kalesije/,"Server checkout must reject all delivery cities outside Tuzla and Kalesija.");
assert.match(worker,/const deliveryPromo=deliveryCampaign\(settings\);\s*const shipping=deliveryPromo\.price;/,"Server checkout must calculate the current local delivery campaign fee.");
assert.doesNotMatch(worker,/zoneShipping=.*deliveryPriceOther/,"Server checkout must not calculate a fee for unsupported cities.");
assert.match(worker,/shippingZone:normalizedCity==="tuzla"\?"Tuzla":"Kalesija"/,"Orders must record the selected supported delivery area.");
assert.match(storefrontHtml,/select id="customerCity"[\s\S]*?option value="Tuzla"[\s\S]*?option value="Kalesija"/,"Checkout must offer only Tuzla and Kalesija as delivery cities.");
assert.doesNotMatch(storefrontHtml,/datalist id="deliveryCityOptions"|option value="Živinice"|option value="Sarajevo"/,"Checkout must not suggest unsupported delivery locations.");
assert.match(storefrontApp,/if\(!\["tuzla","kalesija"\]\.includes\(normalizedDeliveryCity\)\)/,"Client checkout must validate the delivery city before submitting.");
assert.match(storefrontApp,/supportedDeliveryCity=\["tuzla","kalesija"\]\.includes\(normalizedCity\)/,"Cart totals must only calculate delivery for supported cities.");
assert.doesNotMatch(storefrontApp,/deliveryPriceOther|Ostali gradovi 15 KM|All other cities: 15 KM/,"Cart UI must not advertise delivery prices for unsupported cities.");
assert.doesNotMatch(pagesSource,/Delivery throughout Bosnia and Herzegovina|all other cities in Bosnia and Herzegovina|svi ostali gradovi u Bosni i Hercegovini/,"Informational pages must not promise nationwide delivery.");
assert.doesNotMatch(deliveryPage,/15 KM|ostalim gradovima BiH|drugim gradovima Bosne i Hercegovine/,"Delivery page must not advertise out-of-area delivery.");
assert.doesNotMatch(termsPage,/15 KM|ostalim gradovima BiH|drugim gradovima Bosne i Hercegovine/,"Purchase terms must not advertise out-of-area delivery.");
assert.equal(deliverySettings.deliveryPriceTuzla,7,"Local delivery price must remain 7 KM.");
assert.ok(!Object.hasOwn(deliverySettings,"deliveryPriceOther"),"Default settings must not expose an unsupported nationwide delivery fee.");
assert.match(deliverySettings.delivery,/isključivo na području Tuzle i Kalesije/,"Store settings must describe the local delivery area.");
assert.match(deliveryContent.announcement,/Dostava u Tuzli i Kalesiji/,"Homepage announcement must describe the supported delivery area.");
assert.match(deliveryContent.deliveryText,/samo na području Tuzle i Kalesije/,"Homepage delivery banner must describe the supported delivery area.");
assert.match(deliveryPages.deliveryAreaText,/isključivo na području Tuzle i Kalesije/,"Delivery page content must describe the supported delivery area.");
assert.match(deliveryPages.termsDeliveryText,/isključivo na području Tuzle i Kalesije/,"Terms content must describe the supported delivery area.");
assert.ok(admin.includes('key==="deliveryPriceOther"'),"Admin settings must hide the obsolete nationwide delivery fee.");

const storefrontAnalytics=fs.readFileSync("analytics.js","utf8");
assert.match(storefrontAnalytics,/event\.target\.closest\?\.\("#goToCheckout"\)\) send\("checkout_start"\)/, "Checkout-start analytics must fire when the customer enters checkout.");
assert.doesNotMatch(storefrontAnalytics,/event\.target\.closest\?\.\("#sendOrder"\)\) send\("checkout_start"\)/, "Submitting an order must not be mislabeled as checkout start.");


const adminHtml=fs.readFileSync("admin.html","utf8");
const adminTabs=[...adminHtml.matchAll(/data-tab="([^"]+)"/g)].map(match=>match[1]);
const adminPanels=[...adminHtml.matchAll(/id="panel-([^"]+)"/g)].map(match=>match[1]);
assert.ok(adminTabs.every(tab=>adminPanels.includes(tab)),"Every primary admin navigation tab must have a matching panel.");
assert.ok(adminPanels.every(panel=>adminTabs.includes(panel)),"Every primary admin panel must be reachable from navigation.");
const adminIds=[...adminHtml.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
assert.equal(adminIds.length,new Set(adminIds).size,"Primary admin HTML must not contain duplicate element IDs.");
assert.ok(fs.readFileSync("admin/admin.js","utf8").includes('else if(tab==="integrations"){'),"The integrations tab must lazily render its own settings form.");
assert.ok(fs.readFileSync("admin/admin.js","utf8").includes('if(tab==="integrations")loadNotificationStatus();'),"Opening integrations must refresh the live email notification readiness status.");
assert.ok(adminHtml.includes('id="emailNotificationStatus"'),"Integrations must show whether transactional email notifications are actually configured.");
assert.ok(adminHtml.includes("admin.css?v=20261217-remember-login-140")&&adminHtml.includes("admin.js?v=20261226-video-studio-pro-2"),"Admin assets must use the current administration and BiRefNet Photo Studio versions.");
assert.match(worker,/assetVersion=isCodeAsset\?"20261221-magnolija360-1"/,"Worker must fetch the current storefront and admin scripts after the current asset rollout.");
assert.match(worker,/api\/admin\/notification-status[\s\S]{0,500}providerConfigured[\s\S]{0,300}senderConfigured/,"The authenticated status endpoint must report only email readiness booleans.");
assert.match(worker,/async function readJsonObject\(request,maxBytes=16384\)/,"Public JSON endpoints must use a bounded JSON parser.");
assert.match(worker,/readJsonObject\(request,32768\)/,"Order submissions must have a bounded request body.");
assert.match(worker,/readJsonObject\(request,700000\)/,"Review uploads must have a bounded request body that still supports approved image sizes.");
assert.match(worker,/readJsonObject\(request,16384\)/,"Marketing lead submissions must have a bounded request body.");
assert.match(worker,/new TextEncoder\(\)\.encode\(raw\)\.byteLength>maxBytes/,"Request limits must measure actual body bytes, not trust Content-Length alone.");
const studioSourceLoadingChecks=fs.readFileSync("admin/studio.js","utf8");
assert.match(studioSourceLoadingChecks,/busy=false,loadingSource=false/,"Photo Studio must track source loading separately from AI processing.");
assert.match(studioSourceLoadingChecks,/if\(busy\|\|loadingSource\).*trenutna obrada fotografije/s,"Photo Studio must reject overlapping source loads while another operation is active.");
assert.match(studioSourceLoadingChecks,/const ready=!!original&&!loadingSource/,"Photo Studio save actions must remain disabled while a new source is loading.");


assert.ok(!fs.readFileSync("admin/admin.js","utf8").includes("RESEND_API_KEY"),"The admin browser must never receive provider secret names or values.");
assert.ok(adminHtml.includes('id="panel-backups"'),"The canonical admin page must expose the backup panel.");
assert.ok(adminHtml.includes('id="exportOrdersCsv"'),"The canonical admin page must expose filtered order CSV export.");
assert.ok(!adminHtml.includes("/admin/studio.js?"),"Photo Studio must be loaded only once through the lazy module import.");
assert.ok(admin.includes('else if(tab==="analytics"&&$("analyticsKpis"))'),"Legacy analytics module must not duplicate the new admin analytics request.");
assert.ok(admin.includes('else if(tab==="finance"&&$("financeMonth"))'),"Legacy finance module must not duplicate the new admin finance renderer.");
for(const file of ["management.js","finance.js","analytics.js","marketing-center.js","storefront.js"]){
 const source=fs.readFileSync("admin/"+file,"utf8");
 assert.ok(source.includes('(window.MagnoliaNative?localStorage:sessionStorage).getItem("magnolija-admin-token")'),file+" must read the persistent Android admin token.");
}
assert.ok(worker.includes("const references=await Promise.all([...EDITABLE].map(key=>readResource(env,key)));"),"Media deletion must check all editable resources before removing a stored image.");
assert.ok(worker.includes('if(url.pathname==="/admin/index.html")return Response.redirect(new URL("/admin",url),301);'),"The duplicate admin entry must redirect to the canonical admin page.");
const managementAdmin=fs.readFileSync("admin/management.js","utf8");
assert.ok(managementAdmin.includes('if (!orders || $("orderFilters") || ($("orderSearch") && $("orderStatusFilter"))) return;'),"Legacy management must not insert duplicate order search controls.");
assert.ok(managementAdmin.includes("if (tabsAttached) return;"),"Legacy management tab handlers must only be attached once across logins.");
assert.ok(managementAdmin.includes("const references = snapshot?.resources"),"Media library must check the complete admin snapshot before offering image deletion.");
const studioSource=fs.readFileSync("admin/studio.js","utf8");
assert.ok(studioSource.includes('typeof data.url!=="string"||!data.url.startsWith("/api/media?id=")'),"Photo Studio uploads must validate the returned media URL before treating an asset as saved.");
assert.ok(studioSource.includes("finalCanvas.width=1;finalCanvas.height=1;"),"Photo Studio must release the final composition canvas after encoding the saved image.");
const mobileAdminCss=fs.readFileSync("android/app/src/main/assets/admin-mobile.css","utf8");
assert.ok(studioSource.includes('buildStudioScene("cream")'),"Photo Studio must build the same clean cream background used by the active catalog photos.");
assert.ok(studioSource.includes('scenePreset="cream"')&&studioSource.includes('generatedScene=buildStudioScene("cream")'),"Web and Android Photo Studio must use the same clean cream catalog background by default.");
assert.ok(studioSource.includes('if(!ready||!generatedScene)')&&studioSource.includes('if(!generatedScene)throw new Error("Kremasta pozadina nije učitana.")'),"Photo Studio uploads and batch processing must wait for the cream catalog background.");
assert.ok(worker.includes('"/data/"'),"Worker must serve the data directory used by the photo background.");
assert.ok(studioSource.includes("applyBiRefNetCutout();"),"Uploading a photo must trigger automatic BiRefNet bouquet cutout.");
assert.ok(studioSource.includes("apkBouquetX")&&studioSource.includes("apkBouquetY")&&studioSource.includes("apkBouquetScale")&&studioSource.includes("apkBouquetRotation"),"APK photo studio must expose precise bouquet position, scale and rotation controls.");
assert.ok(studioSource.includes("window.magnoliaStudioSyncPosition?.()"),"Direct bouquet gestures must keep the position controls synchronized.");
const adminModuleSource=fs.readFileSync("admin/admin.js","utf8");
assert.ok(adminModuleSource.includes('import("./studio.js?v=20261217-restore-brush-139")'),"Photo Studio dynamic import must use the current Studio module version.");
assert.ok(studioSource.includes('fetch("/api/admin/studio/remove-background"')&&studioSource.includes("Cloudflare AI je uspješno izdvojio buket"),"Photo Studio must use the authenticated server-side Cloudflare AI background-removal flow.");
assert.ok(worker.includes('env.IMAGES.input(imageStream).transform({segment:"foreground"})'),"Worker must use Cloudflare Images foreground segmentation without requiring browser GPU support.");
assert.ok(mobileAdminCss.includes(".magnolia-apk-photo-only #panel-studio"),"Admin APK must have the simplified photo editor styles.");


assert.ok(fs.readFileSync("wrangler.toml","utf8").includes('crons = ["0 8 * * *", "15 * * * *"]'),"Wrangler configuration must preserve the existing daily reminder schedule.");
const androidGradle=fs.readFileSync("android/app/build.gradle","utf8");
assert.ok(androidGradle.includes('"https://cvjecaramagnolija.com/admin?app=51"'),"Admin APK must open the simplified automatic bouquet editor mode.");
assert.ok(admin.includes('const photoApk=!!window.MagnoliaNative&&Number(new URLSearchParams(location.search).get("app")||0)>=51;'),"Android admin login must open the photo studio directly in the simplified editor mode.");

console.log("Magnolija checkout, admin integration and security invariants passed.");

assert.match(worker,/function appendResourceStatement\(env,resource,item,limit/,"Public submissions must use atomic JSON-array append statements.");
assert.match(worker,/appendResourceStatement\(env,"reviews",review,1000/,"Review submissions must append atomically without stale full-list writes.");
assert.match(worker,/appendResourceStatement\(env,"marketingLeads",lead,3000/,"Marketing leads must append atomically without stale full-list writes.");
assert.match(worker,/await env\.DB\.batch\(reviewStatements\)/,"A review and its optional photo must be committed together.");
assert.match(worker,/request\.method==="PATCH"&&\["reviews","marketingLeads"\]\.includes\(resource\)/,"Admin moderation must use guarded item-level updates.");
assert.match(worker,/CREATE TABLE IF NOT EXISTS admin_restore_guard/,"Backup restore must create a concurrency guard.");
assert.match(worker,/Capture a coherent snapshot: reject the backup if any editable resource changes while it is read/,"Backup creation must verify a consistent resource snapshot.");
assert.match(worker,/Podaci su se promijenili tokom pripreme sigurnosne kopije/,"Backup creation must reject snapshots changed during capture.");
assert.match(worker,/INSERT INTO admin_backup_items\(backup_id,resource,value\) SELECT \?,\?,\? WHERE /,"Backup items must be persisted only when the version guard succeeds.");
assert.equal((worker.match(/batchResults\[batchResults\.length-2\]\?\.results\?\.\[0\]/g)||[]).length,2,"Backup and restore must read the guard result and delete its row inside the same D1 transaction.");
assert.match(worker,/SELECT key,value FROM content WHERE key IN /,"Backup restore must capture raw database resource versions.");
assert.match(worker,/const guardExists="EXISTS\(SELECT 1 FROM admin_restore_guard WHERE id=\? AND ok=1\)"/,"Backup restore writes must require an unchanged pre-restore snapshot.");
assert.match(worker,/Podaci su u međuvremenu promijenjeni\. Vraćanje je zaustavljeno/,"Backup restore must reject concurrent edits.");
assert.match(worker,/const json = \(data,status=200,extraHeaders=\{\}\)/,"API responses must support resource version headers.");
assert.match(worker,/X-Resource-Versions/,"Admin bootstrap must return version tokens for editable resources.");
assert.match(worker,/if\(!expected\)return json\(\{error:"Verzija podataka nije učitana/, "Editable resource writes must require an If-Match token.");
assert.match(worker,/const currentEtag=current\?\.value!==undefined\?'"/,"Editable resource writes must compare the stored resource version.");
assert.match(worker,/UPDATE content SET value=\?,updated_at=\? WHERE key=\? AND value=\?/,"Existing resource writes must use an atomic compare-and-swap update.");
assert.match(worker,/INSERT INTO content\(key,value,updated_at\) SELECT \?,\?,\? WHERE NOT EXISTS/,"First-time resource writes must atomically require the resource to remain absent.");
assert.match(worker,/return json\(\{ok:true\},200,\{ETag:/,"Successful resource writes must return the next resource version.");
assert.doesNotMatch(worker,/await writeResource\(env,resource,data\)/,"Generic editable resource writes must not bypass concurrency checks.");
assert.match(worker,/function markMarketingReminderStatement\(env,id,year,sentAt\)/,"Scheduled reminders must update one lead atomically instead of rewriting the full lead list.");
assert.match(worker,/reminderUpdates\.slice\(offset,offset\+100\)\.map\(item=>markMarketingReminderStatement/,"Scheduled reminder updates must be batched in bounded chunks.");
assert.doesNotMatch(worker,/if\(changed\)await writeResource\(env,"marketingLeads",items\)/,"Scheduled reminders must not overwrite concurrently submitted marketing leads.");
for(const [file,scope] of [["admin.js","admin"],["commerce.js","commerce"],["management.js","management"],["finance.js","finance"],["marketing-center.js","marketing"],["storefront.js","storefront"]]){
 const source=fs.readFileSync("admin/"+file,"utf8");
 assert.ok(source.includes("resourceVersionHeaders(resource,method,\""+scope+"\")"),file+" must send its own resource version.");
 assert.ok(source.includes("captureResourceVersions(resource,"),file+" must capture resource versions from server responses.");
}
const resourceVersionModule=fs.readFileSync("admin/resource-versions.js","utf8");
assert.match(resourceVersionModule,/versionKey = \(scope, resource\)/,"Admin resource versions must be isolated by editor module.");
assert.ok(fs.readFileSync("admin/admin.js","utf8").includes('"financeExpenses"'),"Admin bootstrap must include the finance resource version.");
assert.ok(fs.readFileSync("admin/storefront.js","utf8").includes("storefrontSnapshot"),"Storefront edits must retain the version captured when the form was loaded.");
assert.ok(!fs.readFileSync("admin/storefront.js","utf8").includes('const [content,settings]=await Promise.all([storeApi("content"),storeApi("settings")]);document.querySelectorAll'),"Storefront save must not silently fetch a fresh version over stale form data.");
assert.ok(adminHtml.includes("20261217-remember-login-140")&&adminModuleSource.includes("20261217-restore-brush-139"),"Admin modules must use the current admin and Photo Studio cache versions.");


assert.match(worker,/WHERE key=\? AND value=\?/,"Admin moderation must compare the stored list version before writing.");
assert.match(commerceAdmin,/api\("reviews","PATCH",\{action:"approve",id\}\)/,"Review moderation must not overwrite the full review list.");
assert.match(commerceAdmin,/api\("marketingLeads","PATCH",\{action:"toggleStatus",id\}\)/,"Lead status changes must not overwrite the full lead list.");
assert.doesNotMatch(commerceAdmin,/api\("(?:reviews|marketingLeads)","PUT"/,"Review and lead actions must not use stale full-list PUT updates.");



assert.match(worker,/resource==="bootstrap"[\s\S]{0,650}SELECT key,value FROM content WHERE key IN /,"Public storefront bootstrap must read its public resources in one database query.");
assert.match(worker,/function publicStorefrontValue\(resource,value\)/,"Public bootstrap must use a shared field-filtering function.");
assert.match(worker,/studioCutout,studioSource,studioTransform/,"Public product responses must never expose private Photo Studio cutout metadata.");
assert.match(storefrontApp,/loadStorefrontJSON\("\/api\/storefront\?resource=bootstrap"/,"The homepage must load public storefront data with one bootstrap request.");
assert.match(storefrontApp,/AbortController\(\)/,"Storefront data requests must have a timeout so the homepage cannot remain stuck loading forever.");
assert.match(storefrontApp,/resource=products/,"A partial bootstrap response must fall back to the direct product catalogue endpoint.");
assert.match(storefrontApp,/rezervno pojedinačno učitavanje/,"The storefront must retain its resilient per-resource fallback.");
assert.match(storefrontCss,/MOBILE CATALOG REFINEMENT/,"Mobile product cards must use the refined compact layout.");
assert.ok(storefrontHtml.includes('id="productSearch"'),"The storefront must expose a searchable product catalogue.");
assert.ok(storefrontHtml.includes('id="productSearchStatus"')&&storefrontApp.includes('const searchStatus=document.getElementById("productSearchStatus")'),"Product rendering must bind its search status to the existing status element.");
assert.match(fs.readFileSync("sw.js","utf8"),/STATIC_FILES\.map\(path => cache\.add\(path\)\.catch\(\(\) => undefined\)\)/,"A missing optional PWA asset must not prevent service-worker installation.");
assert.match(storefrontApp,/normalizeProductSearch\(productSearchQuery\)/,"Product search must filter the live catalogue without changing product data.");
assert.ok(storefrontHtml.includes("search.google.com/local/writereview?placeid="),"The homepage must provide a verified Google review link for genuine customers.");
const sitemapSource=fs.readFileSync("sitemap.xml","utf8");
const sitemapUrls=[...sitemapSource.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>match[1]);
assert.equal(sitemapUrls.length,new Set(sitemapUrls).size,"The static sitemap must not contain duplicate URLs.");
for(const file of ["index.html","gallery.html","cvjecara-tuzla.html","buketi-tuzla.html","ruze-tuzla.html","cvijece-za-rodjendan-tuzla.html","cvijece-za-dan-zaljubljenih-tuzla.html"]){
 const source=fs.readFileSync(file,"utf8");
 assert.doesNotMatch(source,/Dostavu organizujemo i u Kalesiji i drugim gradovima|organizuje dostavu u Tuzli, Kalesiji i drugim gradovima|narudžbe primamo i za Kalesiju i druge gradove|Za druge gradove Bosne i Hercegovine dostupnost|ostale gradove Bosne i Hercegovine uslove/i,file+" must not advertise delivery outside Tuzla and Kalesija.");
}

assert.match(admin,/!\/\^\[0-9\]\{4\}-\[0-9\]\{2\}-\[0-9\]\{2\}\$\/\.test\(date\)/,"Finance expenses must accept valid YYYY-MM-DD dates.");
assert.match(admin,/renderedAdminSections=new Set\(\)/,"Admin startup must defer rendering the full product list.");
assert.match(admin,/if\(tab==="products"\)\{\s*renderProducts\(\);\s*renderCatalogFeaturedManager\(\);/,"The product list must render when its tab is opened.");


assert.match(storefrontApp,/const phone=document.getElementById\("phoneLink"\);if\(phone\)/,"Storefront must tolerate the optional phone link being absent.");

assert.match(storefrontHtml,/<h1><span id="heroTitleFirst">Cvjećara<\/span><br><em id="heroTitleSecond">Magnolija Tuzla\.<\/em><\/h1>/,"The homepage must expose its local main heading without JavaScript.");
assert.equal(deliveryContent.heroTitleFirst,"Cvjećara","Fallback homepage content must preserve the local H1.");
assert.equal(deliveryContent.heroTitleSecond,"Magnolija Tuzla.","Fallback homepage content must preserve the city and brand.");

// Local SEO: canonical Google profile identity survives the runtime storefront update.
const profileMapUrl="https://maps.google.com/maps?cid=2512492122287260145";
const localSchema=JSON.parse(storefrontHtml.match(/<script type="application\/ld\+json" id="magnolijaStructuredData">([\s\S]*?)<\/script>/)[1]);
assert.equal(localSchema.hasMap,profileMapUrl);
assert.ok(localSchema.sameAs.includes(profileMapUrl));
assert.match(storefrontHtml,/<img id="heroImage" src="\/uploads\/magnolija-white-transparent-v3\.webp"/,"The homepage must preload and display the approved transparent white magnolia hero asset.");
assert.ok(fs.existsSync("uploads/magnolija-white-transparent-v3.webp"),"The transparent magnolia hero asset must exist.");
assert.ok(storefrontHtml.includes('href="/uploads/magnolija-white-transparent-v3.webp"'),"The transparent hero must be preloaded.");
assert.ok(fs.readFileSync("app.js","utf8").includes("data.hasMap=mapsUrl;data.sameAs="),"Runtime must retain the exact Maps profile in structured data.");
assert.ok(fs.readFileSync("cvjecara-tuzla.html","utf8").includes(profileMapUrl),"Local landing page must use the verified business profile.");
assert.ok(fs.readFileSync("cvjecara-tuzla.html","utf8").includes("https://search.google.com/local/writereview?placeid=ChIJ-X_VwWBTWUcR8UHmAUYq3iI"));


assert.ok(storefrontHtml.includes('id="bankPaymentHelp"')&&storefrontHtml.includes('id="cartBankNotice"')&&storefrontHtml.includes('id="copyBankAccount"'),"Bank transfer guidance and copy controls must be available.");
assert.ok(storefrontApp.includes("navigator.clipboard.writeText(value)"),"Copy buttons must copy server-generated bank data.");

assert.ok(storefrontHtml.includes('id="bankAccountPreview" hidden')&&storefrontHtml.includes('id="copyBankPreviewAccount"'),"Pre-order account preview must be hidden by default and copyable.");
assert.ok(storefrontApp.includes("preview.hidden=!chosen")&&worker.includes("htmlSafe(BANK_ACCOUNT)"),"Pre-order account must use the server account and show only when bank transfer is selected.");

// Opening status must live inside the hero, not add a row to the mobile header.
assert.equal((storefrontHtml.match(/id="shopHoursStatus"/g)||[]).length,1);
assert.ok(storefrontHtml.indexOf('id="heroDescription"')<storefrontHtml.indexOf('id="shopHoursStatus"')&&storefrontHtml.indexOf('id="shopHoursStatus"')<storefrontHtml.indexOf('id="heroButton"'),"Opening status must follow the hero description and precede its CTA.");
assert.ok(!storefrontHtml.slice(storefrontHtml.indexOf("<header"),storefrontHtml.indexOf("<main>")).includes("shopHoursStatus"),"Header must remain free from the opening-hours strip.");
assert.match(storefrontApp,/hero\.textContent=heroHoursMessage\(status\)/);
assert.match(storefrontApp,/\["cartHoursStatus","checkoutHoursStatus"\]/);
