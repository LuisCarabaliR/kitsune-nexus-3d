import { createExplorationProgress, type ExplorationProgress } from './nexusExploration'
import type { Station } from '../data/stations'
import { createMission, type NexusMission } from './nexusMission'

const storageKey = 'kitsune-nexus-exploration-v1'
const missionKey = 'kitsune-nexus-cores-v1'
type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function isStationId(value: unknown): value is Station['id'] {
  return value === 'neon' || value === 'wind' || value === 'mecha'
}

export function loadExplorationProgress(storage: StorageLike): ExplorationProgress {
  try {
    const raw = storage.getItem(storageKey)
    if (!raw) return createExplorationProgress()
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as ExplorationProgress).exploredStationIds)) return createExplorationProgress()
    const exploredStationIds = (parsed as ExplorationProgress).exploredStationIds.filter(isStationId)
    return { exploredStationIds: [...new Set(exploredStationIds)] }
  } catch {
    return createExplorationProgress()
  }
}

export function saveExplorationProgress(storage: StorageLike, progress: ExplorationProgress): void {
  storage.setItem(storageKey, JSON.stringify(progress))
}

export function clearExplorationProgress(storage: StorageLike): void {
  storage.removeItem(storageKey)
}

export function loadMissionProgress(storage: StorageLike): NexusMission {
  try {
    const raw = storage.getItem(missionKey)
    if (!raw) return createMission()
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return createMission()
    return { activeCoreIds: [...new Set(parsed.filter(isStationId))] }
  } catch { return createMission() }
}
export function saveMissionProgress(storage: StorageLike, mission: NexusMission): void {
  try { storage.setItem(missionKey, JSON.stringify(mission.activeCoreIds)) } catch { /* Continue playing without storage. */ }
}
