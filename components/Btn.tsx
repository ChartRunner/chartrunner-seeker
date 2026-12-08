import { Pressable, StyleSheet, Text } from 'react-native'
import { C } from '../constants/theme'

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
      <Text style={[st.text, ghost && { color: C.type }]}>{label}</Text>
    </Pressable>
  )
}

const st = StyleSheet.create({
  btn: {
    backgroundColor: C.signal,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: 'center',
    flexGrow: 1,
  },
  ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.border },
  text: { color: C.ground, fontWeight: 'bold', fontSize: 15 },
})
