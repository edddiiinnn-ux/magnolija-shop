(() => {
 async function submitMarketingLead(event){
  event.preventDefault();const form=event.currentTarget,fd=new FormData(form),status=form.querySelector(".marketing-status"),kind=form.dataset.marketingKind;if(!status)return;
  status.textContent="Šaljem upit…";const body=Object.fromEntries(fd.entries());body.kind=kind;body.consent=fd.get("consent")==="on";body.recurring=fd.get("recurring")==="on";
  try{const response=await fetch("/api/marketing-leads",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const result=await response.json();if(!response.ok)throw new Error(result.error||"Upit nije poslan.");form.reset();status.textContent=result.message||"Hvala! Upit je zaprimljen.";}catch(error){status.textContent=error.message||"Došlo je do greške. Pokušajte ponovo.";}
 }
 document.querySelectorAll("[data-marketing-kind]").forEach(form=>form.addEventListener("submit",submitMarketingLead));
 document.querySelectorAll('[data-marketing-kind="reminder"] input[name="date"],[data-marketing-kind="event"] input[name="date"]').forEach(input=>{input.min=new Date().toLocaleDateString("en-CA");});
})();
