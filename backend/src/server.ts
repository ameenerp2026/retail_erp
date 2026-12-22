import 'dotenv/config'
import app from './app.js'
import { getJwtSecret } from './config/jwt.js'

const PORT = 5000

// Refuse to start when the server cannot verify tokens safely.
getJwtSecret()

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
