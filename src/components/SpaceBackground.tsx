import { Canvas } from '@shopify/react-native-skia'
import { StyleSheet } from 'react-native'

import Starfield from '@/components/Starfield'

export interface SpaceBackgroundProps {
  width: number
  height: number
  seed?: number
}

// Standalone Canvas wrapper around Starfield, for screens that render no other Skia content (e.g.
// the title screen). /game does NOT use this: it composes Starfield directly inside GameBoard's
// own Canvas instead, since two simultaneous Skia loaders (SkiaGate at the time) crashed on web (see
// Starfield.tsx's own comment).
export default function SpaceBackground({ width, height, seed }: SpaceBackgroundProps) {
  return (
    <Canvas style={styles.fill} pointerEvents='none'>
      <Starfield width={width} height={height} seed={seed} />
    </Canvas>
  )
}

const styles = StyleSheet.create({
  fill: { bottom: 0, left: 0, position: 'absolute', right: 0, top: 0 }
})
