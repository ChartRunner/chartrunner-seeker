// Widget RUN after Android killed the app but kept its task (Seeker test 15.12., am kill): the widget's link
// arrives through onNewIntent while React Native is still starting, and React Native drops it. MainActivity now
// keeps that intent as its own, so Linking.getInitialURL() in app/_layout.tsx returns the widget link.
const { withMainActivity } = require('expo/config-plugins')

const MARK = '// chartrunner: new intent as initial URL'

module.exports = function withNewIntentUrl(config) {
  return withMainActivity(config, (cfg) => {
    let src = cfg.modResults.contents
    if (cfg.modResults.language !== 'kt') throw new Error('with-new-intent-url: MainActivity must be Kotlin')
    if (src.includes(MARK)) return cfg
    if (!src.includes('import android.content.Intent')) {
      src = src.replace(/^(package [^\n]+\n)/, '$1\nimport android.content.Intent\n')
    }
    const anchor = '  override fun getMainComponentName()'
    if (!src.includes(anchor)) throw new Error('with-new-intent-url: getMainComponentName not found in MainActivity')
    src = src.replace(
      anchor,
      `  ${MARK}
  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
  }

${anchor}`,
    )
    cfg.modResults.contents = src
    return cfg
  })
}
