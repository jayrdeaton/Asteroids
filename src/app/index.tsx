import { useSettledWindowDimensions } from '@tastic/core'
import { router } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { Button, Text } from 'react-native-paper'

import SpaceBackgroundHost from '@/components/SpaceBackgroundHost'

export default function Index() {
  const { width, height } = useSettledWindowDimensions()
  return (
    <View style={styles.fill}>
      <SpaceBackgroundHost width={width} height={height} seed={1} />
      <View style={styles.content}>
        <Text variant='displayMedium' style={styles.title}>
          Asteroids
        </Text>
        <Text variant='bodyLarge' style={styles.subtitle}>
          Two-player, one device
        </Text>
        <Button mode='contained' style={styles.button} onPress={() => router.push({ pathname: '/game', params: { mode: 'competitive' } })}>
          Competitive
        </Button>
        <Button mode='contained' style={styles.button} onPress={() => router.push({ pathname: '/game', params: { mode: 'cooperative' } })}>
          Cooperative
        </Button>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  button: { width: 220 },
  content: { alignItems: 'center', flex: 1, gap: 16, justifyContent: 'center' },
  fill: { backgroundColor: '#070d18', flex: 1 },
  subtitle: { color: '#9aa4b8', marginBottom: 24 },
  title: { color: '#fff' }
})
