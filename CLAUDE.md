# Tagebuch („Daily Journal – Private Diary“)

Privates Tagebuch für iOS, Android und Web aus einer Codebasis. Store-Name „Daily Journal – Private
Diary“, Anzeigename „My Journal“ (je Sprache übersetzt, `locales/<lang>.json`), Bundle/Paket
`io.github.almaz6380.tagebuch`, 14 Sprachen. Betreiber Josef Gallab. **Mit Josef auf Deutsch arbeiten.**
Allgemeine Expo-Regeln stehen in `AGENTS.md`.

**Zusammenarbeit mit Muse:** Vor größeren Arbeiten `STATUS.md` und
`docs/agenten-bruecke.md` lesen sowie offene PRs und Issues prüfen.
Produktionsbranch ist `main`; der GitHub-Default-Branch `claude/tagebuch-app`
ist veraltet. Nach Abschluss oder Übergabe `STATUS.md` aktualisieren. Das Repo
ist öffentlich: keine Secrets oder privaten persönlichen Daten in Dateien,
Issues, PRs oder Commit-Nachrichten.

## Befehle
```bash
npx tsc --noEmit && npx expo lint     # vor jedem Commit
npm run build:web                     # Web-Bundle nach dist/
npx expo install <paket>              # nie npm install für Expo-Pakete
```
Web: Cloudflare Pages `https://tagebuch-c5j.pages.dev`, jeder Merge auf `main` deployt automatisch
(`.github/workflows/ci.yml`). Rechtstexte und Hilfe liegen in `public/` (DE + EN).

## Architektur
- Expo SDK 58, React Native 0.88, expo-router (`src/app`). Daten nativ in SQLite (`src/db/storage.ts`,
  Spalten per `ALTER TABLE` nachgezogen), im Web IndexedDB (`src/db/idb.ts`, **Version 3**: `entries`,
  `photos`, `audio`). Fotos/Audio als Dateien in `documents/` (`src/db/photos.ts`, `audio.ts`, je mit `.web.ts`).
- `src/db/EntriesProvider.tsx` liefert `entries` (alle), **`open`** (ohne geschlossene Zeitkapseln) und
  `sealed`. ⚠ Anzeige, Suche, Kalender, Rückblick, Tags, Statistik und Export nehmen **`open`** — wer
  dort `entries` nimmt, verrät den Inhalt versiegelter Einträge.
- i18n: `src/i18n/<lang>.ts`, `de.ts` legt die Form von `Messages` fest (fehlender Schlüssel =
  Compile-Fehler), Plurale über `pick()` (`plural.ts`). Neue Texte in allen 14 Dateien.
- Backup (`src/lib/backup.ts`): JSON **Version 3** mit Fotos und Audio als base64; ältere Versionen
  werden weiter gelesen.
- **Verschlüsselung (seit 1.0.1):** `src/lib/vault.ts` (AES-256-GCM, @noble/ciphers, eigene
  base64/UTF-8 – Hermes hat kein Buffer/TextDecoder), `src/lib/keyStore.ts` (wo der Datenschlüssel
  liegt), `src/db/secret.ts` (welche Felder verschlüsselt werden). Nativ Spalte `enc`, im Web Datensatz
  `{id, date, deletedAt, createdAt, updatedAt, enc}`; alte Klartext-Einträge werden beim Laden umgewandelt.
  Standard: Schlüssel im Keychain/Keystore (Web: localStorage; lässt er sich nicht speichern → Modus
  `none`, Einträge bleiben Klartext). **Hochsicher-Modus**: Schlüssel mit PIN verschlossen (PBKDF2
  100.000 Runden), statt PIN-Hash steht `secure` in `tagebuch.pin`, Biometrie aus. ⚠ PIN vergessen =
  Einträge weg. ⚠ Beim Umschalten immer erst den neuen Schlüssel schreiben, dann den alten löschen.
  ⚠ `android.allowBackup: false` muss bleiben: Google-Backup brächte Einträge ohne Schlüssel aufs neue
  Gerät. Fotos und Sprachnotizen sind NICHT verschlüsselt, die Sicherung (Export) ist Klartext.
  `EntriesProvider` lädt erst bei `keyReady` (useLock). Entwürfe gehen durch `draftCodec.ts`.
