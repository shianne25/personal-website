// Tracks shown in the Y2K sidebar player.
//
// Replace these with your own Spotify tracks whenever you like.
//
// To add a track:
//   1. Open the song in Spotify -> Share -> Copy link to song
//   2. The link looks like https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC
//   3. Use that ID below as `spotify:track:<ID>`
//
// Nothing is downloaded or re-hosted. The embed streams straight from Spotify,
// so artists get paid and no audio files live in your repo.

export interface SpotifyTrack {
    uri: string
    title: string
    artist: string
    /** Square album art shown on top of the little player tile. */
    cover?: string
    /** Length in seconds, used for the progress bar until Spotify reports the real one. */
    duration: number
    /** [top, middle, bottom] gradient for the little canvas visualizer. */
    color: [string, string, string]
}

export const SPOTIFY_TRACKS: SpotifyTrack[] = [
    {
        uri: 'spotify:track:6oW04c2E7lebl09WHsBAWO',
        title: 'Right As Rain',
        artist: 'Adele',
        cover: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e0262e62cf225b72fca8d765168',
        duration: 197,
        color: ['#7c5c3e', '#e0c39a', '#2b1d12'],
    },
    {
        uri: 'spotify:track:30cwzvmxhBPdlD1g9efF0k',
        title: 'Me and Mrs. Jones',
        artist: 'Michael Bublé',
        cover: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e022ceedc8c879a1f6784fbeef5',
        duration: 271,
        color: ['#1d4ed8', '#93c5fd', '#0b1f4d'],
    },
    {
        uri: 'spotify:track:2EyCzR5lKbQlD0b9JuuQzR',
        title: 'What Would I Do if I Could Feel',
        artist: 'Ne-Yo & The Wiz Live! Cast',
        cover: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e027fea0b3da2913496fcf22caf',
        duration: 162,
        color: ['#0f8a5f', '#ffd166', '#0b3d2e'],
    },
    {
        uri: 'spotify:track:2aSOjcnYv1YoElSime25ma',
        title: 'Dummy',
        artist: 'Ciarán',
        cover: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02d9aca49ab3e0094cc739c3b6',
        duration: 288,
        color: ['#c2410c', '#fdba74', '#431407'],
    },
    {
        uri: 'spotify:track:2anAr4t1wpiy2qBK9CGnyn',
        title: 'HOME',
        artist: 'BROCKHAMPTON',
        cover: 'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e0246fc3effbd1b9af4c69019ac',
        duration: 302,
        color: ['#4b5563', '#d1d5db', '#111827'],
    },
]
