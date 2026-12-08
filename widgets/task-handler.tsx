import type { WidgetTaskHandlerProps } from 'react-native-android-widget'
import { PulseWidget, WIDGET_NAME } from './PulseWidget'
import { widgetProps } from './update'

/**
 * Runs headless when Android asks the widget to draw: on add, on resize, and every 30 minutes
 * (updatePeriodMillis in app.json, Android's minimum). Draws the stored prices first, then a fresh read.
 */
export async function widgetTaskHandler({ widgetInfo, widgetAction, renderWidget }: WidgetTaskHandlerProps) {
  if (widgetInfo.widgetName !== WIDGET_NAME) return
  if (widgetAction === 'WIDGET_DELETED' || widgetAction === 'WIDGET_CLICK') return
  renderWidget(<PulseWidget {...await widgetProps(false)} />)
  renderWidget(<PulseWidget {...await widgetProps(true)} />)
}
