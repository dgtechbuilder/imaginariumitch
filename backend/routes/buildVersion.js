export default async function buildVersionRoute(fastify) {
  fastify.get('/api/build-version', {
    config: { rateLimit: { max: 60, timeWindow: '1 minute' } },
  }, async (_request, reply) => {
    const hash = (process.env.RENDER_GIT_COMMIT || process.env.BUILD_HASH || 'dev').slice(0, 7)
    const version = new Date().toISOString().slice(0, 10)
    reply.header('Cache-Control', 'public, max-age=300')
    return { version, hash }
  })
}
