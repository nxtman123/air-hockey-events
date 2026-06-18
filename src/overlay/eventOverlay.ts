/**
 * Full-screen event overlay animation.
 *
 * Idle = fully transparent (nothing drawn, no rAF running). When play(event) is
 * called it runs a one-shot ~2.4s celebration on the canvas, then clears back to
 * transparent so the app keeps letting underlying content show through.
 *
 * Look (matches the Air Hockey game's zoom/streak style):
 *   1. WIPE-IN  — a WHITE panel with an angled (slanted) leading edge wipes across
 *                 left→right, with a thin team-colored accent stripe on the edge.
 *   2. HOLD     — full-white background; big team-colored "<TEAM> SCORES/WINS" text.
 *   3. WIPE-OUT — the white recedes behind a slanted trailing edge; the text streaks
 *                 off with motion-blur echoes.
 */

import type { GameEvent } from '../hooks/store'

const DURATION = 5000
const IN_END = 0.3
const HOLD_END = 0.62
const RED = '#e23b3b'
const BLUE = '#2f6bff'

// A win holds longer by flashing — alternating white-bg/color-text ↔ color-bg/white-text.
// Odd segments are inverted; an odd segment count ends on white so the wipe-out still
// recedes from a white screen like the goal animation does.
const WIN_FLASH_SEGMENTS = 7 // odd, so the hold starts/ends on white; +1 overlap flash each side → 4 inverted flashes total
const WIN_FLASH_SEG_MS = 280 // ms per fill segment
// Overlap into the wipe-in/out is measured in WHOLE flash segments so the window
// edges land exactly on segment boundaries — that keeps the overlap flashes full,
// never sliced off mid-flash.
const WIN_FLASH_OVERLAP_SEGS = 1

interface Timing {
  duration: number
  inEnd: number // fraction of duration
  holdEnd: number // fraction of duration
  flashes: number // 0 = no flashing (goal)
}

function timingFor(type: GameEvent['type']): Timing {
  if (type !== 'win') {
    return { duration: DURATION, inEnd: IN_END, holdEnd: HOLD_END, flashes: 0 }
  }
  // Keep the goal's in/out durations; replace the hold with the flash sequence.
  const inMs = DURATION * IN_END // 720
  const outMs = DURATION * (1 - HOLD_END) // 912
  const holdMs = WIN_FLASH_SEGMENTS * WIN_FLASH_SEG_MS // 1400
  const duration = inMs + holdMs + outMs
  return {
    duration,
    inEnd: inMs / duration,
    holdEnd: (inMs + holdMs) / duration,
    flashes: WIN_FLASH_SEGMENTS,
  }
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t))
const easeInExpo = (t: number) => (t <= 0 ? 0 : Math.pow(2, 10 * (t - 1)))

export interface EventOverlay {
  play(e: GameEvent): void
  resize(): void
  destroy(): void
}

