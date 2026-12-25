# Magnolija Android aplikacije

U Android projektu postoje dvije odvojene aplikacije iz istog izvornog projekta:

- **Magnolija Shop** otvara javni web shop: https://cvjecaramagnolija.com/
- **Magnolija Admin** otvara administratorski portal: https://cvjecaramagnolija.com/admin

Obje koriste postojeći web shop i API; ne prave zasebnu bazu proizvoda ili narudžbi.

## APK build

GitHub Actions workflow **Build Magnolija Android APKs** se pokreće pri izmjenama Android projekta ili ručno kroz Actions > Build Magnolija Android APKs > Run workflow. Rezultat je artifact magnolija-android-apks sa dva debug APK-a.

## Trenutni opseg

Ovo je prva Android osnova (WebView shell) sa zasebnim nazivima aplikacija, sigurnim HTTPS prikazom, Android back navigacijom i progress indikatorom. Kupovina i administracija koriste postojeći web sistem.

## Potrebno prije produkcijskog puštanja

- Dodati originalni brendirani adaptive launcher icon.
- Povezati Firebase projekat i google-services.json za push notifikacije (posebno kanal novih narudžbi za Admin i statusne obavijesti za Shop).
- Dodati testiranje na stvarnim Android uređajima i potpisivanje release APK/AAB ključem.
- Push notifikacije nisu aktivne u ovoj prvoj osnovi; samo traženje Android dozvole ne bi bilo dovoljno bez Firebase projekta i server-side slanja.

## Magnolija Admin 2.0

Admin zadržava sve web alate, uz brze prečice Pregled, Narudžbe i Razgovori. Android obavijesti imaju odvojene zvukove, vibracije i ulaz direktno u odgovarajući dio admina. Podaci kupaca nisu u notifikacijama. Nakon prijave uređaj dobiva ograničeni ključ za čitanje generičkih obavijesti (ne omogućuje pristup narudžbama ili porukama); odjava uklanja ključ. Pozadinska provjera putem WorkManagera je približno svakih 15 minuta i Android je može odgoditi. Dok je aplikacija otvorena provjera je svakih 12 sekundi.

### Aktivacija trenutnog push slanja

1. U Firebase projektu dodajte Android aplikaciju s paketom `ba.magnolija.mobile.admin`, omogućite Cloud Messaging.
2. U GitHub repository Settings > Secrets and variables > Actions > Variables dodajte `FIREBASE_ADMIN_APP_ID`, `FIREBASE_ADMIN_SENDER_ID`, `FIREBASE_ADMIN_API_KEY`, `FIREBASE_ADMIN_PROJECT_ID` iz Firebase Android konfiguracije.
3. Na Cloudflare Workeru postavite tajnu `FIREBASE_SERVICE_ACCOUNT_JSON` s namjenskim službenim računom koji ima dozvolu slanja FCM poruka. Ključ nikad ne stavljajte na GitHub ili u APK.
4. Deployajte Worker i pokrenite Android APK workflow. Prijavite se u aplikaciju, dopustite obavijesti i testirajte narudžbu i chat na stvarnom uređaju s ugašenim ekranom.
5. Bez Firebase podataka APK koristi rezervnu periodičnu provjeru, a ne trenutni push. Ako Android ograniči pozadinski rad, provjera može kasniti.

APK je trenutno debug build, kao i prethodna izdanja. Za pouzdanu nadogradnju bez brisanja potrebna je ista trajna signing konfiguracija.
