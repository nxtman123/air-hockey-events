import { createUseSharedStoreState } from '@telemetryos/sdk/react'

/**
 * Event broadcast by the Air Hockey game on the shared `air-hockey` namespace
 * (key `event`). This overlay app subscribes to it, and the Settings test panel
 * writes to it. The shape must match the game's broadcaster exactly.
 */
export type GameEvent = {
  type: 'goal' | 'win'
  team: 'red' | 'blue' // scorer (goal) / winner (win)
  red: number
  blue: number
  seq: number // monotonic — guarantees subscribers re-fire on repeats
  at: number // Date.now()
}

// Shared, account-wide channel — same namespace + key the game broadcasts on.
export const useGameEventStoreState = createUseSharedStoreState<GameEvent | null>(
  'event',
  null,
  'air-hockey',
)
