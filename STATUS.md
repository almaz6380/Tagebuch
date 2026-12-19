# Projektstatus

Zuletzt aktualisiert: **19.12.2026, 22:27 Uhr (Europe/Vienna)** durch Muse.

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
  - Echter Lauf Nr. 29 wurde am 19.12.2026 um 22:08 Uhr gestartet
    (iOS, Upload und Einreichung, erwarteter Build 129).
  - Das Ergebnis von Lauf Nr. 29 war bei Einrichtung dieser Statusdatei noch
    nicht hier eingetragen und muss als Nächstes verifiziert werden:
    https://github.com/almaz6380/mahjong-app/actions/runs/50539933345

## Offene Punkte

- [ ] **Muse:** Ergebnis von Release-Lauf Nr. 29 prüfen, diese Datei mit
      Upload-/Einreichungsstand aktualisieren und Josef das Ergebnis melden.
- [ ] **Josef oder Muse nach Josefs Freigabe:** Antwort aus
      `store/resolution-center-5.1.1.md` im Resolution Center eintragen,
      falls das nach der Neueinreichung noch erforderlich ist.
- [ ] **Josef/Muse:** Falls die Einreichung blockiert ist, Status der
      App-Store-Connect-Pflichtformulare prüfen.
- [ ] **Muse:** App-Review-Ergebnis abwarten und bei einer erneuten
      Ablehnung den Grund mit dem umgesetzten Fix abgleichen.

## Letzte Übergabe

Muse hat am 19.12.2026 diese Statusdatei und die Agenten-Brücke eingerichtet,
damit Claude Code und Muse denselben Projektstand verwenden und Josef keine
Zusammenfassungen mehr zwischen beiden kopieren muss.
