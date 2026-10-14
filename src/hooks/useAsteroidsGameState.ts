import { useGameLoop } from '@tastic/core'
import { useEffect, useRef, useState } from 'react'

import { createInitialState } from '@/engine/createInitialState'
import { tickGame } from '@/engine/tick'
import type { AsteroidsGameState, ControlAction, GameMode, HeldControls, Player } from '@/engine/types'

function emptyHeld(): HeldControls {
  return { 1: new Set<ControlAction>(), 2: new Set<ControlAction>() }
}

// Single owner of the physics loop for a match. Held-button input never needs a loop of its own —
// ShipControls mutates `held.current` directly via setHeld, and this hook's one useGameLoop call
// reads it synchronously each frame inside tickGame.
export function useAsteroidsGameState(mode: GameMode, boardWidth: number, boardHeight: number, colors: Record<Player, string>) {
  const [state, setState] = useState<AsteroidsGameState>(() => createInitialState(mode, boardWidth, boardHeight, colors))
  const held = useRef<HeldControls>(emptyHeld())

  // useWindowDimensions() can report 0x0 on the very first render (before layout settles), and the
  // lazy useState initializer above only ever runs once — so a game mounted at that instant would
  // permanently freeze every entity at boardWidth/Height 0 (confirmed directly: every ship/asteroid
  // stuck at position {0,0}) even though width/height themselves go on to report correctly on
  // later renders. Re-initialize exactly once, the first time we see real (nonzero) dimensions.
  const gotRealDimensions = useRef(boardWidth > 0 && boardHeight > 0)
  useEffect(() => {
    if (gotRealDimensions.current) return
    if (boardWidth <= 0 || boardHeight <= 0) return
    gotRealDimensions.current = true
    // One-time, guarded correction (never repeats — gotRealDimensions latches true above) for
    // dimensions that were unknown at mount, not a general "reset on prop change" effect; restart()
    // below is the real, intentional reset path.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(createInitialState(mode, boardWidth, boardHeight, colors))
    // mode/colors deliberately excluded — this effect only ever reacts to the 0x0-at-mount case,
    // never to a later mode/colors change (those don't need a mid-match reinit).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardWidth, boardHeight])

  useGameLoop((dt) => setState((s) => tickGame(s, held.current, dt)), { enabled: state.phase === 'playing' })

  function setHeld(player: Player, action: ControlAction, active: boolean) {
    if (active) held.current[player].add(action)
    else held.current[player].delete(action)
  }

  function restart() {
    held.current = emptyHeld()
    setState(createInitialState(mode, boardWidth, boardHeight, colors))
  }

  return { state, setHeld, restart }
}
