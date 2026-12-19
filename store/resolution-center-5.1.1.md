# Antwort an Apple (Resolution Center, Richtlinie 5.1.1(iv))

In App Store Connect → App → „App-Prüfung" → abgelehnte Einreichung → „Antworten" einfügen:

---

Hello App Review team,

Thank you for the feedback on Guideline 5.1.1(iv) for build 126. We have revised the app so that no tracking takes place after the user selects "Ask App Not to Track":

1. The cookie/consent prompt in the app is Google's UMP consent form for AdMob, shown in the EEA. On later launches after an ATT denial, this form is no longer shown automatically; the app only refreshes the consent information in the background.
2. After an ATT denial, Google's publisher first-party ID is disabled before the ads SDK is initialized, so no first-party identifier or tracking cookies are collected.
3. Ads after an ATT denial are requested as non-personalized only. Personalized ads require both the UMP consent and the user's ATT permission.
4. We have documented this in the Review Notes.

Journal entries are stored only on the device; there is no server and no data is shared with data brokers.

Kind regards,
Josef Gallab
