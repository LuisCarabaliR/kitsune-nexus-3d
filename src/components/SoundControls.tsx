import { useEffect, useState } from 'react'
import { enableGameAudio, muteGameAudio, setAudioWorld, setGameVolume } from './gameAudio'
import type { ExperienceMode } from './nexusNavigation'
import type { Station } from '../data/stations'

export function SoundControls({ mode, stationId }: { mode: ExperienceMode; stationId: Station['id'] }) {
  const [enabled, setEnabled] = useState(false)
  const [volume, setVolume] = useState(0.3)
  const [unavailable, setUnavailable] = useState(false)
  useEffect(() => { setAudioWorld(mode === 'room' ? stationId : mode === 'final' ? 'final' : 'nexus') }, [mode, stationId])
  useEffect(() => () => muteGameAudio(), [])
  const toggle = async () => {
    if (enabled) { muteGameAudio(); setEnabled(false); return }
    const started = await enableGameAudio()
    setEnabled(started)
    setUnavailable(!started)
  }
  return <div className="sound-controls" aria-label="Controles de sonido">
    <button type="button" className="core-action" onClick={toggle} aria-pressed={enabled}>{enabled ? 'Silenciar sonido' : 'Activar sonido'}</button>
    <label>Volumen <input type="range" min="0" max="1" step="0.05" value={volume} onChange={(event) => { const next = Number(event.target.value); setVolume(next); setGameVolume(next) }} /></label>
    {unavailable && <p role="status">No fue posible iniciar el audio en este navegador.</p>}
  </div>
}
