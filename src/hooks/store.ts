/**
 * Store hooks shared between Settings and Render.
 *
 * Before planning OR adding a new hook, invoke
 * `skill(name: "settings", reference: "store-sync")` — it covers the full set
 * of scope factories (instance / application / device / shared / dynamic
 * namespace), debounce guidance per input type, and data-organization
 * patterns. Do not infer the API from this file alone.
 *
 * This file is split into two sections:
 *   - Appearance — template defaults already wired into Render + Settings.
 *     Keep them unless the app has a reason to drop the control.
 *   - App-specific — add your hooks here.
 */

import { createUseInstanceStoreState } from '@telemetryos/sdk/react'

// ── Appearance (common to all apps) ─────────────────────────────────────────

/** Controls rem scaling via useUiScaleToSetRem(). Range: 1-3. */
export const useUiScaleStoreState = createUseInstanceStoreState<number>('ui-scale', 1)

// ── App-specific ────────────────────────────────────────────────────────────

export const useSubtitleStoreState = createUseInstanceStoreState<string>(
  'subtitle',
  'Change this line in settings ⚙️ ↗️',
)

// Add your app's store hooks here. Example:
//
//   export const useCityIdStoreState = createUseInstanceStoreState<number | null>('city-id', null)
//   export const useUnitsStoreState = createUseInstanceStoreState<'imperial' | 'metric'>('units', 'metric')
