'use no memo'
import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget'
import { C, F } from '../constants/theme'
import { badgeSvg } from './badge'

export const RUNNER_WIDGET = 'Runner'

/**
 * 1 × 1 quick start, the Store app's Runner widget (chartrunner-v2 PR #585): the runner on Signal green, a tap
 * counts the streak and opens the original ChartRunner, like RUN on the Pulse widget. With the Genesis skin
 * selected it stands on Genesis violet instead.
 */
export function RunnerWidget({ genesis }: { genesis: boolean }) {
  const bg = genesis ? C.genesis : C.signal
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: 'chartrunner-seeker://open?src=widget' }}
      accessibilityLabel="Start a run in ChartRunner"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: bg,
        borderRadius: 0,
        padding: 8,
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <SvgWidget svg={badgeSvg(C.ground, 4)} style={{ width: 36, height: 20 }} />
      <TextWidget
        text="RUN"
        style={{ fontSize: 12, color: C.ground, letterSpacing: 0.1, fontFamily: F.monoSemi, marginTop: 6 }}
      />
    </FlexWidget>
  )
}
