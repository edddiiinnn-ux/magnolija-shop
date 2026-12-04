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
