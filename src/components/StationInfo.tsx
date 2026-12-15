import { useEffect, useRef, useState } from 'react'
import type { Station } from '../data/stations'

const content: Record<Station['id'], { object: string; description: string; capsule: string }> = {
  neon: { object: 'Cristal de resonancia neón', description: 'Al sincronizar sus fragmentos se abre la prueba de la ciudad y su núcleo puede recuperar energía.', capsule: 'Los materiales emisivos aportan color luminoso. El contraste y la composición guían la mirada por la ciudad sin depender de una única luz.' },
  wind: { object: 'Cristal de resonancia del santuario', description: 'Sus fragmentos conectan el recorrido suspendido con la prueba del Santuario del Viento.', capsule: 'Las capas atmosféricas y la niebla separan planos y dan profundidad. La escala relativa de los objetos ayuda a percibir la distancia.' },
  mecha: { object: 'Cristal de resonancia del hangar', description: 'Sincroniza sus fragmentos para acceder a la prueba y recuperar el núcleo mecánico.', capsule: 'Metalness y roughness determinan el aspecto de las superficies PBR. La escala y la iluminación ayudan a reconocer las piezas del hangar.' },
}

export function StationInfo({ station, capsuleAvailable }: { station: Station; capsuleAvailable: boolean }) {
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => { setOpen(false) }, [station.id])
  useEffect(() => {
    if (open) dialog.current?.showModal?.()
    else if (dialog.current?.open) dialog.current.close()
  }, [open])
  const close = () => { window.speechSynthesis?.cancel(); setOpen(false); trigger.current?.focus() }
  const read = () => {
    if (!('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(content[station.id].capsule)
    utterance.lang = 'es-CO'
    window.speechSynthesis.speak(utterance)
  }
  return <>
    <button ref={trigger} className="room-action secondary" type="button" onClick={() => setOpen(true)}>Consultar ficha de {station.name}</button>
    <dialog ref={dialog} className="station-dialog" aria-labelledby="station-info-title" onCancel={(event) => { event.preventDefault(); close() }} onClose={() => setOpen(false)}>
      <h2 id="station-info-title">Ficha: {station.name}</h2>
      <p>{station.description}</p>
      <p><strong>Elemento destacado: {content[station.id].object}.</strong> {content[station.id].description}</p>
      {capsuleAvailable ? <section aria-label="Cápsula educativa">
        <h3>Cápsula de diseño 3D</h3>
        <p>{content[station.id].capsule}</p>
        <ul>{station.room.learningPoints.map((point) => <li key={point}>{point}</li>)}</ul>
        <p>{station.room.challenge.explanation}</p>
        {'speechSynthesis' in window && <button className="core-action" type="button" onClick={read}>Escuchar cápsula</button>}
      </section> : <p>Sincroniza un fragmento de la misión para desbloquear la cápsula educativa.</p>}
      <button className="room-action" type="button" onClick={close} autoFocus>Cerrar ficha y continuar</button>
    </dialog>
  </>
}
