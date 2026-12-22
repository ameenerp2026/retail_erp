import 'dotenv/config'
import app from './app.js'
import prisma from './config/prisma.js'
import { getCorsOrigins, getPort, isProduction } from './config/env.js'
import { getJwtSecret } from './config/jwt.js'

const SHUTDOWN_TIMEOUT_MS = 10_000

// Refuse to start when the server cannot verify tokens safely.
getJwtSecret()

if (isProduction && getCorsOrigins().length === 0) {
  console.warn('CORS_ORIGINS is not set: browsers on another origin cannot call this API.')
}

const port = getPort()
const server = app.listen(port, (error?: Error) => {
  if (error) {
    console.error('Server failed to start:', error)
    process.exit(1)
  }
  console.log(`Server listening on port ${port}`)
})

// Finish running requests before stopping, so a deployment does not cut them off.
const shutdown = () => {
  setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref()
  server.close(async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