- **Mehr von WellApps:** `src/lib/wellapps.ts`, `src/components/MoreApps.tsx`, Symbole
  `assets/wellapps/`, Texte `moreApps` in allen 14 Sprachen. Gemeinsame Liste aller Apps:
  `docs/wellapps-liste.json`. Apps ohne iOS-ID werden auf iPhones ausgeblendet.
- Werbung: AdMob Banner + Interstitial (UMP + ATT), Kauf „Werbung entfernen“
  ⚠ **19.12.2026: Apple lehnt Build 126 nach 5.1.1(iv) ab** (Tracking-Cookies nach „Ask App Not
  to Track“). Fix in `src/ads/ads.ts`: Nach ATT-Ablehnung kein UMP-Formular mehr bei späteren
  Starts (nur `requestInfoUpdate`), Publisher First-Party ID aus
  (`setPublisherFirstPartyIdEnabled(false)` vor SDK-Start), nur nicht-personalisierte Ads;
  personalisiert nur mit UMP- UND ATT-Zustimmung. Review Notes ergänzt, Antworttext in
  `store/resolution-center-5.1.1.md` (Josef fügt ihn ein). Neue Einreichung als 1.0.1.
  `io.github.almaz6380.tagebuch.noads` (2,99 €; bei Play **netto 2,49 €** eintragen) via expo-iap.

## Die vier eigenen Funktionen (Antwort auf Apples 4.3(a), Oktober 2026)
Sie sind der Grund, warum die App im Store besteht — nicht zurückbauen, in Store-Texten vorn halten.
- **Zeitkapsel** — `Entry.sealedUntil`, `isSealed()` in `src/db/types.ts`, Auswahl im Editor
  (`src/app/entry.tsx`), gesperrter Bildschirm `SealedNotice`. Mitteilung am Öffnungstag 9:00
  (`scheduleCapsule` in `src/lib/reminder.ts`, Kennung `capsule-<id>`, Kanal `time-capsule`); die
  Tageserinnerung hat die Kennung `daily-reminder`. ⚠ **Nie `cancelAllScheduledNotificationsAsync`** —
  das löscht alle Kapsel-Mitteilungen. Nach einem Import plant `syncCapsules` neu.
- **Sprachnotizen** — `src/components/VoiceNotes.tsx` (expo-audio, max. 5 min), `Entry.audio`.
  Im Web nur Wiedergabe. ⚠ Das Mikrofon hängt in `app.json` an **drei** Stellen: `ios.infoPlist`,
  Plugin `expo-audio` UND Plugin `expo-image-picker` — dessen `microphonePermission: false` hatte
  Mikrofon-Text und `RECORD_AUDIO` komplett entfernt. `expo-audio` braucht
  `enableBackgroundPlayback: false`, sonst kommen `UIBackgroundModes: audio` und
  Foreground-Service-Rechte dazu (Ablehnungsgrund / Play-Erklärung). Prüfen mit `expo prebuild` in
  einer Kopie: Info.plist und AndroidManifest ansehen.
- **Stimmungs-Jahr** — `src/components/MoodYear.tsx`, `moodByDay`/`moodPatterns` in `src/lib/stats.ts`,
  eingebunden im Rückblick-Tab.
- **Tagebuch als Buch (PDF)** — `src/lib/bookHtml.ts` (HTML, schließt Kapseln aus) + `book.ts`
  (expo-print + Teilen) / `book.web.ts` (neuer Tab + Drucken). Einstellungen → Daten.

