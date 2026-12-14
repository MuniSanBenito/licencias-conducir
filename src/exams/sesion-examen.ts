'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import type { Examan, Fut } from '@/payload-types'
import { basePayload } from '@/web/libs/payload/server'
import { listarCategoriasCon } from './categorias-examen'
import {
  DNI_PATTERN,
  etiquetasCategorias,
  faseExamen,
  FUT_PATTERN,
  identidadParcial,
  nombresDeCategorias,
  normalizarDni,
  normalizarFut,
  slugDeNombre,
  TIPO_EXAMEN_UNICO,
  type FaseExamen,
} from './reglas'
import {
  borrarPuestoTablet,
  borrarSesionPostulante,
  guardarPuestoTablet,
  guardarSesionPostulante,
  leerPuestoTablet,
} from './sesion-postulante'

const VENTANA_PUESTO_MS = 90_000

export type ExamenTablet = {
  id: string
  fut: string
  tipo: string
  fase: 'habilitado' | 'en_curso' | 'pausado'
  identidad: string
  categorias: string
  href: string
}

export type EstadoTablet =
  | { puesto: null }
  | { puesto: string; nombre: string; examen: ExamenTablet | null }

export type PuestoEnLinea = {
  codigo: string
  nombre: string
}

type ResultadoAviso = { ok: true; aviso: string } | { ok: false; error: string }

type ResultadoEntrada = { ok: true; href: string } | { ok: false; error: string }

function esFut(valor: unknown): valor is Fut {
  return typeof valor === 'object' && valor !== null && 'fut' in valor
}

function hrefDelExamen(fut: string, tipo: string) {
  if (tipo === TIPO_EXAMEN_UNICO) {
    return `/rendir/${encodeURIComponent(fut)}`
  }

  return `/rendir/${encodeURIComponent(fut)}/${tipo}`
}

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

async function etiquetasDelTramite(doc: Fut) {
  const catalogo = await listarCategoriasCon(basePayload)
  const categorias = Array.isArray(doc.categorias) ? doc.categorias.map(String) : []

  return etiquetasCategorias(categorias, nombresDeCategorias(catalogo))
}

function aExamenTablet(examen: Examan, doc: Fut, categorias: string): ExamenTablet | null {
  const fase = faseExamen(examen.fase, examen.abierto, examen.estado)

  if (fase === 'preparado' || examen.estado !== 'pendiente') {
    return null
  }

  return {
    id: examen.id,
    fut: doc.fut,
    tipo: examen.tipo,
    fase,
    identidad: identidadParcial(doc),
    categorias,
    href: hrefDelExamen(doc.fut, examen.tipo),
  }
}

async function examenAsignado(codigo: string) {
  const examenes = await basePayload.find({
    collection: 'examen',
    where: {
      and: [
        { puesto: { equals: codigo } },
        { estado: { equals: 'pendiente' } },
        { fase: { in: ['habilitado', 'en_curso', 'pausado'] } },
      ],
    },
    sort: '-updatedAt',
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  const examen = examenes.docs[0]

  if (!examen || !esFut(examen.fut)) {
    return null
  }

  const categorias = await etiquetasDelTramite(examen.fut)

  return aExamenTablet(examen, examen.fut, categorias)
}

export async function registrarPuesto(nombre: string): Promise<
  { ok: true; codigo: string; nombre: string } | { ok: false; error: string }
> {
  const limpio = nombre.trim().replace(/\s+/g, ' ')
  const codigo = slugDeNombre(limpio)

  if (limpio.length < 2 || codigo.length < 2) {
    return { ok: false, error: 'Poné un nombre para esta tablet' }
  }

  const ahora = new Date().toISOString()
  const existentes = await basePayload.find({
    collection: 'puesto',
    where: { codigo: { equals: codigo } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const puesto = existentes.docs[0]

  if (puesto) {
    await basePayload.update({
      collection: 'puesto',
      id: puesto.id,
      data: { nombre: limpio, vistoEn: ahora },
      overrideAccess: true,
    })
  } else {
    await basePayload.create({
      collection: 'puesto',
      data: { codigo, nombre: limpio, vistoEn: ahora },
      overrideAccess: true,
    })
  }

  await guardarPuestoTablet(codigo)

  return { ok: true, codigo, nombre: limpio }
}

export async function estadoTablet(): Promise<EstadoTablet> {
  const codigo = await leerPuestoTablet()

  if (!codigo) {
    return { puesto: null }
  }

  const puestos = await basePayload.find({
    collection: 'puesto',
    where: { codigo: { equals: codigo } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const puesto = puestos.docs[0]

  if (!puesto) {
    await borrarPuestoTablet()
    return { puesto: null }
  }

  await basePayload.update({
    collection: 'puesto',
    id: puesto.id,
    data: { vistoEn: new Date().toISOString() },
    overrideAccess: true,
  })

  return {
    puesto: puesto.codigo,
    nombre: puesto.nombre,
    examen: await examenAsignado(puesto.codigo),
  }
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
    'Habilitación cancelada. La tablet vuelve a la espera.',
  )
}

export async function entrarAlExamen(): Promise<ResultadoEntrada> {
  const codigo = await leerPuestoTablet()

  if (!codigo) {
    return { ok: false, error: 'Esta tablet todavía no tiene puesto.' }
  }

  const asignado = await examenAsignado(codigo)

  if (!asignado) {
    return { ok: false, error: 'No hay un examen habilitado en esta tablet.' }
  }

  if (asignado.fase === 'pausado') {
    return { ok: false, error: 'El instructor pausó el examen.' }
  }

  if (asignado.fase === 'habilitado') {
    await basePayload.update({
      collection: 'examen',
      id: asignado.id,
      data: {
        fase: 'en_curso',
        abierto: true,
        actividadEn: new Date().toISOString(),
      },
      overrideAccess: true,
    })
  }

  await guardarSesionPostulante(asignado.fut)
  revalidar(asignado.fut, asignado.tipo)

  return { ok: true, href: asignado.href }
}

export async function cerrarSesionTablet() {
  await borrarSesionPostulante()
  revalidatePath('/')
}
