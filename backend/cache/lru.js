import { LRUCache } from 'lru-cache'

export const leaderboardCache = new LRUCache({ max: 1, ttl: 30_000 })
export const buildVersionCache = new LRUCache({ max: 1, ttl: 300_000, allowStale: true })

let hits = 0
let misses = 0

export function recordHit() { hits++ }
export function recordMiss() { misses++ }
export function getCacheStats() {
  const total = hits + misses
  return { hits, misses, hit_rate: total === 0 ? 0 : Math.round((hits / total) * 100) / 100 }
}
