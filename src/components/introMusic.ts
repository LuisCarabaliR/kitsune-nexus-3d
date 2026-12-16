// Melodía original generada en el navegador: arpegio, bajos y acordes ambientales.
export async function startIntroMusic(): Promise<(() => void) | null> {
  const AudioConstructor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioConstructor) return null
  let audio: AudioContext | null = null
  try { audio = new AudioConstructor(); await audio.resume() } catch { if (audio) void audio.close(); return null }
  if (audio.state !== 'running') { await audio.close(); return null }

  const master = audio.createGain()
  master.gain.value = 0.32
  master.connect(audio.destination)
  const delay = audio.createDelay(1)
  delay.delayTime.value = 0.27
  const feedback = audio.createGain()
  feedback.gain.value = 0.22
  const echoLevel = audio.createGain()
  echoLevel.gain.value = 0.22
  delay.connect(feedback).connect(delay)
  delay.connect(echoLevel).connect(master)

  // La menor, fa, do y sol crean un ciclo suave y aventurero.
  const chords = [
    [220, 261.63, 329.63, 440, 523.25],
    [174.61, 220, 261.63, 349.23, 440],
    [130.81, 164.81, 196, 261.63, 329.63],
    [196, 246.94, 293.66, 392, 493.88],
  ]
  const pattern = [1, 3, 2, 4, 3, 2, 1, 2]
  const beat = 0.29
  let step = 0
  let nextTime = audio.currentTime + 0.05
  const play = (frequency: number, at: number, duration: number, level: number, type: OscillatorType, attack: number) => {
    const oscillator = audio.createOscillator()
    const envelope = audio.createGain()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(frequency, at)
    envelope.gain.setValueAtTime(0.0001, at)
    envelope.gain.exponentialRampToValueAtTime(level, at + attack)
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    oscillator.connect(envelope).connect(master)
    envelope.connect(delay)
    oscillator.start(at)
    oscillator.stop(at + duration + 0.02)
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect() }
  }
  const schedule = () => {
    if (nextTime < audio.currentTime - 0.5) {
      const skipped = Math.floor((audio.currentTime - nextTime) / beat)
      step += skipped
      nextTime += skipped * beat
    }
    while (nextTime < audio.currentTime + 0.22) {
      const chord = chords[Math.floor(step / 8) % chords.length]
      play(chord[pattern[step % pattern.length]], nextTime, 0.75, 0.14, 'triangle', 0.025)
      if (step % 8 === 0) {
        play(chord[0] / 2, nextTime, 2.25, 0.08, 'sine', 0.18)
        for (const note of chord.slice(1, 4)) play(note / 2, nextTime, 2.3, 0.028, 'sine', 0.35)
      }
      step += 1
      nextTime += beat
    }
  }
  schedule()
  const timer = window.setInterval(schedule, 100)
  let stopped = false
  return () => {
    if (stopped) return
    stopped = true
    window.clearInterval(timer)
    master.gain.setTargetAtTime(0.0001, audio.currentTime, 0.08)
    window.setTimeout(() => { void audio.close() }, 350)
  }
}
