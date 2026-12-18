import { useCallback, useEffect, useSyncExternalStore, type MouseEvent as ReactMouseEvent } from 'react'

const ENABLED_KEY = 'hover-sound-enabled'

function readEnabled(): boolean {
    try {
        return localStorage.getItem(ENABLED_KEY) !== 'false'
    } catch {
        return true
    }
}

let enabled = readEnabled()
const listeners = new Set<() => void>()

function emit() {
    listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

export function setHoverSoundEnabled(value: boolean) {
    if (enabled === value) return
    enabled = value
    try {
        localStorage.setItem(ENABLED_KEY, String(value))
    } catch {
        // ignore
    }
    emit()
}

// --- shared audio plumbing -------------------------------------------------

let ctx: AudioContext | null = null
let unlockInstalled = false
let lastPlayed = 0

function getCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!ctx) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!Ctor) return null
        ctx = new Ctor()
    }
    return ctx
}

// Browsers keep audio suspended until a real gesture, so create/resume the
// context on the first click or keypress instead of waiting for a hover.
function installUnlock() {
    if (unlockInstalled || typeof window === 'undefined') return
    unlockInstalled = true

    const unlock = () => {
        const audio = getCtx()
        if (audio && audio.state === 'suspended') void audio.resume()
        window.removeEventListener('pointerdown', unlock)
        window.removeEventListener('keydown', unlock)
    }

    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
}

// Mechanical keyboard "tick": a short highpassed noise click with a tiny pitched body.
function playTick(audio: AudioContext) {
    const t0 = audio.currentTime

    const length = Math.max(1, Math.floor(audio.sampleRate * 0.028))
    const buffer = audio.createBuffer(1, length, audio.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1

    const src = audio.createBufferSource()
    src.buffer = buffer

    const highpass = audio.createBiquadFilter()
    highpass.type = 'highpass'
    highpass.frequency.value = 2500

    const clickGain = audio.createGain()
    clickGain.gain.setValueAtTime(0.14, t0)
    clickGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.028)

    src.connect(highpass).connect(clickGain).connect(audio.destination)
    src.start(t0)

    const osc = audio.createOscillator()
    const bodyGain = audio.createGain()
    osc.frequency.setValueAtTime(2400, t0)
    bodyGain.gain.setValueAtTime(0.03, t0)
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.02)

    osc.connect(bodyGain).connect(audio.destination)
    osc.start(t0)
    osc.stop(t0 + 0.03)
}

function playSound() {
    if (!enabled) return

    // Ignore machine-gun triggers when the cursor sweeps across elements.
    const now = performance.now()
    if (now - lastPlayed < 80) return
    lastPlayed = now

    const audio = getCtx()
    if (!audio) return
    // Can't make noise before the first gesture — the unlock listener will
    // resume the context; skip this sound rather than queueing a stale one.
    if (audio.state !== 'running') {
        void audio.resume()
        return
    }

    playTick(audio)
}

// ---------------------------------------------------------------------------

export function useHoverSoundEnabled() {
    const soundEnabled = useSyncExternalStore(subscribe, () => enabled, () => enabled)

    const toggle = useCallback(() => {
        setHoverSoundEnabled(!enabled)
    }, [])

    return { soundEnabled, toggle, setHoverSoundEnabled }
}

/**
 * Returns a prop bag you can spread onto a single element:
 *
 *   const blip = useHoverSound()
 *   <button {...blip}>About</button>
 */
export function useHoverSound() {
    useEffect(() => {
        installUnlock()
    }, [])

    const onMouseEnter = useCallback(() => {
        playSound()
    }, [])

    return { onMouseEnter }
}

// Add data-no-hover-sound to a container to silence everything inside it.
const NO_SOUND_SELECTOR = '[data-no-hover-sound]'
const DEFAULT_HOVER_SELECTOR = 'a[href], button, input, [data-hover-sound]'

/**
 * One listener for a whole container. Spread it on a parent element and every
 * matching child gets the sound, without touching each child:
 *
 *   const hoverSound = useHoverSoundDelegate()
 *   <div {...hoverSound}> ... </div>
 */
export function useHoverSoundDelegate(selector: string = DEFAULT_HOVER_SELECTOR) {
    useEffect(() => {
        installUnlock()
    }, [])

    const onMouseOver = useCallback(
        (event: ReactMouseEvent<HTMLElement>) => {
            const target = event.target as HTMLElement | null
            const hit = target?.closest<HTMLElement>(selector)
            if (!hit) return

            // Opted-out section (e.g. the music player).
            if (hit.closest(NO_SOUND_SELECTOR)) return

            // Only fire when entering the element from outside it, not when
            // moving between its own children.
            const from = (event.relatedTarget as HTMLElement | null)?.closest?.(selector) ?? null
            if (from === hit) return

            playSound()
        },
        [selector],
    )

    return { onMouseOver }
}
