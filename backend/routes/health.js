import db from '../db/client.js'
import { getCacheStats, leaderboardCache } from '../cache/lru.js'

const startTime = Date.now()

export default async function healthRoute(fastify) {
  fastify.get('/api/health', {
    config: { rateLimit: { max: 60, timeWindow: '1 minute' } },
  }, async (_request, reply) => {
    let dbStatus = 'ok'
    let playerCount = 0
    let scoreCount = 0

    try {
      db.prepare('SELECT 1').get()
      playerCount = db.prepare('SELECT COUNT(*) AS n FROM players').get().n
      scoreCount  = db.prepare('SELECT COUNT(*) AS n FROM scores').get().n
    } catch {
      dbStatus = 'degraded'
    }

    const cacheStats = getCacheStats()
    const ttlRemaining = leaderboardCache.getRemainingTTL('leaderboard')

    reply.header('Cache-Control', 'no-store')
    return {
      status: 'ok',
      uptime_seconds: Math.floor((Date.now() - startTime) / 1000),
      db: { status: dbStatus, player_count: playerCount, score_count: scoreCount },
      cache: { leaderboard_ttl_remaining_ms: ttlRemaining, ...cacheStats },
      timestamp: new Date().toISOString(),
    }
  })
}
