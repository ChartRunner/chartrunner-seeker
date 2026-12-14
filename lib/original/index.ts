import { Linking } from 'react-native'

/**
 * RUN always leads into the original ChartRunner (Julian, 14.12.): the web app, which Android hands to the
 * installed ChartRunner app when it claims the link, otherwise to the browser. The candle game in this app is
 * the offline practice mode, never the target of a RUN button.
 */
export const ORIGINAL_URL = 'https://app.chartrunner.xyz'

export function openOriginal(): Promise<void> {
  return Linking.openURL(ORIGINAL_URL)
}
