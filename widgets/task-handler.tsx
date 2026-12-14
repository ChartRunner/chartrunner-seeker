import type { WidgetTaskHandlerProps } from 'react-native-android-widget'
import { PulseWidget, WIDGET_NAME } from './PulseWidget'
import { RUNNER_WIDGET, RunnerWidget } from './RunnerWidget'
import { STREAK_WIDGET, StreakWidget } from './StreakWidget'
import { runnerProps, streakProps, widgetProps } from './update'

/**
 * Runs headless when Android asks a widget to draw: on add, on resize, and every 30 minutes
 * (updatePeriodMillis in app.json, Android's minimum). Pulse draws the stored prices first, then a fresh read.
 */
export async function widgetTaskHandler({ widgetInfo, widgetAction, renderWidget }: WidgetTaskHandlerProps) {
  if (widgetAction === 'WIDGET_DELETED' || widgetAction === 'WIDGET_CLICK') return
  switch (widgetInfo.widgetName) {
    case WIDGET_NAME:
      renderWidget(<PulseWidget {...await widgetProps(false)} />)
      renderWidget(<PulseWidget {...await widgetProps(true)} />)
      return
    case STREAK_WIDGET:
      renderWidget(<StreakWidget {...await streakProps()} />)
      return
    case RUNNER_WIDGET:
      renderWidget(<RunnerWidget {...await runnerProps()} />)
      return
  }
}
