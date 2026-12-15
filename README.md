# ChartRunner Seeker

Run the real market. ChartRunner Seeker turns live CoinGecko candles into a running track on your Solana Seeker: tilt the
phone to sprint or brake, flick it up to jump over steep red drops, and grab coins on strong green candles. Home-screen
widgets in the look of the ChartRunner Store app: **Pulse** (SOL and SKR with a mini chart and a **Run** button), and from
v1.0.3 **Streak** (daily streak, streak bonus and a $CHART column) and the 1 × 1 **Runner** quick start. **Run**, in the widget and on the home screen, opens the
full ChartRunner app (app.chartrunner.xyz); tapping it every day builds a streak that boosts the score of the offline
candle practice.
From v1.0.3, price alerts notify you when SOL, SKR, JUP or BONK reach a target price. Holders of a **Seeker Genesis Token** unlock the
Genesis runner (violet ring, cyan runner, the same skin as in app.chartrunner.xyz).

Practice only: the app never sends a transaction. The wallet signs one message to prove ownership for the Genesis skin.

Built for the Superteam × CoinGecko **Long Tail** hackathon, track _Seeker Mobile Apps with CoinGecko Data_.

- APK: [download the latest release](https://github.com/ChartRunner/chartrunner-seeker/releases/latest/download/chartrunner-seeker.apk) (signed release build, `arm64-v8a`; all versions under [Releases](../../releases))
- Demo video: https://www.youtube.com/watch?v=P5IVj0hUx6s

## What was built from 1 December 2026

Everything in this repository is new. ChartRunner already existed as a web app (chartrunner.xyz) with a runner game on
live candles; none of its code is used here. This app is a separate native Android project started on 8 Dec 2026 from
`npx solana-mobile@latest create` (template `expo-kit-minimal`): its own game loop and renderer, its own API and the
Seeker features (motion controls, widget, step counter, Genesis Token check).

## How CoinGecko API is used

All CoinGecko calls go through our small API (`api/`, deployed on Vercel), so no key ships in the APK.

| Feature                    | Endpoint                                                                          | Where                                                      |
| -------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Run track                  | `/coins/{id}/ohlc?vs_currency=usd&days=1` (30-minute candles, 48)                 | `api/candles.ts`, `lib/game/sim.ts`                        |
| Prices, 24 h change, chart | `/coins/markets?vs_currency=usd&ids=…&sparkline=true&price_change_percentage=24h` | `api/pulse.ts`, home screen, widget, price alerts (v1.0.3) |
| Result card                | the real move of the market over the candles you ran, from the same OHLC data     | `lib/game/sim.ts` (`result`)                               |

The candles are the level: closes form the ground, red candles that drop at least 2.2× the median candle move become holes
(never two in a row), green candles of at least 1.2× carry coins; the first three and last two candles stay solid. A missing value shows as a dash, never as a filler number, and every screen shows
when the data was read and that it comes from CoinGecko. The API answers only for the markets in `shared/markets.ts`.

## How Solana Mobile is used

- **Mobile Wallet Adapter / Seeker Connect** (`@solana-mobile/seeker-connect-react-native`, `components/seeker-wallet-provider.tsx`):
  connect and sign a message (`lib/genesis.ts`).
- **Seeker Genesis Token** (`@solana-mobile/skr-genesis-token`, `api/genesis.ts`): the server checks the Ed25519
  signature over our exact message (`shared/genesisMessage.ts`, valid 10 minutes), reads the wallet's SGTs on mainnet by
  group membership, and, when a claim store (Vercel KV) is configured, records the SGT **mint** as claimed (Solana Mobile's anti-sybil
  advice: an SGT can move between wallets, so one mint unlocks the skin for one wallet). The hosted demo API runs
  without a claim store; it then answers `not_recorded`, and the app unlocks the skin on that phone and says the server claim list is not set
  up.
- **The same SGT in the ChartRunner web app.** ChartRunner's web app (private repository) has a matching
  "Genesis" runner skin in its Loadout for Genesis holders: `POST /api/skins/genesis` reads the linked wallet's SGTs
  with the same `@solana-mobile/skr-genesis-token` reader and claims one mint per ChartRunner account. It is live on
  app.chartrunner.xyz since ChartRunner's release of 14 Dec 2026.
- **Phone-only features**: motion sensors for steering and jumping (`lib/game/useMotionInput.ts`), the step counter for
  jog mode (`lib/steps/`), Android home-screen widgets (`widgets/`: Pulse; from v1.0.3 also Streak and the 1 × 1 Runner, as in the Store app's widgets. The Streak widget's $CHART column always shows a dash and "Sign in to bank $CHART": $CHART lives in the ChartRunner account, which this app never sees, so it never shows a number. The Runner widget turns Genesis violet while the Genesis skin is selected), a local daily reminder (`lib/notify.ts`) and, from v1.0.3, local price alerts
  (`lib/alerts/`): one target per market, stored on the phone, checked against the CoinGecko price whenever the app
  (every 60 s while open) or the widget (about every 30 min) reads it, then fired once as a notification. No server, no
  push token.

## Run it

```bash
npm install
cp .env.example .env            # set EXPO_PUBLIC_API_BASE
npm run android                 # dev build on a device or emulator (motion: tap to jump on an emulator)
npm test                        # unit tests, no device needed
```

API locally: `npx vercel dev` with the variables from `.env.example`. Without `COINGECKO_API_KEY` it uses the keyless
public API (low rate limit).

## Release APK

`.github/workflows/apk.yml` builds `arm64-v8a`. A tag `v1.2.3` signs it with the release key from the repository
secrets and attaches it to a GitHub release; the version code is derived from the tag.

Create the release key once, on your own machine, and keep it and both passwords in a password manager. Without it the
app can never be updated in the dApp Store.

```bash
mkdir -p ~/.chartrunner-keypairs
keytool -genkeypair -v -keystore ~/.chartrunner-keypairs/chartrunner-seeker-native.jks \
  -alias chartrunner-seeker-native -keyalg RSA -keysize 4096 -validity 10000
gh secret set SEEKER_KEYSTORE_B64 -R ChartRunner/chartrunner-seeker < <(base64 -i ~/.chartrunner-keypairs/chartrunner-seeker-native.jks)
gh secret set SEEKER_KEYSTORE_PASSWORD -R ChartRunner/chartrunner-seeker
gh secret set SEEKER_KEY_ALIAS -R ChartRunner/chartrunner-seeker --body chartrunner-seeker-native
gh secret set SEEKER_KEY_PASSWORD -R ChartRunner/chartrunner-seeker
gh variable set API_BASE -R ChartRunner/chartrunner-seeker --body https://<api-host>
```

## Screenshots

Home and widgets: taken on 15 Dec 2026 on an Android emulator (Pixel 9) from the release APK v1.0.3. Run, result and Genesis check: taken with the release APK v1.0.2. All show live CoinGecko data at the time they were taken.

| Home                                   | Run                                 | Result                                    | Genesis check                               |
| -------------------------------------- | ----------------------------------- | ----------------------------------------- | ------------------------------------------- |
| ![Home](store/screenshots/1-start.png) | ![Run](store/screenshots/2-run.png) | ![Result](store/screenshots/3-result.png) | ![Genesis](store/screenshots/4-genesis.png) |

![Widgets: Pulse, Streak and Runner](store/screenshots/5-widget.png)

Every screen with market data names CoinGecko as the source ("Data provided by CoinGecko", linked to the CoinGecko API
page) and the time the data was read.

The same Genesis skin in ChartRunner's web app: Profile → Loadout on app.chartrunner.xyz, production build
`V0.1.0+b857f17b` (shown in the footer), taken on 14 Dec 2026 at about 22:25 UTC as a guest. Without a linked wallet
that holds a Seeker Genesis Token the "Genesis holders" tile stays locked.

![ChartRunner web app, Loadout: the Genesis runner tile for Genesis holders](docs/inside-chartrunner/genesis-loadout.jpg)

## Not included

No swaps, no transfers, no token rewards. Scores, coins and streaks are local to the phone.
