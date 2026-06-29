const express = require('express')
const multer = require('multer')
const cors = require('cors')
const path = require('path')
const fs = require('fs')
const { v4: uuidv4 } = require('uuid')

const app = express()
const PORT = 3005
const UPLOADS = path.join(__dirname, 'uploads')

if (!fs.existsSync(UPLOADS)) fs.mkdirSync(UPLOADS, { recursive: true })

app.use(cors())
app.use(express.json())
app.use('/uploads', express.static(UPLOADS))

const storage = multer.diskStorage({
  destination: UPLOADS,
  filename(req, file, cb) {
    const ext = path.extname(file.originalname)
    cb(null, uuidv4() + ext)
  }
})
const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } })

// List all models
app.get('/api/models', (req, res) => {
  const files = fs.readdirSync(UPLOADS).map(f => {
    const stat = fs.statSync(path.join(UPLOADS, f))
    return {
      id: f,
      name: Buffer.from(f.split('.')[0] || f, 'utf-8').toString(),
      size: stat.size,
      uploadedAt: stat.mtime.toISOString()
    }
  })
  res.json(files)
})

// Upload model
app.post('/api/upload', upload.single('model'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: '请选择模型文件' })
  res.json({
    id: req.file.filename,
    name: req.file.originalname,
    size: req.file.size,
    url: `/uploads/${req.file.filename}`
  })
})

// Delete model
app.delete('/api/models/:id', (req, res) => {
  const filePath = path.join(UPLOADS, req.params.id)
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: '模型不存在' })
  fs.unlinkSync(filePath)
  res.json({ ok: true })
})

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`))
