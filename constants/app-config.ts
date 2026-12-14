import { DappIdentity } from '@solana-mobile/seeker-connect-react-native'
import { createSolanaMainnet, SolanaCluster } from '@wallet-ui/react-native-kit'

export class AppConfig {
  /** Mainnet: the Seeker Genesis Token lives there. The app only signs a message; it never sends a transaction. */
  static cluster: SolanaCluster = createSolanaMainnet({ url: 'https://api.mainnet-beta.solana.com' })
  static identity: DappIdentity = { name: 'ChartRunner Seeker', uri: 'https://chartrunner.xyz' }
  /** Our API (CoinGecko proxy and Genesis claim). Set EXPO_PUBLIC_API_BASE at build time. */
  static apiBase: string = (process.env.EXPO_PUBLIC_API_BASE ?? '').replace(/\/$/, '')
}
