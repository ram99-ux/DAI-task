import express from 'express'
import cors from 'cors'
import bodyParser from 'body-parser'
import { router } from './routes/index.js'

const app = express()
app.use(cors())
app.use(bodyParser.json())
app.use(router)