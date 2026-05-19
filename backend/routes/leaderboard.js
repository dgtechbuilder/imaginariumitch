import db from '../db/client.js'
import { leaderboardCache, recordHit, recordMiss } from '../cache/lru.js'

const LEADERBOARD_QUERY = `
  SELECT
    p.name    AS player,
    p.country AS country,
    MAX(s.score) AS score,
    RANK() OVER (ORDER BY MAX(s.score) DESC) AS rank
  FROM scores s
  JOIN players p ON p.id = s.player_id
  GROUP BY s.player_id
  ORDER BY score DESC
  LIMIT 10
`

function fetchLeaderboard(reply) {
  const cached = leaderboardCache.get('leaderboard')
  if (cached) {
    recordHit()
    reply.header('X-Cache', 'HIT')
    return cached
  }

  recordMiss()
  const rows = db.prepare(LEADERBOARD_QUERY).all()
  leaderboardCache.set('leaderboard', rows)
  reply.header('X-Cache', 'MISS')
  return rows
}

export default async function leaderboardRoute(fastify) {
  const handler = async (_request, reply) => {
    reply.header('Cache-Control', 'public, max-age=30, stale-while-revalidate=60')
    const rows = fetchLeaderboard(reply)
    return { leaderboard: rows, total: rows.length }
  }

  // New canonical route
  fastify.get('/api/leaderboard', {
    config: { rateLimit: { max: 60, timeWindow: '1 minute' } },
  }, handler)

  // Legacy alias — preserves existing Playwright tests
  fastify.get('/leaderboard', {
    config: { rateLimit: { max: 60, timeWindow: '1 minute' } },
  }, handler)
}
