/**
 * Settings view — configuration UI rendered inside the Studio admin portal.
 *
 * Before planning OR editing this view, invoke `skill(name: "settings")` — it
 * is the source of truth for every Settings component, debounce conventions,
 * and section / accordion patterns. Do not infer component names or APIs from
 * this file's imports; the full list lives in the skill.
 *
 * Before planning OR adding a new store hook, invoke
 * `skill(name: "settings", reference: "store-sync")` — it covers store scopes,
 * debounce, and dynamic namespaces.
 *
 * What this file already wires (template default):
 *   - Content    section — app-specific controls go here.
 *   - Appearance section — UI scale only. Keep it intact unless the app has
 *     a reason not to expose it.
 */

import {
  SettingsContainer,
  SettingsField,
  SettingsHint,
  SettingsInputFrame,
  SettingsLabel,
  SettingsSection,
  SettingsSliderFrame,
} from '@telemetryos/sdk/react'
import {
  useUiScaleStoreState,
  useSubtitleStoreState,
} from '../hooks/store'
import './Settings.css'

export function Settings() {
  const [isLoadingScale, uiScale, setUiScale] = useUiScaleStoreState(5)
  const [isLoadingSubtitle, subtitle, setSubtitle] = useSubtitleStoreState(250)

  const isLoading = isLoadingScale || isLoadingSubtitle

  return (
    <div className="settings">
      <SettingsContainer>
        {/* ── App-specific sections go here ─────────────────────────────── */}

        <SettingsSection title="Content">
          <SettingsField>
            <SettingsLabel>Subtitle Text</SettingsLabel>
            <SettingsInputFrame>
              <input
                type="text"
                placeholder="Enter a subtitle..."
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                disabled={isLoadingSubtitle}
              />
            </SettingsInputFrame>
            <SettingsHint>Displayed below the welcome title on the render view</SettingsHint>
          </SettingsField>
        </SettingsSection>

        {/* ── Appearance (common to all apps) ────────────────────────────── */}

        <SettingsSection title="Appearance">
          <SettingsField>
            <SettingsLabel>UI Scale</SettingsLabel>
            <SettingsSliderFrame>
              <input
                type="range"
                min={1}
                max={3}
                step={0.01}
                disabled={isLoading}
                value={uiScale}
                onChange={(e) => setUiScale(parseFloat(e.target.value))}
              />
              <span>{uiScale}x</span>
            </SettingsSliderFrame>
          </SettingsField>
        </SettingsSection>
      </SettingsContainer>
    </div>
  )
}
