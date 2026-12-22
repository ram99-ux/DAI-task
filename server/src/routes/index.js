import { Router } from 'express'
import { authRouter } from './auth.routes.js'
import { userRouter } from './user.routes.js'
import { taskRouter } from './task.routes.js'
import { notificationRouter } from './notification.routes.js'

export const apiRouter = Router()

apiRouter.get('/health', function (req, res) {
  return res.json({
    success: true,
    data: { status: 'ok', uptime: process.uptime() }
  })
})

apiRouter.use('/auth', authRouter)
apiRouter.use('/users', userRouter)
apiRouter.use('/tasks', taskRouter)
apiRouter.use('/notifications', notificationRouter)
