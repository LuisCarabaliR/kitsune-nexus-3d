import { useEffect, useMemo, useRef, useState } from 'react'
import { NexusScene } from './components/NexusScene'
import { SceneErrorBoundary } from './components/SceneErrorBoundary'
import { FinalQuiz } from './components/FinalQuiz'
import { StationInfo } from './components/StationInfo'
import { setReducedMotion, useReducedMotion } from './components/motionPreference'
import { SoundControls } from './components/SoundControls'
import { Intro } from './components/Intro'
import { enableGameAudio, playGameCue } from './components/gameAudio'
import { getStation, stations } from './data/stations'
import { enterRoom, returnToNexus, type ExperienceMode } from './components/nexusNavigation'
import { activateCore, createMission, isPortalUnlocked, missionProgress } from './components/nexusMission'
import { activateRelic, answerMission, createExplorationProgress, createMissionState, isMissionReady, relicProgress, explorationCount, exploreStation, startMission, type RoomMissionState } from './components/nexusExploration'
import { clearExplorationProgress, loadExplorationProgress, saveExplorationProgress, loadMissionProgress, saveMissionProgress } from './components/nexusProgressStorage'
import { createFinalChallenge, playResonance } from './components/finalChallenge'
import './styles.css'

export function Game({ initiallyAudioEnabled = false }: { initiallyAudioEnabled?: boolean } = {}) {
  const reducedMotion = useReducedMotion()
  const [selectedId, setSelectedId] = useState(stations[0].id)
  const [mode, setMode] = useState<ExperienceMode>('nexus')
  const [mission, setMission] = useState(() => typeof window === 'undefined' ? createMission() : loadMissionProgress(window.localStorage))
  const [finalChallenge, setFinalChallenge] = useState(createFinalChallenge)
  const [finalStarted, setFinalStarted] = useState(false)
  const [challengeOpen, setChallengeOpen] = useState(false)
  const [chosenOption, setChosenOption] = useState<number | null>(null)
  const [roomMission, setRoomMission] = useState<RoomMissionState>(() => createMissionState(stations[0].id))
  const [exploration, setExploration] = useState(() => typeof window === 'undefined' ? createExplorationProgress() : loadExplorationProgress(window.localStorage))
  const selectedStation = useMemo(() => getStation(selectedId) ?? stations[0], [selectedId])
  const progress = missionProgress(mission)
  const exploredCount = explorationCount(exploration)
  const activeRelics = relicProgress(roomMission)
  const missionReady = isMissionReady(roomMission)
  const previousSoundState = useRef({ mode, selectedId, activeRelics, phase: roomMission.phase, failures: roomMission.failures, progress, finalStep: finalChallenge.step, finalComplete: finalChallenge.complete })
  useEffect(() => {
    const previous = previousSoundState.current
    if (previous.mode !== mode || (mode === 'room' && previous.selectedId !== selectedId)) playGameCue('portal')
    if (activeRelics > previous.activeRelics && mode === 'room') playGameCue('fragment')
    if (roomMission.failures > previous.failures) playGameCue('failure')
    if ((roomMission.phase === 'success' && previous.phase !== 'success') || progress > previous.progress) playGameCue('success')
    if (finalChallenge.step > previous.finalStep && !finalChallenge.complete) playGameCue('success')
    if (finalChallenge.complete && !previous.finalComplete) playGameCue('victory')
    previousSoundState.current = { mode, selectedId, activeRelics, phase: roomMission.phase, failures: roomMission.failures, progress, finalStep: finalChallenge.step, finalComplete: finalChallenge.complete }
  }, [mode, selectedId, activeRelics, roomMission.phase, roomMission.failures, progress, finalChallenge.step, finalChallenge.complete])
  useEffect(() => {
    const onClick = (event: MouseEvent) => { if (event.target instanceof Element && event.target.closest('button:not([aria-pressed])')) playGameCue('select') }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
  const finalObjectives = ['Corre hasta la plataforma rosa manteniendo Shift.', 'Acércate al receptor verde y lanza un pulso con Q.', 'En la plataforma naranja, pulsa Espacio dos veces en el aire.', 'Llega al núcleo del fondo y pulsa E para estabilizarlo.']
  const startFinal = () => { if (progress === 3) { setFinalStarted(true); setMode('final') } }
  useEffect(() => {
    saveExplorationProgress(window.localStorage, exploration)
  }, [exploration])
  useEffect(() => { saveMissionProgress(window.localStorage, mission) }, [mission])
  const leaveRoom = () => {
    setChallengeOpen(false)
    setChosenOption(null)
    setRoomMission(createMissionState(selectedId))
    setMode(returnToNexus({ mode, stationId: selectedId }).mode)
  }
  const startRoomChallenge = () => {
    setChallengeOpen(true)
    setChosenOption(null)
    setRoomMission((current) => current.phase === 'idle' ? startMission(current) : current)
  }
  const enterSelectedRoom = () => {
    setChallengeOpen(false)
    setChosenOption(null)
    setRoomMission(createMissionState(selectedId))
    setMode(enterRoom(selectedId).mode)
  }
  const answerRoom = (option: number) => {
    const next = answerMission(roomMission, selectedStation, option)
    setChosenOption(option)
    setRoomMission(next)
    if (next.phase === 'success') { setExploration((current) => exploreStation(current, selectedStation.id)); setMission((current) => activateCore(current, selectedStation.id)) }
  }

  return (
    <main className="game-shell">
      <section className={mode === 'room' && missionReady && roomMission.phase === 'active' ? 'scene-layout has-question' : 'scene-layout'} aria-label="Exploración 3D">
        <SceneErrorBoundary onReturn={leaveRoom}><NexusScene onSelect={(id) => {
          setSelectedId(id)
          setChallengeOpen(false)
          setChosenOption(null)
          setRoomMission(createMissionState(id))
          setMode(enterRoom(id).mode)
        }} mode={mode} station={selectedStation} activeCoreIds={mission.activeCoreIds} onActivateCore={(id) => setMission((currentMission) => activateCore(currentMission, id))} finalUnlocked={progress === 3} finalAvailable={progress === 3 && finalStarted} finalComplete={finalChallenge.complete} finalStep={finalChallenge.step} onStartFinal={startFinal} onResonance={(index) => setFinalChallenge((current) => playResonance(current, index))} onReturnToNexus={leaveRoom} onStartRoomMission={startRoomChallenge} missionState={roomMission} onActivateRelic={(relicId) => setRoomMission((current) => activateRelic(current, relicId))} onMissionAnswer={answerRoom} /></SceneErrorBoundary>
        {mode === 'final' && finalChallenge.complete && <section className="victory-overlay" role="region" aria-labelledby="victory-title" aria-live="polite">
          <div className="victory-card">
            <p className="panel-label">DESAFÍO FINAL COMPLETADO</p>
            <h2 id="victory-title">¡Misión cumplida!</h2>
            <p>Lumi reunió las tres energías y estabilizó el núcleo central. Los portales vuelven a estar en armonía.</p>
            <p className="victory-reward">✦ Guardiana del Nexus ✦</p>
            <button className="room-action" type="button" onClick={leaveRoom}>Regresar a la plaza</button>
          </div>
        </section>}
        <header className="game-hud" aria-labelledby="page-title">
          <p className="eyebrow">NEXUS CENTRAL · EXPERIENCIA WEB 3D</p>
          <h1 id="page-title">Kitsune Nexus 3D</h1>
          <p className="hud-copy">Explora tres realidades, estabiliza sus núcleos y domina la composición 3D.</p>
          <div className="hud-progress"><span>Núcleos estabilizados: {progress}/3</span><span>Zonas exploradas: {exploredCount}/3</span></div>
        </header>
        <section className="mission-panel game-mission" aria-label="Misión del Nexus">
          <p className="panel-label">NÚCLEOS DE ENERGÍA</p>
          <label className="motion-setting"><input type="checkbox" checked={reducedMotion} onChange={(event) => setReducedMotion(event.target.checked)} /> Reducir efectos de movimiento</label>
          <SoundControls mode={mode} stationId={selectedStation.id} initiallyEnabled={initiallyAudioEnabled} />
          <p role="status">{progress < stations.length
            ? `Objetivo: activa los núcleos pendientes en el orden que prefieras: ${stations.filter((station) => !mission.activeCoreIds.includes(station.id)).map((station) => station.name).join(', ')}.`
            : finalChallenge.complete ? 'Objetivo completado: el Nexus está estabilizado.' : 'Objetivo: acércate al núcleo central para iniciar la prueba final.'}</p>
          <p>Habilidades: {mission.activeCoreIds.includes('neon') ? 'Shift · correr' : 'Carrera bloqueada'} · {mission.activeCoreIds.includes('wind') ? 'Q · pulso' : 'Pulso bloqueado'} · {mission.activeCoreIds.includes('mecha') ? 'Espacio dos veces · doble salto' : 'Doble salto bloqueado'}</p>
          <div className="core-actions">
            {stations.map((station) => {
              const active = isPortalUnlocked(mission, station.id)
              return <button className={active ? 'core-action active' : 'core-action'} key={station.id} type="button" onClick={() => setMission((currentMission) => activateCore(currentMission, station.id))} disabled={active}>
                {active ? `Núcleo de ${station.name} activo` : `Activar núcleo de ${station.name}`}
              </button>
            })}
          </div>
          {progress === stations.length && <section aria-label="Prueba final de resonancia">
            <p className="panel-label">PRUEBA FINAL · RESONANCIA CENTRAL</p>
            {finalChallenge.complete ? <p className="mission-complete" role="status">¡Nexus estabilizado! Lumi sincronizó el núcleo central.</p> : mode !== 'final' ? <><p>Los tres núcleos están activos. Acércate al núcleo central y pulsa E para entrar en la arena final.</p><button className="room-action" type="button" onClick={startFinal}>{finalStarted ? 'Volver a la arena final' : 'Iniciar desafío central'}</button></> : <>
              <p role="status">Objetivo {finalChallenge.step + 1}/4: {finalObjectives[finalChallenge.step]}</p>
              <button className="core-action" type="button" onClick={() => setFinalChallenge((current) => playResonance(current, current.step))}>Completar objetivo actual (alternativa)</button>
            </>}
            {mode === 'final' && <button className="room-action secondary" type="button" onClick={leaveRoom}>Volver al Nexus</button>}
          </section>}
          {finalChallenge.complete && <FinalQuiz />}
          {(exploredCount > 0 || progress > 0) && <button className="room-action secondary reset-action" type="button" onClick={() => { clearExplorationProgress(window.localStorage); setExploration(createExplorationProgress()); setMission(createMission()); setFinalChallenge(createFinalChallenge()); setFinalStarted(false) }}>Reiniciar</button>}
        </section>
        {mode === 'room' && missionReady && roomMission.phase === 'active' && <section className="mission-question" aria-label="Pregunta de la misión" aria-live="polite">
          <p className="panel-label">ELIGE UNA RESPUESTA · {selectedStation.name.toUpperCase()}</p>
          <h2>{selectedStation.room.challenge.question}</h2>
          <p>Acércate a una ruta y salta o pulsa E. También puedes elegir aquí:</p>
          <div className="mission-answers">{selectedStation.room.challenge.options.map((option, index) => <button className="core-action" type="button" key={option} onClick={() => answerRoom(index)}>{String.fromCharCode(65 + index)}. {option}</button>)}</div>
          <p>Intentos fallidos: {roomMission.failures}/2</p>
        </section>}
        {mode === 'room' && roomMission.phase === 'success' && <p className="ability-notice" role="status">✦ Habilidad desbloqueada: {roomMission.reward?.name}{selectedStation.id === 'neon' ? ' · Mantén Shift y W para correr.' : ''}</p>}
        <aside className={mode === 'final' ? 'station-panel final-hidden' : 'station-panel'} aria-live="polite">
          <p className="panel-label">{mode === 'final' ? 'ARENA FINAL' : mode === 'room' ? 'SALA ACTIVA' : 'ESTACIÓN SELECCIONADA'}</p>
          <h2>{mode === 'room' ? `Sala: ${selectedStation.name}` : selectedStation.name}</h2>
          <p>{mode === 'room' ? selectedStation.room.mission : selectedStation.description}</p>
          <div className="theme-swatches" aria-label={`Colores de ${selectedStation.name}`}>
            <span style={{ background: selectedStation.theme.primary }} />
            <span style={{ background: selectedStation.theme.secondary }} />
          </div>
          {mode === 'room' ? <>
            <ul className="learning-points">{selectedStation.room.learningPoints.map((point) => <li key={point}>{point}</li>)}</ul>
            <StationInfo station={selectedStation} capsuleAvailable={activeRelics > 0 || roomMission.phase === 'success'} />
            {roomMission.phase === 'void' ? <section className="challenge-card" aria-label="Misión perdida">
              <p className="panel-label">FALLA DIMENSIONAL</p>
              <p className="challenge-feedback">Misión perdida · Lumi cayó en la grieta dimensional. Regresa al Nexus y entra de nuevo para reintentar.</p>
            </section> : roomMission.phase === 'success' ? <section className="challenge-card" aria-label="Misión completada">
              <p className="panel-label">RECOMPENSA DE MISIÓN</p>
              <p className="challenge-feedback correct">{roomMission.reward?.icon} {roomMission.reward?.name}</p>
              <p className="challenge-feedback">{selectedStation.room.challenge.explanation}</p>
            </section> : challengeOpen ? <section className="challenge-card" aria-label="Desafío de exploración">
              <p className="panel-label">DESAFÍO EN ESCENA</p>
              <p className="challenge-feedback">Explora la sala y sincroniza los tres fragmentos de resonancia. Cada uno puede activarse con <strong>E</strong> cerca de él o con clic en la escena.</p>
              <p className="mission-progress">Fragmentos sincronizados: {activeRelics}/3</p>
              <div className="core-actions">
                {[0, 1, 2].map((relicId) => <button className={roomMission.activatedRelicIds.includes(relicId) ? 'core-action active' : 'core-action'} key={relicId} type="button" disabled={roomMission.activatedRelicIds.includes(relicId)} onClick={() => setRoomMission((current) => activateRelic(current, relicId))}>Sincronizar fragmento {relicId + 1}</button>)}
              </div>
              <p className="challenge-feedback">{missionReady ? 'Las compuertas se materializaron: llega a una ruta, salta para elegir o usa E.' : 'Las compuertas aparecerán al sincronizar los tres fragmentos.'}</p>
              <p className="mission-progress">Fallas de estabilidad: {roomMission.failures}/2</p>
              <p className="challenge-feedback">Una primera falla altera el núcleo. A la segunda, la grieta dimensional se abre bajo la exploradora.</p>
            </section> : <button className="room-action" type="button" onClick={startRoomChallenge}>{mission.activeCoreIds.includes(selectedStation.id) ? 'Repetir misión 3D' : 'Activar misión 3D'}</button>}
            <button className="room-action secondary" type="button" onClick={leaveRoom}>Volver al Nexus</button>
          </> : mode === 'nexus' ? <>
            <button className="room-action" type="button" onClick={enterSelectedRoom}>Entrar a {selectedStation.name}</button>
            <p className="hint">Los núcleos son opcionales: entra a cualquier portal, completa el desafío si quieres y vuelve para explorar otro.</p>
          </> : <p className="hint">Sigue los objetivos y usa las tres habilidades de Lumi.</p>}
        </aside>
        <nav aria-label="Estaciones del Nexus" className="station-nav game-nav">
          {stations.map((station) => (
            <button className={station.id === selectedStation.id ? 'station-button selected' : 'station-button'} key={station.id} type="button" onClick={() => {
              setSelectedId(station.id)
              setMode('nexus')
              setChallengeOpen(false)
              setChosenOption(null)
              setRoomMission(createMissionState(station.id))
            }}>
              <span>{station.name}</span><small>{station.subtitle}</small>
            </button>
          ))}
        </nav>
        <details className="profile-dock">
          <summary>Perfil del explorador</summary>
          <section className="explorer-archive" aria-labelledby="archive-title">
            <div className="archive-intro">
              <p className="eyebrow">REGISTRO DEL NEXUS · PERFIL</p>
              <h2 id="archive-title">Archivo del Explorador</h2>
              <p className="archive-name">Luis Carabalí Rivera</p>
              <p className="archive-role">Desarrollador de Software · Backend &amp; Fullstack</p>
              <p>Desarrollador de software en Cali, Colombia, con experiencia en aplicaciones web, APIs, bases de datos relacionales e infraestructura cloud. Combino ese enfoque técnico con experimentación en experiencias Web 3D interactivas.</p>
              <a className="archive-link" href="https://github.com/LuisCarabaliR/kitsune-nexus-3d" target="_blank" rel="noreferrer">Ver repositorio ↗</a>
            </div>
            <div className="archive-grid">
              <article><p className="panel-label">HABILIDADES ACTIVAS</p><div className="skill-tags"><span>JavaScript</span><span>TypeScript</span><span>SQL</span><span>React</span><span>Three.js</span><span>AWS</span><span>Docker</span></div></article>
              <article><p className="panel-label">PROYECTO DESTACADO</p><h3>Kitsune Nexus 3D</h3><p>Hub interactivo con portales, salas temáticas, cámara 3D y aprendizaje visual.</p></article>
              <article><p className="panel-label">TRAYECTORIA</p><p>Consultor IT independiente desde 2024. Formación en Ingeniería de Sistemas y Tecnólogo en Sistemas de Información.</p></article>
            </div>
          </section>
        </details>
        <p className="accessibility-note" aria-label="Controles de la escena"><strong>Controles:</strong> W, A, S, D o flechas para moverte · Espacio para saltar · Arrastra con el mouse y usa la rueda para observar cada escenario · E para activar puertas de misión · Acércate a un portal para entrar.</p>
      </section>
    </main>
  )
}

export default function App() {
  const [entered, setEntered] = useState(false)
  const [audioEnabled, setAudioEnabled] = useState(false)
  const enter = () => {
    const start = enableGameAudio()
    setEntered(true)
    void start.then(setAudioEnabled)
  }
  return entered ? <Game initiallyAudioEnabled={audioEnabled} /> : <Intro onEnter={enter} />
}
