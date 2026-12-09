# Solana dApp Store – Eintrag ChartRunner Seeker (Entwurf)

Stand 09.12.2026. Englische Texte gehen so in das Publisher-Portal; Platzhalter in GROSSBUCHSTABEN füllt Julian (JR).

## Felder

| Feld                    | Wert                                                                   | Grenze            |
| ----------------------- | ---------------------------------------------------------------------- | ----------------- |
| App-Name                | ChartRunner Seeker                                                     | ≤ 25 Zeichen (18) |
| Package                 | xyz.chartrunner.seeker                                                 | wie `app.json`    |
| Kategorie               | Games                                                                  |                   |
| Kurzbeschreibung        | Run live crypto candles. Tilt, jump, keep streaks.                     | ≤ 50 (50)         |
| Website                 | https://chartrunner.xyz                                                |                   |
| Datenschutz-URL         | https://chartrunner.xyz/seeker/privacy (live seit 09.12., landing #28) | Pflicht           |
| Nutzungsbedingungen-URL | https://chartrunner.xyz/seeker/terms                                   | Pflicht           |
| Support-/Kontakt-E-Mail | info@chartrunner.xyz (JR, 09.12.)                                      | Pflicht           |
| Copyright               | © 2026 ChartRunner                                                     |                   |
| Sprache                 | English                                                                |                   |

## Lange Beschreibung

> Run the real market. ChartRunner Seeker turns live CoinGecko candles into a running track: tilt your Seeker to sprint
> or brake, flick it up to jump over steep red drops, and grab coins on strong green candles. Every run uses the last 24
> hours of 30-minute candles, and the result card shows how the market really moved over the stretch you ran.
>
> • Live data: prices, 24 h change and candles for SOL, SKR and more, always with the time they were read. Missing data
> shows as a dash, never as a made-up number.
> • Built for Seeker: motion steering, a jog mode that uses the step counter, a home-screen widget with a Run button and
> a daily streak.
> • Seeker Genesis Token: connect with Seeker Connect, sign one message, and holders unlock the Genesis runner.
>
> Practice only: the app never sends a transaction and never asks for funds. Data provided by CoinGecko.

## Neu in dieser Version (1.0.0)

> First release: live candle runs, home-screen widget, daily streak, jog mode and the Genesis runner.

## Bilder (in `store/`)

- `icon-512.png`: 512×512 PNG ohne Transparenz, identisch mit dem neuen App-Icon (`assets/images/icon.png`).
- `banner-1200x600.png`: Banner 1200×600.
- `screenshots/*-PLATZHALTER.png`: **nur Platzhalter, nicht einreichen.** Echte Aufnahmen vom signierten Release-APK auf
  dem Seeker oder Emulator, 1080×1920 (9:16), PNG unter 3 MB, mindestens 4:
  1. Start: SOL/SKR-Puls mit Attribution und Zeitstempel
  2. Lauf: Runner auf Kerzen, HUD mit „Data provided by CoinGecko · as of …“
  3. Ergebnis: Karte mit der echten Marktbewegung
  4. Genesis: Genesis-Runner nach SGT-Prüfung (oder der Verbinden-Schritt, falls kein SGT vorhanden)
  5. Widget auf dem Homescreen
     Zahlen auf den Bildern müssen echte, gerade gelesene Werte sein.

## Datenschutz- und AGB-URL

`PRIVACY.md` und `TERMS.md` müssen unter öffentlichem HTTPS erreichbar sein. Möglichkeiten: GitHub-Link, sobald das Repo
öffentlich ist, oder als Seite auf chartrunner.xyz (Landing).

## Schritte im Publisher-Portal (JR, nicht Claude)

1. Publisher-Konto anlegen, KYC/KYB abschließen.
2. Publisher-Wallet verbinden (bezahlt die Mint-Gebühren in SOL; geringer Betrag).
3. Publisher- und App-NFT minten, Felder oben eintragen, Bilder hochladen.
4. Release: signiertes Release-APK (Tag `v1.0.0`, Release-Keystore, nicht Debug) hochladen, Release-NFT minten,
   zur Prüfung einreichen.
5. Danach im Gate LS Beleg ablegen (Link zur Einreichung, Datum).
