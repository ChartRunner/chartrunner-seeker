'use no memo'
import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget'
import { sparkPath } from '../components/Sparkline'
import { C, F } from '../constants/theme'
import { fmtAsOf, fmtPct, fmtPrice } from '../lib/format'
import type { PulseItem } from '../shared/types'
import { badgeSvg } from './badge'

export const WIDGET_NAME = 'Pulse'

export interface PulseWidgetProps {
  items: PulseItem[]
  /** When our server read CoinGecko; null when the widget has never loaded data. */
  readAt: number | null
  streakDays: number
  error?: string | null
}

function sparkSvg(values: number[], up: boolean): string {
  const d = sparkPath(values.slice(-48), 120, 30)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="30" viewBox="0 0 120 30"><path d="${d}" fill="none" stroke="${up ? C.up : C.down}" stroke-width="2"/></svg>`
}

function Row({ item }: { item: PulseItem }) {
  const up = (item.change24h ?? 0) >= 0
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: 'chartrunner-seeker://open?src=widget' }}
      style={{ flexDirection: 'row', alignItems: 'center', width: 'match_parent', paddingVertical: 2 }}
    >
      <TextWidget text={item.symbol} style={{ fontSize: 15, fontWeight: 'bold', color: C.type, width: 48 }} />
      {item.spark.length > 1 ? <SvgWidget svg={sparkSvg(item.spark, up)} style={{ width: 90, height: 24 }} /> : null}
      <FlexWidget style={{ flex: 1, alignItems: 'flex-end' }}>
        <TextWidget text={fmtPrice(item.price)} style={{ fontSize: 14, color: C.type }} />
        <TextWidget text={fmtPct(item.change24h)} style={{ fontSize: 11, color: up ? C.up : C.down }} />
      </FlexWidget>
    </FlexWidget>
  )
}

export function PulseWidget({ items, readAt, streakDays, error }: PulseWidgetProps) {
  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: C.ground,
        borderRadius: 0,
        padding: 12,
        flexDirection: 'column',
      }}
    >
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', alignItems: 'center' }}>
        <SvgWidget svg={badgeSvg(C.signal, 2)} style={{ width: 18, height: 10, marginRight: 6 }} />
        <TextWidget
          text="CHARTRUNNER"
          style={{ fontSize: 11, color: C.signal, letterSpacing: 0.1, fontFamily: F.monoMedium }}
        />
        <FlexWidget style={{ flex: 1 }} />
        <TextWidget text={streakDays > 0 ? `🔥 ${streakDays}` : ''} style={{ fontSize: 12, color: C.coin }} />
      </FlexWidget>
      {items.length === 0 ? (
        <TextWidget
          text={error ? `Market data unavailable` : 'Loading…'}
          style={{ fontSize: 13, color: C.muted, marginTop: 8 }}
        />
      ) : (
        items.map((i) => <Row key={i.id} item={i} />)
      )}
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', alignItems: 'center', marginTop: 4 }}>
        <TextWidget
          text={readAt ? `Data provided by CoinGecko · ${fmtAsOf(readAt)}` : 'Data provided by CoinGecko'}
          style={{ fontSize: 10, color: C.dim }}
        />
        <FlexWidget style={{ flex: 1 }} />
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: 'chartrunner-seeker://open?src=widget' }}
          // Fixed height with centred text: with vertical padding the label was cut at the bottom ("RIIN", emulator 09.12.).
          style={{
            backgroundColor: C.signal,
            borderRadius: 0,
            paddingHorizontal: 14,
            height: 30,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <TextWidget text="RUN ›" style={{ fontSize: 13, fontWeight: 'bold', color: C.ground }} />
        </FlexWidget>
      </FlexWidget>
    </FlexWidget>
  )
}
