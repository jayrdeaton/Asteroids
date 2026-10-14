import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { StyleSheet } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { MD3DarkTheme, PaperProvider } from 'react-native-paper'
import { SafeAreaProvider } from 'react-native-safe-area-context'

// Minimal provider stack for the first playable vertical slice — a fixed dark theme, no persisted
// appearance/haptics/sound settings yet. LightCycles' own _layout.tsx (Feedback/Theme/
// GameSettingsProvider/GameStatsProvider/ProfilesProvider/AccelerometerOrientationProvider/
// ToastProvider) is the fleet-standard target to grow into once lobby/settings/achievements land.
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <PaperProvider theme={MD3DarkTheme}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#000' } }} />
          <StatusBar style='light' />
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 }
})
