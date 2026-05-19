import './instrument.js'
import * as Sentry from '@sentry/node'
import Fastify from 'fastify'
import cors from '@fastify/cors'

import sensiblePlugin from './middleware/sensible.js'
import compressPlugin from './middleware/compress.js'
import helmetPlugin from './middleware/helmet.js'
import etagPlugin from './middleware/etag.js'
import rateLimiterPlugin from './middleware/rateLimiter.js'

import pingRoute from './routes/ping.js'
import leaderboardRoute from './routes/leaderboard.js'
import scoreRoute from './routes/score.js'
import profileRoute from './routes/profile.js'
import healthRoute from './routes/health.js'
import buildVersionRoute from './routes/buildVersion.js'

const fastify = Fastify({ logger: true, trustProxy: true })

await fastify.register(cors, {
  origin: [
    /\.github\.io$/,
    'https://imagineafrica.site',
    'http://localhost:3000',
    'http://localhost:8080',
  ],
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
})

Sentry.setupFastifyErrorHandler(fastify)

await fastify.register(sensiblePlugin)
await fastify.register(compressPlugin)
await fastify.register(helmetPlugin)
await fastify.register(etagPlugin)
await fastify.register(rateLimiterPlugin)

fastify.register(pingRoute)
fastify.register(leaderboardRoute)
fastify.register(scoreRoute)
fastify.register(profileRoute)
fastify.register(healthRoute)
fastify.register(buildVersionRoute)

fastify.get('/debug-sentry', function() {
  throw new Error('Sentry test error from Imaginarium backend')
})

const port = Number(process.env.PORT) || 3000
try {
  await fastify.listen({ port, host: '0.0.0.0' })
} catch (err) {
  fastify.log.error(err)
  process.exit(1)
}
