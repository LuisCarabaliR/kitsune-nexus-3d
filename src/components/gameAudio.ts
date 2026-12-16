type World = 'nexus' | 'neon' | 'wind' | 'mecha' | 'final'
type Cue = 'portal' | 'jump' | 'doubleJump' | 'pulse' | 'taxi' | 'fragment' | 'success' | 'failure' | 'victory' | 'select' | 'step'

const frequencies: Record<Cue, [number, number]> = {
  portal: [240, 660], jump: [280, 430], doubleJump: [430, 790], pulse: [720, 180],
  taxi: [100, 280], fragment: [540, 900], success: [440, 880], failure: [260, 95], victory: [440, 1100], select: [480, 600], step: [105, 70],
}
const settings: Record<World, { tone: number; filter: number; noise: number }> = {
  nexus: { tone: 82, filter: 700, noise: 0.025 }, neon: { tone: 110, filter: 1300, noise: 0.018 },
  wind: { tone: 65, filter: 420, noise: 0.09 }, mecha: { tone: 55, filter: 220, noise: 0.035 },
  final: { tone: 98, filter: 900, noise: 0.025 },
}

let context: AudioContext | null = null
let master: GainNode | null = null
let atmosphere: { tone: OscillatorNode; toneGain: GainNode; noise: AudioBufferSourceNode; noiseGain: GainNode; filter: BiquadFilterNode } | null = null
let enabled = false
let volume = 0.3
let world: World = 'nexus'

function initialize(): boolean {
  if (context && master) return true
  try {
    const AudioConstructor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioConstructor) return false
    context = new AudioConstructor()
    master = context.createGain()
    master.gain.value = 0
    master.connect(context.destination)
    const tone = context.createOscillator()
    const toneGain = context.createGain()
    tone.type = 'sine'
    toneGain.gain.value = 0.055
    tone.connect(toneGain).connect(master)
    const noise = context.createBufferSource()
    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1
    noise.buffer = buffer
    noise.loop = true
    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    const noiseGain = context.createGain()
    noise.connect(filter).connect(noiseGain).connect(master)
    tone.start()
    noise.start()
    atmosphere = { tone, toneGain, noise, noiseGain, filter }
    setAudioWorld(world)
    return true
  } catch {
    context = null
    master = null
    return false
  }
}

export async function enableGameAudio(): Promise<boolean> {
  if (!initialize() || !context || !master) return false
  try {
    await context.resume()
    enabled = context.state === 'running'
    master.gain.setTargetAtTime(enabled ? volume : 0, context.currentTime, 0.08)
    return enabled
  } catch { return false }
}

export function muteGameAudio() {
  enabled = false
  if (context && master) master.gain.setTargetAtTime(0, context.currentTime, 0.05)
}

export function setGameVolume(value: number) {
  volume = Math.max(0, Math.min(1, value))
  if (context && master) master.gain.setTargetAtTime(enabled ? volume : 0, context.currentTime, 0.05)
}

export function setAudioWorld(next: World) {
  world = next
  if (!context || !atmosphere) return
  const config = settings[next]
  atmosphere.tone.frequency.setTargetAtTime(config.tone, context.currentTime, 0.8)
  atmosphere.filter.frequency.setTargetAtTime(config.filter, context.currentTime, 0.8)
  atmosphere.noiseGain.gain.setTargetAtTime(config.noise, context.currentTime, 0.8)
}

export function playGameCue(cue: Cue) {
  if (!enabled || !context || !master || context.state !== 'running') return
  const [start, end] = frequencies[cue]
  const duration = cue === 'victory' ? 0.7 : cue === 'taxi' ? 0.55 : 0.2
  const osc = context.createOscillator()
  const envelope = context.createGain()
  const now = context.currentTime
  osc.type = cue === 'failure' || cue === 'taxi' ? 'triangle' : 'sine'
  osc.frequency.setValueAtTime(start, now)
  osc.frequency.exponentialRampToValueAtTime(end, now + duration)
  envelope.gain.setValueAtTime(0.0001, now)
  envelope.gain.exponentialRampToValueAtTime(cue === 'step' ? 0.075 : 0.16, now + 0.025)
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration)
  osc.connect(envelope).connect(master)
  osc.start(now)
  osc.stop(now + duration + 0.03)
  osc.onended = () => { osc.disconnect(); envelope.disconnect() }
  if (cue === 'step' && atmosphere?.noise.buffer) {
    const texture = context.createBufferSource()
    const filter = context.createBiquadFilter()
    const gain = context.createGain()
    texture.buffer = atmosphere.noise.buffer
    filter.type = 'bandpass'
    filter.frequency.value = 900
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09)
    texture.connect(filter).connect(gain).connect(master)
    texture.start(now, Math.random())
    texture.stop(now + 0.1)
    texture.onended = () => { texture.disconnect(); filter.disconnect(); gain.disconnect() }
  }
}
