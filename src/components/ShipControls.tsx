import { StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import type { ControlAction, Player } from '@/engine/types'

interface Props {
  player: Player
  color: string
  onHeldChange: (player: Player, action: ControlAction, active: boolean) => void
  // P1's cluster hugs the physical bottom edge, P2's the top — see shipHomePosition in
  // ships.ts. Buttons stay ship-relative (rotate-CW/CCW, thrust) regardless, so this flip is
  // purely about which edge each player's thumbs land near.
  edge: 'top' | 'bottom'
}

interface ControlButtonProps {
  action: ControlAction
  glyph: string
  color: string
  onHeldChange: Props['onHeldChange']
  player: Player
  extraStyle?: object
}

// Plain View + the native Responder System, not Pressable. While chasing a web crash ("Failed to
// set an indexed property [0] on CSSStyleDeclaration") that turned out to be caused by mounting two
// simultaneous SkiaGate/WithSkiaWeb instances on one screen (see Starfield.tsx), Pressable was an
// early suspect and got swapped out for this lower-level responder-prop approach, which was
// confirmed working in that same debugging session. Once the real cause (two Skia instances) was
// fixed at the source, Pressable was never re-tested here — it may well have been fine all along.
// Left as responder props since they're confirmed working; revisit Pressable only if there's a
// concrete reason to (e.g. wanting its hover/focus states).
function ControlButton({ action, glyph, color, onHeldChange, player, extraStyle }: ControlButtonProps) {
  return (
    <View style={[styles.button, extraStyle, { borderColor: color }]} onStartShouldSetResponder={() => true} onResponderGrant={() => onHeldChange(player, action, true)} onResponderRelease={() => onHeldChange(player, action, false)} onResponderTerminate={() => onHeldChange(player, action, false)}>
      <Text style={styles.glyph}>{glyph}</Text>
    </View>
  )
}

// Four held buttons per player (rotate-CCW, thrust, fire, rotate-CW) — held-state feeds the
// physics tick via onHeldChange -> useAsteroidsGameState's setHeld; never triggers a React
// re-render on press. Only the physics tick's own setState does that, at 60fps.
export default function ShipControls({ player, color, onHeldChange, edge }: Props) {
  const { top } = useSafeAreaInsets()
  return (
    <View style={[styles.row, edge === 'top' ? { top: top + 12 } : styles.bottom]} pointerEvents='box-none'>
      <ControlButton action='rotateCCW' glyph='↺' color={color} onHeldChange={onHeldChange} player={player} />
      <ControlButton action='thrust' glyph='▲' color={color} onHeldChange={onHeldChange} player={player} extraStyle={styles.thrust} />
      <ControlButton action='fire' glyph='●' color={color} onHeldChange={onHeldChange} player={player} extraStyle={styles.fire} />
      <ControlButton action='rotateCW' glyph='↻' color={color} onHeldChange={onHeldChange} player={player} />
    </View>
  )
}

const BUTTON_SIZE = 56

const styles = StyleSheet.create({
  bottom: { bottom: 12 },
  button: {
    alignItems: 'center',
    backgroundColor: 'rgba(10,14,24,0.55)',
    borderRadius: BUTTON_SIZE / 2,
    borderWidth: 2,
    height: BUTTON_SIZE,
    justifyContent: 'center',
    width: BUTTON_SIZE
  },
  fire: { marginHorizontal: 4 },
  glyph: { color: '#fff', fontSize: 22 },
  row: { flexDirection: 'row', gap: 12, justifyContent: 'center', paddingHorizontal: 16, position: 'absolute' },
  thrust: { marginHorizontal: 4 }
})
