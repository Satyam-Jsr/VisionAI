require('dotenv').config()
const express = require('express')
const cors = require('cors')
const path = require('path')

const interviewRouter = require('./routes/interview')

const app = express()
app.use(cors())
app.use(express.json())

app.use('/interview', interviewRouter)

const PORT = process.env.PORT || 4000
app.listen(PORT, ()=> console.log(`server listening on port ${PORT}`))
