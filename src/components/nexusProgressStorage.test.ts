import { describe, expect, it } from 'vitest'
import { createExplorationProgress, exploreStation } from './nexusExploration'
import { loadExplorationProgress, saveExplorationProgress, loadMissionProgress, saveMissionProgress } from './nexusProgressStorage'
import { activateCore, createMission } from './nexusMission'

describe('nexus progress storage', () => {
  it('saves unlocked abilities and ignores invalid or duplicate core identifiers', () => {
    let saved = ''
    const storage = { getItem: () => saved, setItem: (_key: string, value: string) => { saved = value }, removeItem: () => undefined }
    saveMissionProgress(storage, activateCore(createMission(), 'wind'))
    expect(loadMissionProgress(storage).activeCoreIds).toEqual(['wind'])
    saved = '["wind","invalid","wind"]'
    expect(loadMissionProgress(storage).activeCoreIds).toEqual(['wind'])
  })
  it('falls back to a fresh progress object when saved data is malformed', () => {
    const storage = { getItem: () => '{bad json', setItem: () => undefined, removeItem: () => undefined }
    expect(loadExplorationProgress(storage)).toEqual(createExplorationProgress())
  })

  it('recovers saved explored stations', () => {
    let saved = ''
    const storage = { getItem: () => saved, setItem: (_key: string, value: string) => { saved = value }, removeItem: () => undefined }
    saveExplorationProgress(storage, exploreStation(createExplorationProgress(), 'wind'))
    expect(loadExplorationProgress(storage).exploredStationIds).toEqual(['wind'])
  })
})
