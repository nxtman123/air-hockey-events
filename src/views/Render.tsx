/**
 * Render view — a TRANSPARENT full-screen overlay.
 *
 * Normally nothing is drawn (the app is see-through so it can sit over other
 * content on the screen). It subscribes to the shared `air-hockey` event channel
 * the game broadcasts on; when a goal/win arrives, it plays a one-shot full-screen
 * celebration (white angled wipe + team-colored "<TEAM> SCORES/WINS" sweep), then
 * returns to transparent.
 *
 * Display-only overlay (see skill: design/signage). We use a pixel-space canvas
 * sized to the viewport rather than rem/UI-scale, since this is a canvas animation.
 */

import { useEffect, useRef } from 'react'
import { createEventOverlay, type EventOverlay } from '../overlay/eventOverlay'
import { useGameEventStoreState } from '../hooks/store'
import './Render.css'

export function Render() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<EventOverlay | undefined>(undefined)

  const initializedRef = useRef(false)
  const lastSeqRef = useRef<number>(-1)
  const mountAtRef = useRef(Date.now())

  const [isLoading, event] = useGameEventStoreState()

  // Create the overlay once; keep the canvas sized to the viewport.
  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return

    const overlay = createEventOverlay(canvas)
    overlayRef.current = overlay
    const ro = new ResizeObserver(() => overlay.resize())
    ro.observe(wrap)

    return () => {
      ro.disconnect()
      overlay.destroy()
      overlayRef.current = undefined
    }
  }, [])

  // Play only NEW events — never replay a stale event that was already in the
  // store at mount (the shared store persists the last value).
  useEffect(() => {
    if (isLoading) return
    if (!initializedRef.current) {
      // baseline off whatever is already there; don't celebrate it on load
      initializedRef.current = true
      lastSeqRef.current = event?.seq ?? -1
      return
    }
    if (event && event.seq !== lastSeqRef.current) {
      lastSeqRef.current = event.seq
      // safety net against a stale value slipping past the baseline (assumes
      // roughly synced clocks across devices; the test panel is same-clock)
      if (event.at >= mountAtRef.current - 3000) overlayRef.current?.play(event)
    }
  }, [isLoading, event])

  return (
    <div className="render render--overlay" ref={wrapRef}>
      <canvas ref={canvasRef} className="event-overlay-canvas" />
    </div>
  )
}
