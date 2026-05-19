import db from '../db/client.js'
import { leaderboardCache } from '../cache/lru.js'

const RANK_QUERY = `
  SELECT rank FROM (
    SELECT player_id, RANK() OVER (ORDER BY MAX(score) DESC) AS rank
    FROM scores
    GROUP BY player_id
  ) WHERE player_id = ?
`

function insertScore(playerId, score) {
  db.prepare('INSERT INTO scores (player_id, score) VALUES (?, ?)').run(playerId, score)
  leaderboardCache.delete('leaderboard')
  const row = db.prepare(RANK_QUERY).get(playerId)
  return row ? row.rank : null
}

export default async function scoreRoute(fastify) {
  const newHandler = async (request, reply) => {
    const { player_id, score } = request.body ?? {}
    if (!player_id || score == null) {
      return reply.badRequest('Missing player_id or score')
    }

    const player = db.prepare('SELECT id FROM players WHERE id = ?').get(player_id)
    if (!player) return reply.notFound('Player not found')

    const rank = insertScore(player_id, score)
    return { success: true, player_id, score, rank }
  }

  // Legacy handler — accepts old {player, score} shape, looks up by name
  const legacyHandler = async (request, reply) => {
    const { player, player_id, score } = request.body ?? {}
    if (score == null) return reply.badRequest('Missing score')

    // If new shape is used on legacy route, delegate
    if (player_id) {
      const p = db.prepare('SELECT id FROM players WHERE id = ?').get(player_id)
      if (!p) return reply.notFound('Player not found')
      const rank = insertScore(player_id, score)
      return { success: true, player_id, score, rank }
    }

    if (!player) return reply.badRequest('Missing player or player_id')

    // Look up by name (best-effort), create ephemeral record if needed
    let row = db.prepare('SELECT id FROM players WHERE name = ? LIMIT 1').get(player)
    if (!row) {
      const id = crypto.randomUUID()
      db.prepare(
        "INSERT INTO players (id, name, country, gender, age_group) VALUES (?, ?, 'Unknown', 'prefer-not-to-say', '18_34')"
      ).run(id, player.slice(0, 80))
      row = { id }
    }

    const rank = insertScore(row.id, score)
    return { success: true, player, score, rank }
  }

  fastify.post('/api/score', {
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
  }, newHandler)

  fastify.post('/score', {
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
  }, legacyHandler)
}
