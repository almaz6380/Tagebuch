# Projektstatus

Zuletzt aktualisiert: **19.12.2026, 22:39 Uhr (Europe/Vienna)** durch Muse.

> Dieses Repository ist öffentlich. Hier keine Zugangsdaten, Tokens, privaten
> E-Mail-Adressen, Store-Anmeldedaten oder sonstigen persönlichen Daten eintragen.
> Zusammenarbeit und Übergaben: [`docs/agenten-bruecke.md`](docs/agenten-bruecke.md).

## Aktueller Stand

- Produktionsbranch ist **`main`**. Der auf GitHub eingestellte Default-Branch
  `claude/tagebuch-app` ist ein alter Stand und keine Arbeitsgrundlage.
- App-Version ist **1.0.1**. Android 1.0.1 (versionCode 127) ist in Produktion.
- iOS 1.0.0 (Build 126) wurde am 19.12.2026 von Apple nach Guideline
  **5.1.1(iv)** abgelehnt.
- Der Fix für nicht-personalisierte Werbung nach ATT-Ablehnung wurde mit
  **PR #38** in `main` gemergt (Merge-Commit `f3c15bf`).
- Release-Workflow „Tagebuch Release“ im Repo `almaz6380/mahjong-app`:
  - Testlauf Nr. 28 (iOS, ohne Upload) war erfolgreich.
  - Echter Lauf Nr. 29 war erfolgreich. **Daily Journal 1.0.1 (Build 129)
    wurde zu App Store Connect hochgeladen und zur Prüfung eingereicht.**
  - Die Einreichung steht auf **„Warten auf Prüfung“**.
  - Lauf: https://github.com/almaz6380/mahjong-app/actions/runs/50539933345
- Die vorbereitete Resolution-Center-Antwort konnte nicht abgeschickt werden,
  weil Apple während „Warten auf Prüfung“ kein Antwortfeld anbietet. Die
  Erklärung zum Fix steht bereits in den mit Build 129 eingereichten Review
  Notes. Der Text in `store/resolution-center-5.1.1.md` bleibt als Vorlage
  bestehen, falls Apple erneut Rückfragen stellt oder ablehnt.

## Offene Punkte

- [ ] **Muse:** App-Review-Ergebnis abwarten und Josef melden.
- [ ] **Josef/Muse:** Bei erneuter Ablehnung oder Rückfrage den Grund mit dem
      umgesetzten Fix abgleichen und die vorbereitete Antwort verwenden oder
      anpassen.
- [ ] **Josef/Muse:** Nur falls Apple erneut blockiert, Status der
      App-Store-Connect-Pflichtformulare prüfen.

## Letzte Übergabe

Muse hat am 19.12.2026 die Agenten-Brücke eingerichtet (PR #39) und danach
den erfolgreichen Upload sowie die Einreichung von Build 129 hier eingetragen,
damit Claude Code und Muse denselben Projektstand verwenden.
