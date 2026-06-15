const https = require('https')
const fs = require('fs')
const path = require('path')

const BASE_URL = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights'

const FILES = [
  'ssd_mobilenetv1_model-weights_manifest.json',
  'ssd_mobilenetv1_model-shard1',
  'ssd_mobilenetv1_model-shard2',
  'face_landmark_68_model-weights_manifest.json',
  'face_landmark_68_model-shard1',
  'face_recognition_model-weights_manifest.json',
  'face_recognition_model-shard1',
  'face_recognition_model-shard2'
]

const MODELS_DIR = path.join(__dirname, 'public', 'models')

if (!fs.existsSync(MODELS_DIR)) {
  fs.mkdirSync(MODELS_DIR, { recursive: true })
}

function downloadFile(filename) {
  return new Promise((resolve, reject) => {
    const dest = path.join(MODELS_DIR, filename)
    console.log(`Downloading ${filename}...`)

    function get(url) {
      https.get(url, (response) => {
        if (response.statusCode === 301 || response.statusCode === 302) {
          return get(response.headers.location)
        }
        const file = fs.createWriteStream(dest)
        response.pipe(file)
        file.on('finish', () => {
          file.close()
          const size = fs.statSync(dest).size
          console.log(`Done: ${filename} (${(size/1024).toFixed(1)} KB)`)
          resolve()
        })
      }).on('error', (err) => {
        fs.unlink(dest, () => {})
        reject(err)
      })
    }

    get(`${BASE_URL}/${filename}`)
  })
}

async function downloadAll() {
  console.log('Downloading face-api.js models...')
  for (const file of FILES) {
    await downloadFile(file)
  }
  console.log('All models downloaded successfully!')
}

downloadAll().catch(console.error)