## Release (kein EAS)
Gebaut wird im Repo **almaz6380/mahjong-app**, Workflow **„Tagebuch Release“** (`tagebuch-release.yml`,
nutzt dessen Secrets). Inputs: `plattform` (beide/ios/android), `upload`, `einreichen`.
Build-Nummer = `run_number + 100`. Immer erst `upload=false` (Probebuild), dann der echte Lauf.
Version 1.0.1: Android seit 14.12.2026 in Produktion; iOS 1.0.0 (Build 126) wurde am
19.12.2026 nach 5.1.1(iv) abgelehnt, die Neueinreichung läuft als 1.0.1 (`asc.py` benennt die
editierbare Version um bzw. legt sie an).
- `scripts/asc.py` (App Store Connect), `scripts/play.py` (Play, neue Monetarisierungs-API
  `onetimeproducts`). Texte je Sprache in `store/locales/<lang>.json` (`store_locales.py`),
  Kategorie/Altersfreigabe/Prüfkontakt/Prüfnotizen in `store/texte.json`.
- Screenshots + Play-Grafiken: `scripts/store-screenshots.mjs` gegen `npm run build:web` +
  `npx -y serve@14 -s dist -l 4321`, `PLAYWRIGHT=/opt/node-tools/node_modules/playwright/index.mjs`.
  Die Texte, die das Skript auf dem Bildschirm sucht, liest es aus den App-Wörterbüchern — Umbenennen
  in `src/i18n` zieht also mit. Neue Bildnamen ersetzen alte in ASC, alte Dateien vorher löschen.

## Store-Historie und Fallen
- Name „Journal“ von Apple abgelehnt (ITMS-90129) → „My Journal“ (FR „Mon Journal“, andere mit
  Possessiv). Ist ein Store-Name vergeben, probiert `asc.py` die `nameAlternatives` aus `store/locales/<lang>.json` (`name_candidates`).
- **30.10.2026: Ablehnung nach 4.3(a) „Spam“** (Build 117) mit Warnung „Extended Review“. Antwort:
  die vier Funktionen oben, alle Store-Texte/Screenshots neu, Build **120** am selben Abend neu
  eingereicht (reviewSubmission `d5881134-…`), Text fürs Resolution Center in
  `store/resolution-center-4.3a.md` (Josef hat ihn eingefügt). Nie ohne echte Änderung neu einreichen.
- Nach einer Ablehnung bleibt die Einreichung als `UNRESOLVED_ISSUES` offen. `asc.py einreichen`
  setzt ihre Einträge auf `resolved: true` und verwendet sie weiter (eine zweite geht nicht).
- Der **erste** In-App-Kauf geht nur zusammen mit einer App-Version in die Prüfung (`attach_iap`).
  Nach einer Prüfung sind Name/Beschreibung des Kaufs gesperrt (409 `UNMODIFIABLE`) — das Skript
  lässt sie dann in Ruhe.
- Android: Das erste Release musste Josef in der Play Console selbst zur Prüfung senden; solange es
  geprüft wird, ersetzt ein neuer Upload nur den Entwurf.
- **31.10.2026: Google beanstandet „Abstürze bei Nutzern“** (Richtlinie zu fehlerhaften
  Funktionen) — die Android-Release-App stürzte auf JEDEM Gerät sofort ab:
  `Failed to create an instance of androidx.work.impl.WorkDatabase`. Ursache: Expo SDK 58 schreibt
  `android.enableMinifyInReleaseBuilds=true`, R8 entfernte die per Reflexion geladene
  WorkManager-Datenbank. Fix: `plugins/withNoMinify.js` schaltet R8 und Resource-Shrinking ab
  (Keep-Regeln für eine Klasse wären zu eng — Werbung, Kauf, Mitteilungen laden genauso).
  ⚠ **Vor jedem Android-Upload** den Workflow **„Tagebuch Android-Test“** (mahjong-app,
  `tagebuch-android-test.yml`, Input `ref`) laufen lassen: baut die Release-APK, startet sie auf
  Emulatoren API 34/35 und schlägt fehl, wenn sie nach 40 s nicht mehr läuft; Stacktrace im
  Protokoll. Debug-Builds und das Web zeigen solche Fehler nie.
