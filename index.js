import './polyfill'
import { registerWidgetTaskHandler } from 'react-native-android-widget'
import { widgetTaskHandler } from './widgets/task-handler'
import 'expo-router/entry'

registerWidgetTaskHandler(widgetTaskHandler)
