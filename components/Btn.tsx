import { Pressable, StyleSheet, Text } from 'react-native'
import { C, F, RADIUS, track } from '../constants/theme'

export function Btn({
  label,
  onPress,
  ghost,
  disabled,
}: {
  label: string
  onPress: () => void
  ghost?: boolean
  disabled?: boolean
}) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [st.btn, ghost && st.ghost, (pressed || disabled) && { opacity: 0.6 }]}
    >
      <Text style={[st.text, ghost && { color: C.type }]}>{label.toUpperCase()}</Text>
    </Pressable>
  )
}

const st = StyleSheet.create({
  btn: {
    backgroundColor: C.signal,
    borderRadius: RADIUS,
    minHeight: 48,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 1,
  },
  ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.border },
  // Mono caps with the brand's +6 % tracking, as the v2 game buttons.
  text: { color: C.ink, fontFamily: F.monoSemi, fontSize: 13, letterSpacing: track(13) },
})
