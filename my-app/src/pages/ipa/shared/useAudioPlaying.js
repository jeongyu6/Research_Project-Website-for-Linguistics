import { useCallback, useState } from 'react'

// Tracks which <audio> element is currently playing so its button can show a
// clear "playing" state. Only one recording plays at a time on the page:
// starting one pauses any other.

export function pauseOtherAudio(current) {
  document.querySelectorAll('audio').forEach((audio) => {
    if (audio !== current && !audio.paused) audio.pause()
  })
}

export default function useAudioPlaying() {
  const [playingId, setPlayingId] = useState(null)

  const stopped = useCallback((id) => setPlayingId((current) => (current === id ? null : current)), [])

  const handlersFor = useCallback((id) => ({
    onPlay: (event) => { pauseOtherAudio(event.currentTarget); setPlayingId(id) },
    onPlaying: () => setPlayingId(id),
    onPause: () => stopped(id),
    onEnded: () => stopped(id),
    onError: () => stopped(id),
    onEmptied: () => stopped(id),
  }), [stopped])

  const reset = useCallback(() => setPlayingId(null), [])

  return { playingId, isPlaying: playingId !== null, handlersFor, reset }
}