export function createEventOverlay(canvas: HTMLCanvasElement): EventOverlay {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas context unavailable')
  const c = ctx

  let W = 1
  let H = 1

  function resize() {
    const dpr = window.devicePixelRatio || 1
    W = canvas.clientWidth || 1
    H = canvas.clientHeight || 1
    canvas.width = Math.max(1, Math.round(W * dpr))
    canvas.height = Math.max(1, Math.round(H * dpr))
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  resize()

  let raf = 0
  let startMs = 0
  let active: GameEvent | null = null
  let activeTiming: Timing = timingFor('goal')

  function play(e: GameEvent) {
    active = e
    activeTiming = timingFor(e.type)
    startMs = performance.now()
    if (!raf) raf = requestAnimationFrame(frame)
  }

  function frame(now: number) {
    c.clearRect(0, 0, W, H)
    if (!active) {
      raf = 0
      return
    }
    const t = (now - startMs) / activeTiming.duration
    if (t >= 1) {
      active = null // animation done → leave canvas cleared (transparent)
      raf = 0
      return
    }
    drawFrame(active, t, activeTiming)
    raf = requestAnimationFrame(frame)
  }

  // ── angled wipe panel (the "flash") ──────────────────────────────────────
  function fillLeftOfEdge(edgeX: number, slant: number, fill: string) {
    const topX = edgeX + slant / 2
    const botX = edgeX - slant / 2
    c.fillStyle = fill
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(topX, 0)
    c.lineTo(botX, H)
    c.lineTo(0, H)
    c.closePath()
    c.fill()
  }

  function fillRightOfEdge(edgeX: number, slant: number, fill: string) {
    const topX = edgeX + slant / 2
    const botX = edgeX - slant / 2
    c.fillStyle = fill
    c.beginPath()
    c.moveTo(topX, 0)
    c.lineTo(W, 0)
    c.lineTo(W, H)
    c.lineTo(botX, H)
    c.closePath()
    c.fill()
  }

  function drawAccentEdge(edgeX: number, slant: number, color: string) {
    c.save()
    c.strokeStyle = color
    c.lineWidth = Math.max(4, H * 0.014)
    c.shadowColor = color
    c.shadowBlur = H * 0.02
    c.beginPath()
    c.moveTo(edgeX + slant / 2, 0)
    c.lineTo(edgeX - slant / 2, H)
    c.stroke()
    c.restore()
  }

  // ── team-colored text sweeping across ────────────────────────────────────
  function drawSweepText(label: string, fill: string, shadow: string, t: number) {
    // Wrap to one word per line on portrait (narrow) screens so the text stays
    // big without overflowing; single line on landscape.
    const lines = H > W ? label.split(' ') : [label]

    // Size to fit BOTH the widest line (to ~84% width) and the total stack height.
    c.font = `800 100px 'Orbitron', sans-serif`
    let maxLineW = 1
    for (const ln of lines) maxLineW = Math.max(maxLineW, c.measureText(ln).width)
    const fsWidth = (100 * (W * 0.84)) / maxLineW
    const fsHeight = (H * 0.5) / (lines.length * 1.08)
    const fs = clamp(Math.min(fsWidth, fsHeight), H * 0.05, H * 0.32)
    c.font = `800 ${fs}px 'Orbitron', sans-serif`
    const lineH = fs * 1.05

    const tIn = clamp((t - 0.08) / 0.24, 0, 1)
    const eIn = easeOutExpo(tIn)
    const eOut = easeInExpo(clamp((t - HOLD_END) / (1 - HOLD_END), 0, 1))
    const slideX = (1 - eIn) * (-W * 0.5) + eOut * (W * 0.95) // in from left → center → out right
    const speed = 1 - eIn + eOut
    const stretchX = 1 + speed * 1.2 // motion-blur stretch along travel
    const alpha = Math.min(1, tIn * 1.6) * (1 - eOut)
    if (alpha <= 0.01) return

    const drawBlock = () => {
      const startY = -((lines.length - 1) * lineH) / 2
      for (let i = 0; i < lines.length; i++) c.fillText(lines[i], 0, startY + i * lineH)
    }

    c.save()
    c.translate(W / 2, H / 2)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    // motion-blur echoes trailing behind the +x travel
    if (speed > 0.05) {
      for (let g = 3; g >= 1; g--) {
        c.save()
        c.globalAlpha = alpha * 0.12 * (1 - (g - 1) / 3)
        c.translate(slideX - speed * W * 0.06 * g, 0)
        c.scale(stretchX, 1)
        c.fillStyle = fill
        drawBlock()
        c.restore()
      }
    }
    c.save()
    c.globalAlpha = alpha
    c.translate(slideX, 0)
    c.scale(stretchX, 1)
    c.shadowColor = shadow
    c.shadowBlur = Math.min(W, H) * 0.02
    c.fillStyle = fill
    drawBlock()
    c.restore()
    c.restore()
  }

  function drawFrame(e: GameEvent, t: number, timing: Timing) {
    const { inEnd, holdEnd, flashes } = timing
    const color = e.team === 'red' ? RED : BLUE
    const label = `${e.team === 'red' ? 'RED' : 'BLUE'} ${e.type === 'win' ? 'WINS!' : 'SCORES!'}`
    const slant = H * 0.22

    // Win flash state, anchored on a 280ms grid over the hold. The window extends a
    // whole number of segments past the hold on each side so the leading edge of the
    // wipe-in and the trailing edge of the wipe-out carry the flash color too —
    // segment -1 (overlap into wipe-in) and segment `flashes` (overlap into wipe-out)
    // both land on an odd index → inverted, bridging the slides and the flashing.
    const ov = flashes > 0 ? (WIN_FLASH_OVERLAP_SEGS * WIN_FLASH_SEG_MS) / timing.duration : 0
    const flashOn = flashes > 0 && t >= inEnd - ov && t < holdEnd + ov
    const seg = flashOn ? Math.floor(((t - inEnd) / (holdEnd - inEnd)) * flashes) : 0
    const inverted = flashOn && seg % 2 !== 0 // (-1 % 2 === -1, so overlap segments count too)

    const fill = inverted ? color : '#ffffff'
    // Text flips to white while the screen is the inverted team color.
    const textFill = inverted ? '#ffffff' : color
    const textShadow = color

    if (t < inEnd) {
      const q = easeOutExpo(clamp(t / inEnd, 0, 1))
      const edgeX = lerp(-slant, W + slant, q)
      fillLeftOfEdge(edgeX, slant, fill)
      drawAccentEdge(edgeX, slant, color)
    } else if (t < holdEnd) {
      c.fillStyle = fill
      c.fillRect(0, 0, W, H)
    } else {
      const q = easeInExpo(clamp((t - holdEnd) / (1 - holdEnd), 0, 1))
      const edgeX = lerp(-slant, W + slant, q)
      fillRightOfEdge(edgeX, slant, fill)
      drawAccentEdge(edgeX, slant, color)
    }

    drawSweepText(label, textFill, textShadow, t)
  }

  return {
    play,
    resize,
    destroy() {
      cancelAnimationFrame(raf)
      raf = 0
      active = null
      c.clearRect(0, 0, W, H)
    },
  }
}