- Nach einer Beanstandung nimmt Play Änderungen nicht mehr automatisch zur Prüfung an
  (400 „Changes cannot be sent for review automatically“). `play.py` übernimmt dann mit
  `changesNotSentForReview=true` — **nur** am `:commit`, `:validate` kennt den Parameter nicht —
  und Josef tippt in der Play Console „Änderungen zur Überprüfung senden“.

- **22.11.2026: Apple lehnt Build 120 nach 2.1(a) ab — Absturz beim Start** (iPhone + iPad, iOS 27.2.1).
  Crash-Log (Resolution Center, Anhang `.ips`): dyld `Symbol not found:
  AnyModule._classTypes`, referenziert von `ExpoPrint.framework`, erwartet in `ExpoModulesCore`.
  Expo 58 liefert Module als **vorgebaute Frameworks**: expo-print 58.0.8 war gegen ExpoModulesCore
  ≥ 58.0.28 gebaut, installiert war 58.0.23 (über `expo ~58.0.16`). Fix: `expo ~58.0.26` und
  `npx expo install --fix` (Core 58.1.0, kennt `_classTypes`), dazu Peer-Paket `expo-asset`.
  ⚠ **Neue Expo-Pakete nie einzeln auf einen alten SDK-Patchstand setzen:** nach jedem
  `npx expo install <paket>` auch `npx expo install --fix` und `npx expo-doctor` laufen lassen.
  Typecheck, Web-Build und Android fangen so etwas NICHT ab — nur der iOS-Start.
  Workflow **„Tagebuch iOS-Test“** (mahjong-app, `tagebuch-ios-test.yml`) startet den Release-Build im
  Simulator; die Lebend-Erkennung ist noch unzuverlässig (meldete auch ohne Absturzbericht „beendet“),
  das Apple-Crash-Log ist die verlässliche Quelle.

- **22.11.2026: Einreichung blockiert durch Pflicht-Formulare.** Nach dem Absturz-Fix nahm Apple Build
  126 nicht an: `submitted: true` → 409 „Version is not ready to be submitted yet“ (auch nach 20 min),
  das Auflösen des abgelehnten Eintrags → `STATE_ERROR.PPM.compliance.form.SECURITY….NEW_APP_SUBMISSION_BLOCK`
  und `….AIGENERATE….` am **appInfo**. Das sind neue Pflicht-Angaben (Sicherheit, KI-generierte Inhalte),
  die nur Josef in App Store Connect ausfüllen kann (App-Informationen). `asc.py` gibt solche
  Meldungen jetzt vollständig aus (`resolve_items`, `describe_submission`).
  Zum erneuten Einreichen ohne Neubau: Workflow **„Tagebuch iOS einreichen“** (mahjong-app,
  `tagebuch-einreichen.yml`, Input `build`).

## Stand 13.12.2026
1.0.1 auf `claude/zealous-planck-ix3dj2`: Verschlüsselung + Hochsicher-Modus, Mehr von WellApps,
Expo-Pakete per `expo install --fix` (expo-doctor 20/20). Geprüft: tsc, lint, Krypto-Test in Node,
Web-Durchlauf in Chromium. Nicht auf Geräten. iOS 1.0.0 laut Josef weiter in Prüfung (App Store öffentlich
noch nicht zu finden). 14.12.: nach `main` (Web live), „Tagebuch Android-Test“ grün (API 34/35),
**Android 1.0.1 / versionCode 127 in Produktion an alle**, von Play direkt übernommen.

## Stand 22.11.2026
iOS 1.0.0 / Build 126 (Absturz-Fix) in Apples Prüfung (eingereicht 22.11., 16:56), nach Ablehnung
von Build 120 wegen Absturz beim Start. Android: veröffentlicht seit 12.11.2026 (versionCode 124,
R8-Fix); die neueren Expo-Pakete kommen mit dem nächsten Android-Update. Web live. Als Nächstes:
Apples Antwort abwarten; bei Mails Screenshot von Josef auswerten.
