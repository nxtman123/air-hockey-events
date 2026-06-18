/**
 * Settings view — a test harness for the overlay.
 *
 * Buttons here write fake goal/win events to the shared `air-hockey` channel
 * (the same one the game broadcasts on), so we can preview the render overlay
 * without running the actual game. See skill(name: "settings").
 */

import { useRef } from 'react'
import {
  SettingsButtonFrame,
  SettingsContainer,
  SettingsHint,
  SettingsSection,
} from '@telemetryos/sdk/react'
import { useGameEventStoreState, type GameEvent } from '../hooks/store'
import './Settings.css'

export function Settings() {
  const [isLoading, current, setEvent] = useGameEventStoreState()
  // local monotonic seq, seeded from the store and bumped per click (robust to store lag)
  const seqRef = useRef(0)

  const fire = (type: GameEvent['type'], team: GameEvent['team']) => {
    seqRef.current = Math.max(seqRef.current, current?.seq ?? 0) + 1
    const red = team === 'red' ? 1 : 0
    const blue = team === 'blue' ? 1 : 0
    setEvent({ type, team, red, blue, seq: seqRef.current, at: Date.now() })
  }

  return (
    <div className="settings">
      <SettingsContainer>
        <SettingsSection title="Test Events">
          <SettingsHint>
            Fire a test event onto the shared “air-hockey” channel — the same channel the Air
            Hockey game broadcasts on. Every render screen running this app plays the matching
            celebration.
          </SettingsHint>

          <div className="test-buttons">
            <SettingsButtonFrame>
              <button type="button" disabled={isLoading} onClick={() => fire('goal', 'red')}>
                🔴 Red Scores
              </button>
            </SettingsButtonFrame>
            <SettingsButtonFrame>
              <button type="button" disabled={isLoading} onClick={() => fire('goal', 'blue')}>
                🔵 Blue Scores
              </button>
            </SettingsButtonFrame>
          </div>
          <div className="test-buttons">
            <SettingsButtonFrame>
              <button type="button" disabled={isLoading} onClick={() => fire('win', 'red')}>
                🔴 Red Wins
              </button>
            </SettingsButtonFrame>
            <SettingsButtonFrame>
              <button type="button" disabled={isLoading} onClick={() => fire('win', 'blue')}>
                🔵 Blue Wins
              </button>
            </SettingsButtonFrame>
          </div>
        </SettingsSection>
      </SettingsContainer>
    </div>
  )
}
