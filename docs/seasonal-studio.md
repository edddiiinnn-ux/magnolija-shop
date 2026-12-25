# Magnolija Seasonal Studio

## Administracija

Novi odjeljak **Izgled i sadržaj → Magnolija Seasonal Studio** prikazuje jedanaest tema i trenutnu aktivnu temu. Kartice prikazuju stvarne palete i originalne CSS ornamente na postojećoj fotografiji Magnolije.

- **Pregled**: otvara početnu stranicu u istom domenu, u iframeu s odabirom širine (desktop/mobilni). Ne sprema ni ne aktivira temu. Pregled učitava stvarni katalog, ali nije interaktivan; vlastita analitika se ne učitava. Na javnom URL-u bez same-origin iframe konteksta parametar sezonskog pregleda se zanemaruje.
- **Aktiviraj**: sprema temu za sve posjetioce i prebacuje u ručni način. Ranije spremljeni termini ostaju zapisani, ali nisu aktivni dok ponovo ne odaberete automatski način.
- **Vrati originalnu temu**: vraća postojeći izgled, bez brisanja vaših naslova, fotografija, kataloga ili termina.
- **Globalne postavke**: birate dekorativne animacije i do 24 nepreklapajuća termina, uključujući prvi i posljednji datum (Europe/Sarajevo). U automatskom načinu, izvan termina vrijedi ručna tema. Korisničke postavke smanjenog kretanja uvijek imaju prednost nad uključivanjem animacija.
- Uređivanje teme ne mijenja proizvode, cijene, narudžbe, kupce, ponude ili SEO metapodatke. Bosanski i engleski tekstovi su definirani odvojeno.

## Tehnička integracija

- Dijeljeni registar: `assets/seasonal-themes.js`; originalne dekoracije: `assets/seasonal.css`.
- Jedan novi JSON resurs `seasonal` u postojećoj D1 tabeli `content`. Nema migracije, dodatne baze, API ključeva, cron triggera ni novih servisa. Početno stanje je originalna tema.
- Postojeći autentificirani API administracije i If-Match/ETag zaštita upravljaju spremanjem. Dnevne i ručne sigurnosne kopije uključuju postavke; obnavljanje ranije kopije bez ovog resursa zadržava trenutne sezonske postavke.
- Worker određuje aktivnu temu pri svakom zahtjevu. Postojeći upit za SEO/podešavanja uključuje novi ključ, a originalna tema ne učitava dodatni CSS ili JS sadržaj. Katalog i stranice proizvoda dobivaju isti sezonski naglasak zaglavlja; naslovna dobiva prazničnu kompoziciju i tekstove. Tema se ažurira pri osvježavanju/otvaranju stranice.
- Dizajni su originalni CSS ukrasi i kompozicije oko postojeće Magnolija fotografije, bez novih fotografskih AI generacija, CDN biblioteka ili plaćenih API-ja.
- Nakon pregleda i spajanja pull requesta na `main`, postojeći Cloudflare deploy treba objaviti novi Worker. Projekt učitava statičke datoteke s GitHub grane `main`, pa izolirana grana nije sama po sebi aktivna prodavnica. Ne aktivirati sezonsku temu na produkciji dok se ne provjeri da je novi Worker i administracija učitana.

## Testiranje

`npm run check:js` uključuje postojeće invariant, katalog/SEO i bank transfer testove te `scripts/check-seasonal.js` (11 tema, dvojezični sadržaj, jedinstvene palete, raspored Sarajevo, neispravni i preklapajući termini, autentikacija, ETag, D1 SQLite, izoliran pregled i originalni reset).

Prije produkcijske aktivacije ručno provjeriti: odabir svih 11 kartica; desktop/mobilni iframe; BS/EN preklapanje; animacije i prefers-reduced-motion; ručnu aktivaciju; raspored i povratak originalne; naručivanje testnog artikla. Lokalni Chromium binary nije bio dostupan, ali izvan lokalnog okruženja otvoren je objavljeni Netlify deploy preview: pregledano svih 11 kompozicija u desktop i mobilnoj širini, provjeren engleski tekst, te testiran stvarni administracijski modul u izoliranoj simulaciji (11 aktivacija, pregled bez aktivacije, automatski način, kontrola animacija, spremanje termina i reset). Produkcijski Cloudflare D1 nije korišten u browser demonstraciji; stvarni API je provjeren zasebnim SQLite testom.

Izdvojeni Netlify deploy preview sadrži dvije dodatne stranice: `/docs/seasonal-preview.html` za svih 11 naslovnih dizajna (BS/EN, desktop/mobilni) i `/docs/seasonal-admin-preview.html` za interaktivnu demonstraciju stvarnog administracijskog modula. Druga stranica koristi isključivo memorijske testne podatke, nikada produkcijski API; Cloudflare ne poslužuje /docs/ putanju. 
