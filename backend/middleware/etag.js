import fp from 'fastify-plugin'
import etag from '@fastify/etag'

export default fp(async (fastify) => {
  await fastify.register(etag, { algorithm: 'fnv1a', weak: true })
})
