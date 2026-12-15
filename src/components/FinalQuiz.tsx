import { useState } from 'react'

const questions = [
  { prompt: '¿Qué propiedad da apariencia luminosa a un material?', options: ['Emissive', 'Roughness', 'Escala'], correct: 0, explanation: 'Emissive aporta color emitido al material; bloom puede reforzar el brillo.' },
  { prompt: '¿Qué ayuda a percibir profundidad en objetos lejanos?', options: ['Niebla atmosférica', 'Eliminar la cámara', 'Un color plano'], correct: 0, explanation: 'La niebla atenúa los objetos distantes y refuerza la profundidad.' },
  { prompt: '¿Qué propiedades caracterizan un material PBR metálico?', options: ['Metalness y roughness', 'Solo tamaño y posición', 'Volumen de audio'], correct: 0, explanation: 'Metalness define el carácter metálico y roughness la dispersión del reflejo.' },
  { prompt: '¿Qué facilita el uso de una interfaz sin depender solo del color?', options: ['Etiquetas y señales textuales', 'Ocultar los controles', 'Usar únicamente luces'], correct: 0, explanation: 'Las etiquetas y señales textuales complementan las señales visuales.' },
]

export function FinalQuiz() {
  const [answers, setAnswers] = useState<number[]>([])
  const [started, setStarted] = useState(false)
  const complete = answers.length === questions.length
  if (!started) return <button className="room-action" type="button" onClick={() => setStarted(true)}>Iniciar quiz final opcional</button>
  return <section className="challenge-card" aria-label="Quiz final del Nexus">
    <p className="panel-label">QUIZ FINAL · APRENDIZAJE 3D</p>
    {complete ? <>
      <p role="status">Resultado: {answers.filter((answer, i) => answer === questions[i].correct).length}/{questions.length} respuestas correctas.</p>
      {questions.map((question, i) => <p key={question.prompt}><strong>{question.prompt}</strong><br />{answers[i] === question.correct ? 'Correcto. ' : `Respuesta correcta: ${question.options[question.correct]}. `}{question.explanation}</p>)}
      <button className="room-action" type="button" onClick={() => setAnswers([])}>Reiniciar quiz</button>
    </> : <>
      <p>Pregunta {answers.length + 1} de {questions.length}</p>
      <p>{questions[answers.length].prompt}</p>
      <div className="core-actions">{questions[answers.length].options.map((option, i) => <button className="core-action" type="button" key={option} onClick={() => setAnswers((previous) => [...previous, i])}>{option}</button>)}</div>
    </>}
  </section>
}
