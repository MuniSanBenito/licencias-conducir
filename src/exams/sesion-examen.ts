'use server'

import { PAYLOAD_SECRET } from '@/config'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { basePayload } from '@/web/libs/payload/server'
import {
  generarCodigoPuesto,
  hashCodigoPuesto,
  LARGO_CODIGO_PUESTO,
  normalizarCodigoPuesto,
  tabletEstaHabilitada,
} from './codigo-puesto'
import {
  DNI_PATTERN,
  faseExamen,
  FUT_PATTERN,
  normalizarDni,
  normalizarFut,
  slugDeNombre,
  TIPO_EXAMEN_UNICO,
  type FaseExamen,
} from './reglas'
import { borrarSesionPostulante, guardarPuestoTablet, leerPuestoTablet } from './sesion-postulante'

const VENTANA_PUESTO_MS = 90_000

export type EstadoTablet =
  | { habilitada: false }
  | { habilitada: true; puesto: string; nombre: string }

export type PuestoEnLinea = {
  codigo: string
  nombre: string
}

export type PuestoSala = {
  id: string
  nombre: string
  habilitado: boolean
  codigoPendiente: boolean
}

type ResultadoAviso = { ok: true; aviso: string } | { ok: false; error: string }

function revalidar(fut: string, tipo: string) {
  revalidatePath('/')
  revalidatePath('/escritorio')
  revalidatePath(`/examenes/${fut}`)
  revalidatePath(`/rendir/${fut}`)
  revalidatePath(`/rendir/${fut}/${tipo}`)
}

async function requireUser() {
  const headersStore = await headers()
  const auth = await basePayload.auth({ headers: headersStore })

  return auth.user
}

