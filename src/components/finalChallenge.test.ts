import { describe, expect, it } from 'vitest'
import { createFinalChallenge, playResonance, resonanceSequence } from './finalChallenge'

describe('central resonance challenge', () => {
  it('completes only after the four stages and keeps progress on a wrong choice', () => {
    const first = playResonance(createFinalChallenge(), 0)
    const wrong = playResonance(first, 2)
    expect(wrong).toEqual({ step: 1, mistakes: 1, complete: false })
    const complete = resonanceSequence.slice(1).reduce((state, choice) => playResonance(state, choice), wrong)
    expect(complete.complete).toBe(true)
    expect(playResonance(complete, 1)).toBe(complete)
  })
})
