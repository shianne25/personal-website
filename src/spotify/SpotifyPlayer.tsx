import { useEffect, useRef } from 'react'

export interface SpotifyPlayback {
    isPaused: boolean
    isBuffering: boolean
    /** Milliseconds. */
    position: number
    /** Milliseconds. 0 until the embed knows the track length. */
    duration: number
    /** Track URI the embed is currently on. May be empty before first play. */
    playingURI: string
}

export interface SpotifyEmbedController {
    loadEntity(uriOrUrl: string, preferVideo?: boolean, startAt?: number): void
    play(): void
    pause(): void
    resume(): void
    togglePlay(): void
    seek(seconds: number): void
    addListener(event: string, callback: (event: { data: Record<string, unknown> }) => void): void
    destroy(): void
}

interface SpotifyIFrameAPI {
    createController(
        element: HTMLElement,
        options: { uri?: string; width?: string | number; height?: string | number },
        callback: (controller: SpotifyEmbedController) => void,
    ): void
}

declare global {
    interface Window {
        onSpotifyIframeApiReady?: (api: SpotifyIFrameAPI) => void
        SpotifyIframeApi?: SpotifyIFrameAPI
    }
}

// The embed renders its compact layout at 300x152. The tile shows only the
// bottom part of that (the cover sits above it), scaled down to the sidebar.
const EMBED_WIDTH = 300
const EMBED_HEIGHT = 152

// Load the official Spotify iFrame API exactly once, no matter how many times
// this component mounts (React StrictMode mounts twice in dev).
let apiPromise: Promise<SpotifyIFrameAPI> | null = null

function loadSpotifyApi(): Promise<SpotifyIFrameAPI> {
    if (window.SpotifyIframeApi) return Promise.resolve(window.SpotifyIframeApi)
    if (apiPromise) return apiPromise

    apiPromise = new Promise<SpotifyIFrameAPI>((resolve) => {
        const previous = window.onSpotifyIframeApiReady
        window.onSpotifyIframeApiReady = (api) => {
            window.SpotifyIframeApi = api
            previous?.(api)
            resolve(api)
        }

        const script = document.createElement('script')
        script.src = 'https://open.spotify.com/embed/iframe-api/v1'
        script.async = true
        document.body.appendChild(script)
    })

    return apiPromise
}

interface SpotifyPlayerProps {
    /** First track to load. Only used when the controller is created. */
    initialUri: string
    /** Square album art shown on top of the tile. */
    cover?: string
    onReady: (controller: SpotifyEmbedController | null) => void
    onPlayback: (playback: SpotifyPlayback) => void
}

export default function SpotifyPlayer({ initialUri, cover, onReady, onPlayback }: SpotifyPlayerProps) {
    const containerRef = useRef<HTMLDivElement>(null)
    const onReadyRef = useRef(onReady)
    const onPlaybackRef = useRef(onPlayback)
    const initialUriRef = useRef(initialUri)

    // Keep the latest callbacks reachable from the controller listeners without
    // re-creating the embed when the parent re-renders.
    useEffect(() => {
        onReadyRef.current = onReady
        onPlaybackRef.current = onPlayback
    })

    useEffect(() => {
        const host = containerRef.current
        if (!host) return

        let cancelled = false
        let controller: SpotifyEmbedController | null = null
        let placeholder: HTMLDivElement | null = null

        loadSpotifyApi().then((api) => {
            if (cancelled) return

            // The iFrame API replaces the element it is given with its iframe.
            // Mount a fresh child per effect run so React StrictMode's
            // mount/unmount/mount cycle always gets a live node.
            placeholder = document.createElement('div')
            host.appendChild(placeholder)

            api.createController(
                placeholder,
                { uri: initialUriRef.current, width: EMBED_WIDTH, height: EMBED_HEIGHT },
                (created) => {
                    if (cancelled) {
                        created.destroy()
                        return
                    }

                    controller = created
                    created.addListener('playback_update', (event) => {
                        const data = event.data as {
                            isPaused?: boolean
                            isBuffering?: boolean
                            position?: number
                            duration?: number
                            playingURI?: string
                        }
                        onPlaybackRef.current({
                            isPaused: Boolean(data.isPaused),
                            isBuffering: Boolean(data.isBuffering),
                            position: data.position ?? 0,
                            duration: data.duration ?? 0,
                            playingURI: typeof data.playingURI === 'string' ? data.playingURI : '',
                        })
                    })

                    onReadyRef.current(created)
                },
            )
        })

        return () => {
            cancelled = true
            onReadyRef.current(null)
            controller?.destroy()
            controller = null
            placeholder?.remove()
            placeholder = null
        }
    }, [])

    return (
        <div className="spotify-tile" title="Streamed by Spotify — previews for logged-out visitors">
            {cover ? (
                <img className="spotify-tile-cover" src={cover} alt="" />
            ) : (
                <div className="spotify-tile-cover spotify-tile-cover-empty">♪</div>
            )}
            <div className="spotify-tile-embed" ref={containerRef} />
        </div>
    )
}