async function tramitePorCodigo(futCodigo: string) {
  const fut = normalizarFut(futCodigo)

  if (!FUT_PATTERN.test(fut)) {
    return { ok: false as const, error: 'El FUT es solo un número' }
  }

  const tramites = await basePayload.find({
    collection: 'fut',
    where: { fut: { equals: fut } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const doc = tramites.docs[0]

  if (!doc) {
    return { ok: false as const, error: 'No existe ese FUT' }
  }

  return { ok: true as const, fut, doc }
}

async function examenDelTramite(docId: string, examenId: string) {
  const examenes = await basePayload.find({
    collection: 'examen',
    where: { id: { equals: examenId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const examen = examenes.docs[0]
  const futId = examen && (typeof examen.fut === 'string' ? examen.fut : examen.fut?.id)

  if (!examen || futId !== docId) {
    return null
  }

  return examen
}

function puestoReciente(vistoEn: string | null | undefined, ahora: number) {
  if (!vistoEn) {
    return false
  }

  const momento = new Date(vistoEn).getTime()

  return !Number.isNaN(momento) && ahora - momento <= VENTANA_PUESTO_MS
}

async function codigoDePuestoLibre(base: string) {
  for (let intento = 0; intento < 5; intento += 1) {
    const codigo = intento === 0 ? base : `${base}-${intento + 1}`
    const existentes = await basePayload.find({
      collection: 'puesto',
      where: { codigo: { equals: codigo } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })

    if (existentes.docs.length === 0) {
      return codigo
    }
  }

  return null
}

async function claveSinUsar() {
  for (let intento = 0; intento < 5; intento += 1) {
    const clave = generarCodigoPuesto()
    const hash = hashCodigoPuesto(clave, PAYLOAD_SECRET)
    const existentes = await basePayload.find({
      collection: 'puesto',
      where: { codigoAcceso: { equals: hash } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })

    if (existentes.docs.length === 0) {
      return { clave, hash }
    }
  }

  return null
}

export async function crearPuestoConCodigo(nombre: string): Promise<
  { ok: true; nombre: string; clave: string } | { ok: false; error: string }
> {
  const user = await requireUser()

  if (!user) {
    return { ok: false, error: 'Tenés que iniciar sesión' }
  }

  const limpio = nombre.trim().replace(/\s+/g, ' ')
  const base = slugDeNombre(limpio)

  if (limpio.length < 2 || base.length < 2) {
    return { ok: false, error: 'Poné un nombre para el puesto' }
  }

  const codigo = await codigoDePuestoLibre(base)
  const acceso = await claveSinUsar()

  if (!codigo || !acceso) {
    return { ok: false, error: 'No se pudo generar el código. Intentá de nuevo.' }
  }

  await basePayload.create({
    collection: 'puesto',
    data: {
      codigo,
      nombre: limpio,
      codigoAcceso: acceso.hash,
      habilitado: false,
      vistoEn: new Date().toISOString(),
    },
    overrideAccess: true,
  })

  revalidatePath('/escritorio')

  return { ok: true, nombre: limpio, clave: acceso.clave }
}

export async function canjearCodigoTablet(clave: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const codigo = normalizarCodigoPuesto(clave)

  if (codigo.length !== LARGO_CODIGO_PUESTO) {
    return { ok: false, error: 'El código no sirve.' }
  }

  const puestos = await basePayload.find({
    collection: 'puesto',
    where: { codigoAcceso: { equals: hashCodigoPuesto(codigo, PAYLOAD_SECRET) } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const puesto = puestos.docs[0]

  if (!puesto) {
    return { ok: false, error: 'El código no sirve.' }
  }

  await basePayload.update({
    collection: 'puesto',
    id: puesto.id,
    data: {
      codigoAcceso: null,
      habilitado: true,
      vistoEn: new Date().toISOString(),
    },
    overrideAccess: true,
  })
  await guardarPuestoTablet(puesto.codigo)
  revalidatePath('/')

  return { ok: true }
}

export async function deshabilitarPuesto(id: string): Promise<ResultadoAviso> {
  const user = await requireUser()

  if (!user) {
    return { ok: false, error: 'Tenés que iniciar sesión' }
  }

  await basePayload.update({
    collection: 'puesto',
    id,
    data: { habilitado: false, codigoAcceso: null },
    overrideAccess: true,
  })
  revalidatePath('/')
  revalidatePath('/escritorio')

  return { ok: true, aviso: 'Tablet deshabilitada. Tiene que ingresar un código nuevo.' }
}

export async function listarPuestosSala(): Promise<PuestoSala[]> {
  const user = await requireUser()

  if (!user) {
    return []
  }

  const puestos = await basePayload.find({
    collection: 'puesto',
    sort: 'nombre',
    limit: 50,
    depth: 0,
    overrideAccess: true,
  })

  return puestos.docs.map((puesto) => ({
    id: puesto.id,
    nombre: puesto.nombre,
    habilitado: tabletEstaHabilitada(puesto.habilitado),
    codigoPendiente: Boolean(puesto.codigoAcceso),
  }))
}

export async function puestoDeTabletHabilitada() {
  const codigo = await leerPuestoTablet()

  if (!codigo) {
    return null
  }

  const puestos = await basePayload.find({
    collection: 'puesto',
    where: { codigo: { equals: codigo } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const puesto = puestos.docs[0]

  if (!puesto || !tabletEstaHabilitada(puesto.habilitado)) {
    return null
  }

  return { codigo: puesto.codigo, nombre: puesto.nombre }
}

export async function estadoTablet(): Promise<EstadoTablet> {
  const codigo = await leerPuestoTablet()

  if (!codigo) {
    return { habilitada: false }
  }

  const puestos = await basePayload.find({
    collection: 'puesto',
    where: { codigo: { equals: codigo } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const puesto = puestos.docs[0]

  if (!puesto || !tabletEstaHabilitada(puesto.habilitado)) {
    return { habilitada: false }
  }

  await basePayload.update({
    collection: 'puesto',
    id: puesto.id,
    data: { vistoEn: new Date().toISOString() },
    overrideAccess: true,
  })

  return { habilitada: true, puesto: puesto.codigo, nombre: puesto.nombre }
}

export async function listarPuestosEnLinea(): Promise<PuestoEnLinea[]> {
  const user = await requireUser()

  if (!user) {
    return []
  }

  const desde = new Date(Date.now() - VENTANA_PUESTO_MS).toISOString()
  const puestos = await basePayload.find({
    collection: 'puesto',
    where: { vistoEn: { greater_than: desde } },
    sort: 'nombre',
    limit: 30,
    depth: 0,
    overrideAccess: true,
  })
  const lista: PuestoEnLinea[] = []

  for (const puesto of puestos.docs) {
    lista.push({ codigo: puesto.codigo, nombre: puesto.nombre })
  }

  return lista
}

export async function completarDni(futCodigo: string, dni: string): Promise<ResultadoAviso> {
  const user = await requireUser()

  if (!user) {
    return { ok: false, error: 'Tenés que iniciar sesión' }
  }

  const normalizado = normalizarDni(dni)

  if (!DNI_PATTERN.test(normalizado)) {
    return { ok: false, error: 'El DNI debe tener 7 u 8 números' }
  }

  const tramite = await tramitePorCodigo(futCodigo)

  if (!tramite.ok) {
    return tramite
  }

  await basePayload.update({
    collection: 'fut',
    id: tramite.doc.id,
    data: { dni: normalizado },
    overrideAccess: true,
  })

  revalidar(tramite.fut, TIPO_EXAMEN_UNICO)

  return { ok: true, aviso: 'DNI guardado' }
}

export async function habilitarExamen(input: {
  fut: string
  examenId: string
  puesto: string
  verificado: boolean
}): Promise<ResultadoAviso> {
  const user = await requireUser()

  if (!user) {
    return { ok: false, error: 'Tenés que iniciar sesión' }
  }

  if (input.verificado !== true) {
    return { ok: false, error: 'Confirmá que verificaste el DNI, el nombre y las categorías.' }
  }

  const tramite = await tramitePorCodigo(input.fut)

  if (!tramite.ok) {
    return tramite
  }

  if (!tramite.doc.dni) {
    return { ok: false, error: 'Cargá el DNI antes de habilitar el examen.' }
  }

  const examen = await examenDelTramite(tramite.doc.id, input.examenId)

  if (!examen) {
    return { ok: false, error: 'El examen no corresponde a este FUT' }
  }

  if (examen.estado !== 'pendiente') {
    return { ok: false, error: 'Este examen ya fue enviado' }
  }

  if (faseExamen(examen.fase, examen.abierto, examen.estado) !== 'preparado') {
    return { ok: false, error: 'Este examen ya fue habilitado.' }
  }

  const codigo = slugDeNombre(input.puesto)
  const puestos = await basePayload.find({
    collection: 'puesto',
    where: { codigo: { equals: codigo } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const puesto = puestos.docs[0]

  if (!puesto || !puestoReciente(puesto.vistoEn, Date.now())) {
    return { ok: false, error: 'Esa tablet no está en la pantalla de espera.' }
  }

  const ocupados = await basePayload.find({
    collection: 'examen',
    where: {
      and: [
        { puesto: { equals: codigo } },
        { estado: { equals: 'pendiente' } },
        { fase: { in: ['habilitado', 'en_curso', 'pausado'] } },
        { id: { not_equals: examen.id } },
      ],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  if (ocupados.docs.length > 0) {
    return { ok: false, error: 'Esa tablet ya tiene otro examen asignado.' }
  }

  const ahora = new Date().toISOString()

  await basePayload.update({
    collection: 'examen',
    id: examen.id,
    data: {
      fase: 'habilitado',
      abierto: true,
      puesto: codigo,
      actividadEn: ahora,
    },
    overrideAccess: true,
  })

  revalidar(tramite.fut, examen.tipo)

  return { ok: true, aviso: `Examen habilitado en ${puesto.nombre}. La persona toca Comenzar.` }
}

async function cambiarFase(
  futCodigo: string,
  examenId: string,
  desde: FaseExamen,
  hacia: FaseExamen,
  abierto: boolean,
  aviso: string,
): Promise<ResultadoAviso> {
  const user = await requireUser()

  if (!user) {
    return { ok: false, error: 'Tenés que iniciar sesión' }
  }

  const tramite = await tramitePorCodigo(futCodigo)

  if (!tramite.ok) {
    return tramite
  }

  const examen = await examenDelTramite(tramite.doc.id, examenId)

  if (!examen) {
    return { ok: false, error: 'El examen no corresponde a este FUT' }
  }

  if (faseExamen(examen.fase, examen.abierto, examen.estado) !== desde) {
    return { ok: false, error: 'El examen no está en esa instancia.' }
  }

  await basePayload.update({
    collection: 'examen',
    id: examen.id,
    data: {
      fase: hacia,
      abierto,
      actividadEn: new Date().toISOString(),
      ...(hacia === 'preparado' ? { puesto: null } : {}),
    },
    overrideAccess: true,
  })

  revalidar(tramite.fut, examen.tipo)

  return { ok: true, aviso }
}

export async function pausarExamen(fut: string, examenId: string) {
  return cambiarFase(
    fut,
    examenId,
    'en_curso',
    'pausado',
    false,
    'Examen pausado. Las respuestas guardadas se conservan.',
  )
}

export async function reanudarExamen(fut: string, examenId: string) {
  return cambiarFase(fut, examenId, 'pausado', 'en_curso', true, 'Examen reanudado en la misma tablet.')
}

export async function cancelarHabilitacion(fut: string, examenId: string) {
  return cambiarFase(
    fut,
    examenId,
    'habilitado',
    'preparado',
    false,
    'Habilitación cancelada.',
  )
}

export async function cerrarSesionTablet() {
  await borrarSesionPostulante()
  revalidatePath('/')
}
