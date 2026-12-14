import { createHmac, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { PAYLOAD_SECRET } from '@/config'

const COOKIE_POSTULANTE = 'postulante'
const MAX_AGE_SEGUNDOS = 60 * 60 * 4

function firmarFut(fut: string) {
  return createHmac('sha256', PAYLOAD_SECRET).update(fut).digest('base64url')
}

export async function guardarSesionPostulante(fut: string) {
  const store = await cookies()

  store.set(COOKIE_POSTULANTE, `${fut}.${firmarFut(fut)}`, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_SEGUNDOS,
    secure: process.env.NODE_ENV === 'production',
  })
}

export async function leerFutPostulante() {
  const store = await cookies()
  const raw = store.get(COOKIE_POSTULANTE)?.value

  if (!raw) {
    return null
  }

  const separador = raw.lastIndexOf('.')

  if (separador <= 0) {
    return null
  }

  const fut = raw.slice(0, separador)
  const firma = raw.slice(separador + 1)
  const esperada = firmarFut(fut)
  const firmaBuffer = Buffer.from(firma)
  const esperadaBuffer = Buffer.from(esperada)

  if (firmaBuffer.length !== esperadaBuffer.length || !timingSafeEqual(firmaBuffer, esperadaBuffer)) {
    return null
  }

  return fut
}

export async function borrarSesionPostulante() {
  const store = await cookies()
  store.delete(COOKIE_POSTULANTE)
}

const COOKIE_PUESTO = 'puesto-examen'
const MAX_AGE_PUESTO = 60 * 60 * 24 * 365

export async function guardarPuestoTablet(codigo: string) {
  const store = await cookies()

  store.set(COOKIE_PUESTO, `${codigo}.${firmarFut(codigo)}`, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_PUESTO,
    secure: process.env.NODE_ENV === 'production',
  })
}

export async function leerPuestoTablet() {
  const store = await cookies()
  const raw = store.get(COOKIE_PUESTO)?.value

  if (!raw) {
    return null
  }

  const separador = raw.lastIndexOf('.')

  if (separador <= 0) {
    return null
  }

  const codigo = raw.slice(0, separador)
  const firma = raw.slice(separador + 1)
  const esperada = firmarFut(codigo)
  const firmaBuffer = Buffer.from(firma)
  const esperadaBuffer = Buffer.from(esperada)

  if (firmaBuffer.length !== esperadaBuffer.length || !timingSafeEqual(firmaBuffer, esperadaBuffer)) {
    return null
  }

  return codigo
}

export async function borrarPuestoTablet() {
  const store = await cookies()
  store.delete(COOKIE_PUESTO)
}
