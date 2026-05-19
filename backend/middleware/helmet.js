import fp from 'fastify-plugin'
import helmet from '@fastify/helmet'

export default fp(async (fastify) => {
  await fastify.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", 'https://cdn.mxpnl.com', 'https://browser.sentry-cdn.com', "'unsafe-inline'"],
        connectSrc: ["'self'", 'https://imaginariumitch.onrender.com', 'https://*.sentry.io', 'https://api.mixpanel.com'],
        workerSrc: ["'self'", 'blob:'],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
    hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
    // Unity WebGL loads cross-origin resources
    crossOriginEmbedderPolicy: false,
  })
})
