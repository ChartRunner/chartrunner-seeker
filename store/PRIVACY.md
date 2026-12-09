# ChartRunner Seeker – Privacy Policy

_Last updated: 9 December 2026_

ChartRunner Seeker ("the app") is a practice game that turns live market candles into a running track. It never sends a
transaction and never asks for a payment.

## What the app sends to our server

- **Market requests.** To draw the track, the home screen and the widget, the app asks our API
  (`chartrunner-seeker.vercel.app`) for prices and candles of a fixed list of markets. These requests contain no
  personal data. Our API fetches the data from CoinGecko; no CoinGecko key is stored in the app.
- **Genesis check (optional).** Only if you tap the Genesis button: the app sends your **wallet public address**, a
  message and your wallet's signature of that message. Our server checks the signature, reads on Solana mainnet whether
  the address holds a Seeker Genesis Token, and stores **the token's mint address together with your wallet address**
  so that one token unlocks the Genesis runner for one wallet. Nothing else is stored.

Our hosting provider (Vercel) keeps standard request logs (such as IP address and time) for a limited period. We do not
use these logs to identify you.

## What stays on your phone

Run results, best scores, the daily streak, your settings and whether the reminder is on are stored locally on your device and are
never uploaded. Uninstalling the app deletes them.

## Device permissions

- **Motion sensors** steer the runner. Sensor readings are used in the app and are not stored or sent.
- **Physical activity (step counter)** is used only in jog mode while the app is open. Steps are not stored or sent.
- **Notifications** are used for an optional local daily reminder. No push service is involved.

## What we do not do

No account, no e-mail, no advertising, no analytics or tracking SDKs, no selling or sharing of data. The app never
asks for your private key or seed phrase and never asks you to sign a transaction.

## Third parties

- Market data: CoinGecko (https://www.coingecko.com). Your device does not contact CoinGecko directly.
- Blockchain reads: a Solana mainnet RPC provider, called by our server with your public address only.
- Wallet: your wallet app (via Mobile Wallet Adapter / Seeker Connect) follows its own privacy policy.

## Deleting your data

To remove the stored Genesis claim (token mint and wallet address), contact us at the address below and name the wallet
address. We delete it within 30 days.

## Contact

ChartRunner – info@chartrunner.xyz
