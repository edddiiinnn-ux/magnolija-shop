# Magnolija — Cloudflare verzija

Ovaj branch je paralelna Cloudflare implementacija. **Netlify branch `main` nije mijenjan.** Statički izgled, postojeći proizvodi, fotografije i sadržaj kopirani su u `public/`; Cloudflare Worker koristi D1 za sadržaj/narudžbe i R2 za fotografije koje se dodaju iz administracije.

## Cloudflare resursi

Potrebni su:
- Workers Static Assets + Worker API
- D1 baza `magnolija-shop`
- R2 bucket `magnolija-shop-media`

U Cloudflare nalogu (vlasnik prodavnice / ovlaštena odrasla osoba) kreirati D1 bazu i R2 bucket. Zatim:
1. Izvršiti `schema.sql` nad D1 bazom.
2. Unijeti D1 `database_id` u `wrangler.toml` umjesto `PASTE_D1_DATABASE_ID_HERE`.
3. Postaviti varijablu `ADMIN_EMAIL` i tajne `ADMIN_PASSWORD` i `SESSION_SECRET`. Tajne se postavljaju direktno u Cloudflare, nikada u GitHub fajlove ili chat.
4. Objaviti Worker.

Primjer lokalnih Wrangler komandi (u terminalu, uz instaliran Node.js i Wrangler):
```sh
npx wrangler d1 create magnolija-shop
npx wrangler r2 bucket create magnolija-shop-media
npx wrangler d1 execute magnolija-shop --remote --file=./schema.sql
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put SESSION_SECRET
npx wrangler deploy
```

Za `ADMIN_EMAIL` postaviti običnu Worker varijablu u Cloudflare dashboardu. `ADMIN_PASSWORD` treba biti jedinstvena i jaka lozinka. `SESSION_SECRET` treba biti nasumična tajna od najmanje 32 bajta. Ne dijeliti ih.

## Automatska objava iz GitHuba

Workflow `.github/workflows/deploy-cloudflare.yml` objavljuje branch `cloudflare-migration` nakon push-a. U GitHub Actions secrets dodati:
- `CLOUDFLARE_API_TOKEN` (token sa minimalnim Workers/D1/R2 dozvolama potrebnim za deploy)
- `CLOUDFLARE_ACCOUNT_ID`

Workflow ne radi dok se ne kreiraju resursi i ne postave secrets. D1 ID mora biti unesen u `wrangler.toml`.

## Testiranje prije prebacivanja

Nakon prvog deploya testirati:
- početnu stranicu, proizvode, fotografije i korpu
- slanje probne narudžbe i prikaz u administraciji
- prijavu, odjavu, izmjenu proizvoda/cijene i upload fotografije
- promjene sadržaja, galerije i statusa narudžbe

Tek nakon uspješnog testa razmatrati povezivanje domene. Postojeći Netlify sajt ostaje aktivan kao rezervna opcija.

## Napomena o plaćanju

Trenutna checkout implementacija je pouzećem i WhatsApp potvrdom. Kartično plaćanje nije aktivirano; za to je potreban odobreni payment provider i zasebna integracija.
