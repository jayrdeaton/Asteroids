import { useSettledWindowDimensions } from '@tastic/core'
import { SkiaGate } from '@tastic/hud/skia-gate'
import { router, useLocalSearchParams } from 'expo-router'
import { useMemo } from 'react'
import { StyleSheet, View } from 'react-native'
import { Button, Text } from 'react-native-paper'

import ShipControls from '@/components/ShipControls'
import type { GameMode, MatchOutcome } from '@/engine/types'
import { useAsteroidsGameState } from '@/hooks/useAsteroidsGameState'

// Only one SkiaGate/WithSkiaWeb instance for this whole screen — GameBoard composes the starfield
// directly inside its own Canvas (see GameBoard.tsx / Starfield.tsx). Two simultaneous instances
// crash on web.
const getGameBoard = () => import('@/components/GameBoard')

const COLORS = { 1: '#4fd1ff', 2: '#ff6b6b' }

function parseMode(value: string | string[] | undefined): GameMode {
  return value === 'cooperative' ? 'cooperative' : 'competitive'
}

export default function Game() {
  const { mode: modeParam } = useLocalSearchParams<{ mode?: string }>()
  const mode = useMemo(() => parseMode(modeParam), [modeParam])
  const { width, height } = useSettledWindowDimensions()

  const { state, setHeld, restart } = useAsteroidsGameState(mode, width, height, COLORS)

  return (
    <View style={styles.fill}>
      <SkiaGate getComponent={getGameBoard} componentProps={{ state, width, height, seed: 2 }} />

      <View style={styles.hud} pointerEvents='none'>
        {mode === 'competitive' ? (
          <>
            <Text style={[styles.hudText, { color: COLORS[2] }]}>P2 lives: {state.ships[2].lives}</Text>
            <Text style={styles.hudText}>{mode}</Text>
            <Text style={[styles.hudText, { color: COLORS[1] }]}>P1 lives: {state.ships[1].lives}</Text>
          </>
        ) : (
          <>
            <Text style={styles.hudText}>Wave {state.wave}</Text>
            <Text style={styles.hudText}>Score {state.score}</Text>
            <Text style={styles.hudText}>Lives {state.sharedLives}</Text>
          </>
        )}
      </View>

      <ShipControls player={2} color={COLORS[2]} edge='top' onHeldChange={setHeld} />
      <ShipControls player={1} color={COLORS[1]} edge='bottom' onHeldChange={setHeld} />

      {state.phase === 'roundOver' && (
        <View style={styles.overlay}>
          <Text variant='headlineMedium' style={styles.overlayText}>
            {outcomeLabel(state.outcome, mode)}
          </Text>
          <View style={styles.overlayButtons}>
            <Button mode='contained' onPress={restart}>
              Play again
            </Button>
            <Button mode='outlined' textColor='#fff' onPress={() => router.replace('/')}>
              Title
            </Button>
          </View>
        </View>
      )}
    </View>
  )
}

function outcomeLabel(outcome: MatchOutcome, mode: GameMode): string {
  if (!outcome) return ''
  if (outcome.type === 'draw') return 'Draw!'
  if (outcome.type === 'win') return `Player ${outcome.winner} wins!`
  return mode === 'cooperative' ? 'Game over' : ''
}

const styles = StyleSheet.create({
  fill: { backgroundColor: '#070d18', flex: 1 },
  hud: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', left: 0, paddingHorizontal: 16, paddingTop: 60, position: 'absolute', right: 0, top: 0 },
  hudText: { color: '#fff' },
  overlay: { alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.7)', bottom: 0, gap: 16, justifyContent: 'center', left: 0, position: 'absolute', right: 0, top: 0 },
  overlayButtons: { flexDirection: 'row', gap: 12 },
  overlayText: { color: '#fff' }
})
