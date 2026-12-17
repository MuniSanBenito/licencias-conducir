import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import 'dotenv/config'

const rutaUri = join(tmpdir(), 'licencias-conducir-mongo-uri')

try {
  const uri = readFileSync(rutaUri, 'utf8').trim()

  if (uri.startsWith('mongodb://') || uri.startsWith('mongodb+srv://')) {
    process.env.DATABASE_URI = uri
    delete process.env.DATABASE_URL
  }
} catch {
  // The suite can still point DATABASE_URI_TEST at an external Mongo.
  if (process.env.DATABASE_URI_TEST) {
    process.env.DATABASE_URI = process.env.DATABASE_URI_TEST
    delete process.env.DATABASE_URL
  }
}

if (!process.env.PAYLOAD_SECRET) {
  process.env.PAYLOAD_SECRET = 'test-secret-for-integration'
}
