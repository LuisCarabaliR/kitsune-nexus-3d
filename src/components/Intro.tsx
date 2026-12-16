import { useEffect, useRef, useState } from 'react'
import { startIntroMusic } from './introMusic'

export function Intro({ onEnter }: { onEnter: () => void }) {
  const [playing, setPlaying] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const stop = useRef<(() => void) | null>(null)
  const starting = useRef(false)
  const mounted = useRef(true)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; stop.current?.(); stop.current = null } }, [])
  const toggleMusic = async () => {
    if (stop.current) { stop.current(); stop.current = null; setPlaying(false); return }
    if (starting.current) return
    starting.current = true
    try {
      const cleanup = await startIntroMusic()
      if (!mounted.current) { cleanup?.(); return }
      stop.current = cleanup
      setPlaying(Boolean(cleanup))
      setUnavailable(!cleanup)
    } catch { if (mounted.current) setUnavailable(true) }
    finally { starting.current = false }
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
