import express from 'express'
import { login } from '../../controllers/auth/auth.controller.js'

const router = express.Router();

// There is no public registration: accounts are created by an administrator
// through POST /api/securities/users.
router.post('/login', login)

export default router
