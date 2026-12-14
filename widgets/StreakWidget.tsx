'use no memo'
import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget'
import { C, F } from '../constants/theme'
import { badgeSvg } from './badge'
import type { StreakView } from './streakView'

export const STREAK_WIDGET = 'Streak'

const OPEN = 'chartrunner-seeker://open?src=widget'

/** 4 × 1 Daily Run streak with the $CHART column, the Store app's Streak widget (chartrunner-v2 PR #585). */
export function StreakWidget({ v }: { v: StreakView }) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: OPEN }}
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: C.ground,
        borderRadius: 0,
        padding: 12,
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <FlexWidget style={{ flex: 1, flexDirection: 'column' }}>
        <FlexWidget style={{ flexDirection: 'row', alignItems: 'center' }}>
          <SvgWidget svg={badgeSvg(C.signal, 2)} style={{ width: 18, height: 10, marginRight: 6 }} />
          <TextWidget
            text="DAILY RUN STREAK"
            style={{ fontSize: 11, color: C.signal, letterSpacing: 0.1, fontFamily: F.monoMedium }}
          />
        </FlexWidget>
        <TextWidget
          text={v.days === '–' ? '–' : `🔥 ${v.days}`}
          style={{ fontSize: 18, fontFamily: F.sansSemi, color: C.type, marginTop: 4 }}
        />
        <FlexWidget style={{ flexDirection: 'row' }}>
          <TextWidget text={v.line} style={{ fontSize: 11, color: C.muted }} maxLines={1} />
          {v.bonus ? <TextWidget text={` · ${v.bonus}`} style={{ fontSize: 11, color: C.coin }} maxLines={1} /> : null}
        </FlexWidget>
      </FlexWidget>
      <FlexWidget style={{ flexDirection: 'column', alignItems: 'flex-end', marginLeft: 8 }}>
        <TextWidget text={v.chart} style={{ fontSize: 22, color: C.coin, fontFamily: F.monoSemi }} />
        <TextWidget text={v.chartLabel} style={{ fontSize: 10, color: C.muted, textAlign: 'right' }} maxLines={2} />
      </FlexWidget>
    </FlexWidget>
  )
}
