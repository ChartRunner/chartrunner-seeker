import { Linking, Text, type StyleProp, type TextStyle } from 'react-native'

/**
 * CoinGecko attribution, worded as the attribution guide allows ("Data provided by CoinGecko") and linked to
 * the CoinGecko API page (https://brand.coingecko.com/resources/attribution-guide, read 09.12.2026).
 * Place it directly above or below the data it belongs to.
 */
export const COINGECKO_URL = 'https://www.coingecko.com/en/api?utm_source=chartrunner-seeker&utm_medium=referral'

export function Attribution({ suffix, style }: { suffix?: string; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={style} onPress={() => void Linking.openURL(COINGECKO_URL)} accessibilityRole="link">
      Data provided by <Text style={{ textDecorationLine: 'underline' }}>CoinGecko</Text>
      {suffix ?? ''}
    </Text>
  )
}
