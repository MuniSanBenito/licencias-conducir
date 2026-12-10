import type { Payload } from 'payload'
import { DATABASE_URI, LOCAL_USER_EMAIL, LOCAL_USER_PASSWORD } from '@/config'
import { PREGUNTAS_MUESTRA } from './preguntas-muestra'

const COLECCIONES_ACCESO = ['usuario', 'dev'] as const

function esBaseLocal() {
  return DATABASE_URI.startsWith('file:')
}

async function asegurarUsuario(payload: Payload, collection: (typeof COLECCIONES_ACCESO)[number]) {
  if (!LOCAL_USER_EMAIL || !LOCAL_USER_PASSWORD) {
    return
  }

  const existente = await payload.find({
    collection,
    where: { email: { equals: LOCAL_USER_EMAIL } },
    limit: 1,
    overrideAccess: true,
  })

  if (existente.totalDocs > 0) {
    return
  }

  await payload.create({
    collection,
    data: {
      email: LOCAL_USER_EMAIL,
      password: LOCAL_USER_PASSWORD,
    },
    overrideAccess: true,
  })
}

async function asegurarPreguntas(payload: Payload) {
  const existentes = await payload.count({
    collection: 'pregunta',
    overrideAccess: true,
  })

  if (existentes.totalDocs > 0) {
    return
  }

  for (const pregunta of PREGUNTAS_MUESTRA) {
    await payload.create({
      collection: 'pregunta',
      data: {
        tipo: pregunta.tipo,
        enunciado: pregunta.enunciado,
        activa: true,
        opciones: pregunta.opciones,
      },
      overrideAccess: true,
    })
  }
}

export async function asegurarDatosLocales(payload: Payload) {
  if (!esBaseLocal()) {
    return
  }

  for (const collection of COLECCIONES_ACCESO) {
    await asegurarUsuario(payload, collection)
  }

  await asegurarPreguntas(payload)
}
