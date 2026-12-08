# SkillSwap — MVP frontend

Marketplace demonstrativ pentru schimburi de servicii, realizat cu Next.js, React și TypeScript. Navigarea existentă prin hash și exportul static sunt păstrate. Aplicația nu folosește un backend sau autentificare reală.

## Pornire și verificare

```sh
npm install
npm run dev
npm run typecheck
npm run build
```

Buildul produce directorul `out`. Pentru verificarea locală a exportului:

```sh
python -m http.server 4173 --directory out
```

Testele automate folosesc Playwright și Microsoft Edge în mod headless:

```sh
npm run test:e2e
npm run test:motion
```

Serverul trebuie să ruleze separat. Adresa implicită este `http://127.0.0.1:3000`. Pentru exportul static, în PowerShell:

```powershell
$env:SKILLSWAP_URL = 'http://127.0.0.1:4173'
npm run test:e2e
```

Dacă Edge nu este instalat, rulează `npx playwright install chromium` și setează `$env:PLAYWRIGHT_CHANNEL = 'chromium'`. Pentru capturi de verificare, setează opțional `SKILLSWAP_SCREENSHOTS` la un director local. Nu există o configurație de lint în proiect.

Testele folosesc un profil de browser izolat și resetează numai datele din acel profil. Acoperă parcursul complet al schimbului, validări, roluri, mesaje, salvări, publicare, persistență, filtre, sortare, ștergere, date locale corupte, dialogul și meniul mobil. Verifică nouă ecrane la 360, 390, 768, 1024, 1440 și 1600 px.

Suita `test:motion` verifică separat feedbackul la hover și apăsare, cardurile și salvările, istoricul navigării, meniurile din tastatură, focusul dialogului, mesajele noi, păstrarea formularului între pași, portretele la patru lățimi și preferința pentru mișcare redusă. Folosește același server și aceleași variabile pentru browser și capturi.

Timpii și curba de accelerare sunt centralizate în `lib/motion.ts`; `MotionProvider` îi transmite și către CSS. Animațiile de stare folosesc `motion/react`, iar feedbackul simplu folosește tranziții CSS. Compoziția Comunitate reia rotațiile și umbrele din versiunea Git `5cb526d`, cu fotografiile locale existente din `public/profiles`.

## Demonstrație

1. Ca vizitator, caută reparații de biciclete și deschide oferta lui Milo.
2. Apasă „Propune un schimb”, alege Jules și propune lecții de chitară.
3. În cont, schimbă profilul în Milo. Acceptă propunerea primită.
4. Deschide conversația și trimite un mesaj. Schimbă profilul în Jules pentru a vedea răspunsul.
5. Publică o ofertă nouă. Poți lăsa necompletat serviciul căutat dacă bifezi „Sunt deschis și la alte propuneri.” Nu sunt necesare imagini.
6. Verifică oferta în Explorează și reîncarcă pagina: sesiunea, ofertele, propunerile și mesajele se păstrează.

În cont există „Resetează datele demo”, cu confirmare. Restabilește ofertele inițiale și șterge propunerile, mesajele, salvările și ciornele. Păstrează profilul selectat.

## Date și reguli

- `lib/demo-data.ts` este sursa comună pentru profiluri, oferte inițiale, categorii și tranzițiile permise.
- Datele folosesc cheile existente `skillswap-*` din localStorage. Înregistrările valide sunt păstrate; datele corupte sunt tratate fără blocarea aplicației.
- Ciornele și ofertele salvate sunt separate pentru fiecare profil. Portretele existente ale profilurilor sunt disponibile local în `public/profiles`.
- Doar proprietarul poate accepta sau refuza o propunere în așteptare. Expeditorul o poate anula. Oricare participant poate marca un schimb acceptat ca finalizat. Stările finale nu pot fi redeschise.
- Ștergerea unei oferte păstrează conversațiile și propunerile asociate și elimină oferta din salvări.

Datele sunt locale browserului, fără sincronizare între dispozitive sau file deschise simultan. Ofertele pot fi publicate și șterse; editarea ofertelor nu este implementată. Nu există parole, plăți sau autentificare reală.

La verificare, Next.js 16.4.0 a afișat o recomandare de actualizare pentru o vulnerabilitate de securitate. Frameworkul nu a fost actualizat în această intervenție; configurația de găzduire nu a fost schimbată.

# usm_skillswap
