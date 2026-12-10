import { R2_ACCESS_KEY_ID, R2_BUCKET, R2_ENDPOINT, R2_SECRET_ACCESS_KEY } from '@/config'
import { s3Storage } from '@payloadcms/storage-s3'
import { Archivo } from '../collections/archivo'
import { ImagenPregunta } from '../collections/imagen-pregunta'

const endpoint = R2_ENDPOINT
const accessKeyId = R2_ACCESS_KEY_ID
const secretAccessKey = R2_SECRET_ACCESS_KEY
const bucket = R2_BUCKET

export function createStoragePlugin() {
  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) {
    return null
  }

  return s3Storage({
    collections: {
      [Archivo.slug]: {
        prefix: 'archivos',
      },
      [ImagenPregunta.slug]: {
        prefix: 'imagenes-preguntas',
      },
    },
    config: {
      region: 'auto',
      endpoint,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    },
    bucket,
  })
}
