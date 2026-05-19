import db from '../db/client.js'

const bodySchema = {
  type: 'object',
  required: ['name', 'country', 'gender', 'age'],
  properties: {
    name:    { type: 'string', minLength: 2, maxLength: 80 },
    country: { type: 'string', minLength: 1, maxLength: 80 },
    gender:  { type: 'string', enum: ['male', 'female', 'non-binary', 'prefer-not-to-say'] },
    age:     { type: 'integer', minimum: 1, maximum: 120 },
  },
  additionalProperties: false,
}

function ageGroup(age) {
  if (age < 18)  return 'under_18'
  if (age < 35)  return '18_34'
  if (age < 55)  return '35_54'
  return '55_plus'
}

function sanitize(str) {
  return str.replace(/[<>&"]/g, '')
}

export default async function profileRoute(fastify) {
  fastify.post('/api/profile', {
    config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    schema: { body: bodySchema },
  }, async (request, reply) => {
    const { name, country, gender, age } = request.body
    const cleanName = sanitize(name)
    const playerId = crypto.randomUUID()
    const ag = ageGroup(age)

    try {
      db.prepare(
        'INSERT INTO players (id, name, country, gender, age_group) VALUES (?, ?, ?, ?, ?)'
      ).run(playerId, cleanName, country, gender, ag)
    } catch (err) {
      // Unique constraint or other DB error
      fastify.log.error(err)
      return reply.internalServerError('Could not create profile')
    }

    return { player_id: playerId, rank: 0 }
  })

  fastify.get('/api/profile/:player_id', {
    config: { rateLimit: { max: 60, timeWindow: '1 minute' } },
  }, async (request, reply) => {
    const row = db.prepare('SELECT * FROM players WHERE id = ?').get(request.params.player_id)
    if (!row) return reply.notFound('Player not found')
    return {
      player_id: row.id,
      name: row.name,
      country: row.country,
      gender: row.gender,
      age_group: row.age_group,
      created_at: row.created_at,
    }
  })
}
