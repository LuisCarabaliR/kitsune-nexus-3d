import { useEffect, useRef, useState } from 'react'

async function startMusic(): Promise<(() => void) | null> {
  const AudioConstructor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioConstructor) return null
  const audio = new AudioConstructor()
  try { await audio.resume() } catch { await audio.close(); return null }
  if (audio.state !== 'running') { await audio.close(); return null }
  const master = audio.createGain()
  master.gain.value = 0.13
  master.connect(audio.destination)
  const notes = [261.63, 329.63, 392, 493.88, 440, 392, 329.63, 293.66]
  let index = 0
  const playNote = () => {
    const oscillator = audio.createOscillator()
    const envelope = audio.createGain()
    const now = audio.currentTime
    oscillator.type = 'sine'
    oscillator.frequency.value = notes[index++ % notes.length]
    envelope.gain.setValueAtTime(0.0001, now)
    envelope.gain.exponentialRampToValueAtTime(0.18, now + 0.08)
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 1.15)
    oscillator.connect(envelope).connect(master)
    oscillator.start(now)
    oscillator.stop(now + 1.2)
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect() }
  }
  playNote()
  const timer = window.setInterval(playNote, 720)
  return () => { window.clearInterval(timer); void audio.close() }
}

export function Intro({ onEnter }: { onEnter: () => void }) {
  const [playing, setPlaying] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const stop = useRef<(() => void) | null>(null)
  const mounted = useRef(true)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; stop.current?.(); stop.current = null } }, [])
  const toggleMusic = async () => {
    if (stop.current) { stop.current(); stop.current = null; setPlaying(false); return }
    try {
      const cleanup = await startMusic()
      if (!mounted.current) { cleanup?.(); return }
      stop.current = cleanup
      setPlaying(Boolean(cleanup))
      setUnavailable(!cleanup)
    } catch { if (mounted.current) setUnavailable(true) }
  }
  return <main className="intro-screen" style={{ backgroundImage: `linear-gradient(90deg, rgba(3,5,25,.6), rgba(4,8,32,.2)), linear-gradient(0deg, #050718 0%, transparent 58%), url("${import.meta.env.BASE_URL}assets/kitsune-cover.jpg")` }}>
    <div className="intro-content">
      <div className="intro-copy">
        <p className="intro-eyebrow">ANIME GAME EDITION · EXPERIENCIA WEB 3D</p>
        <h1>Kitsune Nexus <span>3D</span></h1>
        <p>Acompaña a Lumi a través de tres mundos, recupera sus núcleos y descubre el desafío que espera en el centro del Nexus.</p>
        <div className="intro-actions">
          <button className="intro-start" type="button" onClick={onEnter}>ABRIR EL NEXUS ▸</button>
          <button className="intro-music" type="button" onClick={toggleMusic} aria-pressed={playing}>{playing ? '♪ Silenciar música' : '♪ Activar música'}</button>
        </div>
        {unavailable && <p role="status">No se pudo iniciar la música en este navegador.</p>}
      </div>
      <aside className="intro-guide">
        <h2>Tu misión</h2><p>Explora Ciudad Neón, Santuario del Viento y Hangar Mecha. Completa sus pruebas para desbloquear habilidades y llegar al desafío final.</p>
        <h2>Controles</h2><p>W A S D para moverte · Espacio para saltar · E para interactuar · Arrastra el mouse para observar.</p>
      </aside>
    </div>
  </main>
}
