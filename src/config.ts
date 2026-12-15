import 'dotenv/config'

export const {
  PAYLOAD_SECRET = '',
  NODE_ENV,
  R2_ENDPOINT = '',
  R2_ACCESS_KEY_ID = '',
  R2_SECRET_ACCESS_KEY = '',
  R2_BUCKET = '',
  LOCAL_USER_EMAIL = '',
  LOCAL_USER_PASSWORD = '',
} = process.env

function uriDeBase() {
  return process.env.DATABASE_URI || process.env.DATABASE_URL || ''
}

export const DATABASE_URI = uriDeBase()

export const HIDE_API_URL = NODE_ENV === 'production'
