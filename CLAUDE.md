# chartrunner-seeker: Regeln für Agenten

Stand: 20.12.2026. Seeker-App (Expo/React Native) für den Solana dApp Store: Kerzen-Lauf mit Neigungssteuerung, Widgets, Kurs-Benachrichtigungen. Vercel-Projekt `chartrunner-seeker` für die Server-Teile.

Teil von ChartRunner (gamifiziertes Trading auf Solana, app.chartrunner.xyz). Für alles, was die App betrifft, gelten
die Regeln im privaten App-Repo; bei Widerspruch gilt die App.

## Arbeitsweise

- Branch von `main`, PR nach `main`. Nie direkt auf `main` pushen. **Julian** (`ssjjul3`) reviewt und merged.
- Prüfen: `npm test`; CI in `.github/workflows/ci.yml`, APK-Bau in `apk.yml`, Leak-Prüfung des APK in `apk-check.yml`.
- Keinen Test abschalten oder abschwächen, damit CI grün wird. Neue Abhängigkeiten nur nach Rückfrage.
- Dieses Repo ist öffentlich: keine Namen oder Inhalte privater Repos, keine internen Hosts, Projekt-IDs oder App-Pfade hineinschreiben, auch nicht in Commit-Nachrichten.

## Für dieses Repo

- **Nur Practice.** Die App sendet nie eine Transaktion; die Wallet signiert nur eine Nachricht als Besitznachweis (Genesis-Skin).
- Release-APKs signiert nur der Workflow; Keystore und Signierschlüssel nie ins Repo, in Logs oder in den Chat.
- `versionCode` zählt der Bau selbst hoch; nicht von Hand setzen.

## Immer

- Ein Agent handelt nie: kein Swap, keine Order, keine Überweisung, keine Signatur mit echtem Geld.
- Schlüssel und `.env`-Werte nie ins Repo, in Logs oder in den Chat. Variablennamen lesen ist in Ordnung, Werte nicht.
- Ein Bericht über Code ist eine Beschreibung, keine Messung. Lieber ein Strich als eine Zahl ohne Quelle.
