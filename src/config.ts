import 'dotenv/config'

export const {
  PAYLOAD_SECRET = '',
  NODE_ENV,
  R2_ENDPOINT = '',
  R2_ACCESS_KEY_ID = '',
  R2_SECRET_ACCESS_KEY = '',
  R2_BUCKET = '',
} = process.env

function uriDeBase() {
  // Coolify inyecta la conexión como DATABASE_URL. El resto de la app lee DATABASE_URI.
  return process.env.DATABASE_URI || process.env.DATABASE_URL || ''
}

export const DATABASE_URI = uriDeBase()

export const HIDE_API_URL = NODE_ENV === 'production'
