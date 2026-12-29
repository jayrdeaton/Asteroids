import { DarkTheme, Stack, ThemeProvider } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useMemo } from 'react'
import { StyleSheet } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { MD3DarkTheme, PaperProvider } from 'react-native-paper'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { WindowSafeArea } from '@/components/WindowSafeArea'

const SCREEN_BACKGROUND = '#000'

// Minimal provider stack for the first playable vertical slice — a fixed dark theme, no persisted
// appearance/haptics/sound settings yet. LightCycles' own _layout.tsx (Feedback/Theme/
// GameSettingsProvider/GameStatsProvider/ProfilesProvider/AccelerometerOrientationProvider/
// ToastProvider) is the fleet-standard target to grow into once lobby/settings/achievements land.
//
// expo-router hands React Navigation no theme, so it used DefaultTheme, and native-stack paints that
// theme's background (a light grey) on the layer around every screen: on iOS it showed in a sliding
// screen's rounded corners on every push and pop. So the stack gets the dark navigation theme with the
// screens' own background. Built as the stack renders, never at import, where a test may stand in for
// expo-router without its themes.
export default function RootLayout() {
  const navigationTheme = useMemo(() => ({ ...DarkTheme, colors: { ...DarkTheme.colors, background: SCREEN_BACKGROUND } }), [])

  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <WindowSafeArea>
          <PaperProvider theme={MD3DarkTheme}>
            <ThemeProvider value={navigationTheme}>
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: SCREEN_BACKGROUND } }} />
            </ThemeProvider>
            <StatusBar style='light' />
          </PaperProvider>
        </WindowSafeArea>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 }
})
