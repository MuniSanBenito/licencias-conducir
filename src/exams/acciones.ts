'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { basePayload } from '@/web/libs/payload/server'
import type { Examan } from '@/payload-types'
import { AVISO_CATEGORIA_FALTANTE, planificarCategoriasFaltantes } from './categoria-faltante'
import { listarCategoriasCon } from './categorias-examen'
import { generarExamenesParaFut, preguntasActivasDeTipo } from './generar-examenes'
import { rearmarPreguntas, type PreguntaArmada } from './rearmar-preguntas'
import {
  indicesCorrectos,
  MENSAJE_PREGUNTA_CLAVE,
  parsearIndices,
  parsearIndicesOpcional,
  puedeAprobarConClaves,
  puntajeDeConjuntos,
} from './preguntas-banco'
import {
  armarEntrega,
  AVISO_CATEGORIAS_GUARDADAS,
  AVISO_CATEGORIAS_IGUALES,
  AVISO_CATEGORIAS_NUEVAS,
  avisoAlCambiarAcceso,
  categoriasElegibles,
  categoriasParaRendir,
  categoriasValidas,
  coincidenDatosPostulante,
  DNI_PATTERN,
  esSlugCategoria,
  esTipoExamenGuardado,
  examenEstaAbierto,
  FUT_PATTERN,
  MENSAJE_CATEGORIAS_BLOQUEADAS,
  MENSAJE_EXAMEN_CERRADO,
  MENSAJE_EXAMEN_INCOMPLETO,
  MENSAJE_FUT,
  MENSAJE_SIN_EXAMEN_UNICO,
  normalizarDni,
  normalizarFut,
  puedeEditarCategorias,
  TIPO_EXAMEN_UNICO,
  tiposExamenParaCategorias,
} from './reglas'
import { guardarSesionPostulante, leerFutPostulante } from './sesion-postulante'

type AltaFutInput = {
  fut: string
  nombre: string
  apellido: string
  categorias: string[]
}

type IdentificarInput = {
  fut: string
  dni: string
  nombre: string
  apellido: string
  categorias?: string[]
}

type ResultadoAlta = { ok: true; fut: string } | { ok: false; error: string }

type ResultadoEnvio = { ok: true } | { ok: false; error: string }

type ResultadoCorreccion =
  | { ok: true; puntaje: number; aprobado: boolean }
  | { ok: false; error: string }

type ExamenCargado =
  | { ok: true; fut: string; examen: Examan }
  | { ok: false; error: string }

async function requireUser() {
  const headersStore = await headers()
  const auth = await basePayload.auth({ headers: headersStore })

  return auth.user
}

function mensajeDeError(error: unknown) {
  if (!(error instanceof Error)) {
    return 'No se pudo guardar el FUT'
  }

  if (error.message.toLowerCase().includes('unique')) {
    return 'Ese FUT ya existe'
  }

  if (error.message.startsWith('No hay preguntas')) {
    return error.message
  }

  return 'No se pudo guardar el FUT'
}

export async function crearFut(input: AltaFutInput): Promise<ResultadoAlta> {
  const user = await requireUser()

  if (!user) {
    return { ok: false, error: 'Tenés que iniciar sesión' }
  }

  const fut = normalizarFut(input.fut)
  const nombre = input.nombre.trim()
  const apellido = input.apellido.trim()

  if (!FUT_PATTERN.test(fut)) {
    return { ok: false, error: MENSAJE_FUT }
  }

  if (nombre.length < 2 || apellido.length < 2) {
    return { ok: false, error: 'Nombre y apellido son obligatorios' }
  }

  const categorias = await categoriasDelCatalogo(Array.isArray(input.categorias) ? input.categorias : [])

  if (categorias.length === 0) {
    return { ok: false, error: 'Elegí al menos una categoría' }
  }

  try {
    await basePayload.create({
      collection: 'fut',
      data: {
        fut,
        nombre,
        apellido,
        categorias: slugsDeFut(categorias),
      },
      overrideAccess: true,
    })
  } catch (error) {
    console.error(error)
    return { ok: false, error: mensajeDeError(error) }
  }

  revalidatePath('/')
  revalidatePath(`/examenes/${fut}`)

  return { ok: true, fut }
}

function revalidarExamen(fut: string, tipo: string) {
  revalidatePath('/')
  revalidatePath('/escritorio')
  revalidatePath(`/examenes/${fut}`)
  revalidatePath(`/examenes/${fut}/${tipo}`)
  revalidatePath(`/examenes/${fut}/corregir`)
  revalidatePath(`/examenes/${fut}/${tipo}/corregir`)
  revalidatePath(`/rendir/${fut}`)
  revalidatePath(`/rendir/${fut}/${tipo}`)
}

function leerRespuestas(
  preguntas: Examan['preguntas'],
  respuestas: Record<string, string>,
  permitirVacias = false,
) {
  const primeras: number[] = []
  const conjuntos: number[][] = []
  const correctas: number[][] = []
  const claves: boolean[] = []

  for (const pregunta of preguntas) {
    if (!pregunta.id) {
      throw new Error('El examen está incompleto')
    }

    const total = pregunta.opciones?.length ?? 0
    const correctos = indicesCorrectos(pregunta)

    if (correctos.length === 0 || total === 0) {
      throw new Error('El examen está incompleto')
    }

    const valor = respuestas[pregunta.id] ?? ''
    const elegidos = permitirVacias ? parsearIndicesOpcional(valor, total) : parsearIndices(valor, total)

    if (elegidos.length > 0) {
      primeras.push(elegidos[0])
    }

    conjuntos.push(elegidos)
    correctas.push(correctos)
    claves.push(pregunta.clave === true)
  }

  return { primeras, conjuntos, correctas, claves }
}

function preguntasConRespuesta(preguntas: Examan['preguntas'], conjuntos: number[][]) {
  const actualizadas: Examan['preguntas'] = []

  for (let indice = 0; indice < preguntas.length; indice += 1) {
    const pregunta = preguntas[indice]
    const opciones: Examan['preguntas'][number]['opciones'] = []
    const elegidos = conjuntos[indice] ?? []
    const correctos = indicesCorrectos(pregunta)

    for (const opcion of pregunta.opciones ?? []) {
      opciones.push({
        texto: opcion.texto,
        ...(opcion.id ? { id: opcion.id } : {}),
      })
    }

    actualizadas.push({
      ...(pregunta.id ? { id: pregunta.id } : {}),
      enunciado: pregunta.enunciado,
      indiceCorrecta: correctos[0] ?? pregunta.indiceCorrecta,
      indicesCorrectas: correctos,
      clave: pregunta.clave === true,
      ...(pregunta.imagenUrl ? { imagenUrl: pregunta.imagenUrl } : {}),
      respuesta: elegidos.length > 0 ? elegidos[0] : null,
      respuestasElegidas: elegidos,
      ...(pregunta.categoria ? { categoria: pregunta.categoria } : {}),
      opciones,
    })
  }

  return actualizadas
}

async function cargarExamen(futCodigo: string, tipo: string, examenId: string): Promise<ExamenCargado> {
  if (!esTipoExamenGuardado(tipo)) {
    return { ok: false, error: 'Tipo de examen inválido' }
  }

  const fut = normalizarFut(futCodigo)
  const tramite = await basePayload.find({
    collection: 'fut',
    where: { fut: { equals: fut } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const doc = tramite.docs[0]

  if (!doc) {
    return { ok: false, error: 'No existe ese FUT' }
  }

  const examenes = await basePayload.find({
    collection: 'examen',
    where: { id: { equals: examenId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const examen = examenes.docs[0]
  const futId = examen && (typeof examen.fut === 'string' ? examen.fut : examen.fut?.id)

  if (!examen || futId !== doc.id || examen.tipo !== tipo) {
    return { ok: false, error: 'El examen no corresponde a este FUT' }
  }

  return { ok: true, fut, examen }
}

export async function identificarPostulante(input: IdentificarInput): Promise<ResultadoAlta> {
  const fut = normalizarFut(input.fut)
  const dni = normalizarDni(input.dni)
  const nombre = input.nombre.trim()
  const apellido = input.apellido.trim()

  if (!FUT_PATTERN.test(fut)) {
    return { ok: false, error: MENSAJE_FUT }
  }

  if (!DNI_PATTERN.test(dni)) {
    return { ok: false, error: 'El DNI debe tener 7 u 8 números' }
  }

  if (nombre.length < 2 || apellido.length < 2) {
    return { ok: false, error: 'Nombre y apellido son obligatorios' }
  }

  const resultado = await basePayload.find({
    collection: 'fut',
    where: { fut: { equals: fut } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const doc = resultado.docs[0]

  if (!doc) {
    const categorias = await categoriasDelCatalogo(Array.isArray(input.categorias) ? input.categorias : [])

    if (categorias.length === 0) {
      return { ok: false, error: 'Elegí al menos una categoría' }
    }

    try {
      await basePayload.create({
        collection: 'fut',
        data: {
          fut,
          dni,
          nombre,
          apellido,
          categorias: slugsDeFut(categorias),
        },
        overrideAccess: true,
      })
    } catch (error) {
      console.error(error)
      return { ok: false, error: mensajeDeError(error) }
    }

    await guardarSesionPostulante(fut)

    return { ok: true, fut }
  }

  if (!coincidenDatosPostulante(doc, { nombre, apellido, dni })) {
    return { ok: false, error: 'Los datos no coinciden con el trámite' }
  }

  if (!doc.dni) {
    await basePayload.update({
      collection: 'fut',
      id: doc.id,
      data: { dni },
      overrideAccess: true,
    })
  }

  await guardarSesionPostulante(fut)

  return { ok: true, fut }
}

export async function enviarExamen(
  futCodigo: string,
  tipo: string,
  examenId: string,
  respuestas: Record<string, string>,
): Promise<ResultadoEnvio> {
  const cargado = await cargarExamen(futCodigo, tipo, examenId)

  if (!cargado.ok) {
    return cargado
  }

  const user = await requireUser()
  const sesion = await leerFutPostulante()

  if (!user && sesion !== cargado.fut) {
    return { ok: false, error: 'Identificate con tu FUT para enviar el examen' }
  }

  if (cargado.examen.estado !== 'pendiente') {
    return { ok: false, error: 'Este examen ya fue enviado' }
  }

  if (!examenEstaAbierto(cargado.examen.abierto)) {
    return { ok: false, error: MENSAJE_EXAMEN_CERRADO }
  }

  try {
    const preguntas = cargado.examen.preguntas ?? []
    const leido = leerRespuestas(preguntas, respuestas, true)
    const completas = leido.conjuntos.every((elegidos) => elegidos.length > 0)

    if (completas) {
      armarEntrega(leido.primeras, preguntas.length)
    }

    await basePayload.update({
      collection: 'examen',
      id: cargado.examen.id,
      data: {
        estado: 'enviado',
        puntaje: null,
        aprobado: false,
        enviadoEn: new Date().toISOString(),
        preguntas: preguntasConRespuesta(cargado.examen.preguntas ?? [], leido.conjuntos),
      },
      overrideAccess: true,
    })

    revalidarExamen(cargado.fut, tipo)

    return { ok: true }
  } catch (error) {
    console.error(error)
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'No se pudo enviar el examen',
    }
  }
}

export async function corregirExamen(
  futCodigo: string,
  tipo: string,
  examenId: string,
  respuestas: Record<string, string>,
  aprobado: boolean,
): Promise<ResultadoCorreccion> {
  const user = await requireUser()

  if (!user) {
    return { ok: false, error: 'Tenés que iniciar sesión' }
  }

  const cargado = await cargarExamen(futCodigo, tipo, examenId)

  if (!cargado.ok) {
    return cargado
  }

  if (cargado.examen.estado === 'pendiente') {
    return { ok: false, error: 'El examen todavía no fue enviado' }
  }

  try {
    const correccion = await guardarCorreccion(cargado.examen, respuestas, aprobado)

    revalidarExamen(cargado.fut, tipo)

    return { ok: true, puntaje: correccion.puntaje, aprobado: correccion.aprobado }
  } catch (error) {
    console.error(error)
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'No se pudo guardar la corrección',
    }
  }
}

function cubrePreguntas(preguntas: Examan['preguntas'], respuestas: Record<string, string>) {
  if (!preguntas || preguntas.length === 0) {
    return false
  }

  for (const pregunta of preguntas) {
    if (!pregunta.id || respuestas[pregunta.id] === undefined) {
      return false
    }
  }

  return true
}

async function guardarCorreccion(examen: Examan, respuestas: Record<string, string>, aprobado: boolean) {
  const leido = leerRespuestas(examen.preguntas ?? [], respuestas)

  if (aprobado && !puedeAprobarConClaves(leido.conjuntos, leido.correctas, leido.claves)) {
    throw new Error(MENSAJE_PREGUNTA_CLAVE)
  }

  const resultado = puntajeDeConjuntos(leido.conjuntos, leido.correctas)

  await basePayload.update({
    collection: 'examen',
    id: examen.id,
    data: {
      estado: 'corregido',
      puntaje: resultado.puntaje,
      aprobado,
      preguntas: preguntasConRespuesta(examen.preguntas ?? [], leido.conjuntos),
    },
    overrideAccess: true,
  })

  return { puntaje: resultado.puntaje, aprobado }
}

export async function corregirExamenDelFut(
  futCodigo: string,
  respuestas: Record<string, string>,
  aprobado: boolean,
): Promise<ResultadoCorreccion> {
  const user = await requireUser()

  if (!user) {
    return { ok: false, error: 'Tenés que iniciar sesión' }
  }

  const fut = normalizarFut(futCodigo)
  const tramites = await basePayload.find({
    collection: 'fut',
    where: { fut: { equals: fut } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const doc = tramites.docs[0]

  if (!doc) {
    return { ok: false, error: 'No existe ese FUT' }
  }

  const examenes = await basePayload.find({
    collection: 'examen',
    where: { fut: { equals: doc.id } },
    limit: 10,
    depth: 0,
    overrideAccess: true,
  })

  let puntaje = 0
  let guardados = 0

  try {
    for (const examen of examenes.docs) {
      if (examen.estado === 'pendiente' || !cubrePreguntas(examen.preguntas, respuestas)) {
        continue
      }

      const correccion = await guardarCorreccion(examen, respuestas, aprobado)
      puntaje = correccion.puntaje
      guardados += 1
      revalidarExamen(fut, examen.tipo)
    }
  } catch (error) {
    console.error(error)
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'No se pudo guardar la corrección',
    }
  }

  if (guardados === 0) {
    return { ok: false, error: 'El examen todavía no fue enviado' }
  }

  return { ok: true, puntaje, aprobado }
}

type ResultadoAviso = { ok: true; aviso: string } | { ok: false; error: string }

function categoriasPedidas(valor: readonly string[] | string | undefined) {
  if (Array.isArray(valor)) {
    return valor
  }

  if (typeof valor === 'string' && valor.length > 0) {
    return [valor]
  }

  return []
}

function mismasCategorias(izquierda: readonly string[], derecha: readonly string[]) {
  if (izquierda.length !== derecha.length) {
    return false
  }

  for (let indice = 0; indice < izquierda.length; indice += 1) {
    if (izquierda[indice] !== derecha[indice]) {
      return false
    }
  }

  return true
}

function examenUnicoGuardado(examenes: readonly Examan[]) {
  for (const examen of examenes) {
    if (examen.tipo === TIPO_EXAMEN_UNICO) {
      return examen
    }
  }

  return null
}

function aPreguntaArmada(pregunta: Examan['preguntas'][number]): PreguntaArmada | null {
  const categoria = pregunta.categoria

  if (!categoria || !esSlugCategoria(categoria) || typeof pregunta.indiceCorrecta !== 'number' || !pregunta.enunciado) {
    return null
  }

  const opciones: PreguntaArmada['opciones'] = []

  for (const opcion of pregunta.opciones ?? []) {
    if (!opcion.texto) {
      continue
    }

    opciones.push({
      texto: opcion.texto,
      ...(opcion.id ? { id: opcion.id } : {}),
    })
  }

  if (opciones.length === 0) {
    return null
  }

  return {
    ...(pregunta.id ? { id: pregunta.id } : {}),
    enunciado: pregunta.enunciado,
    indiceCorrecta: pregunta.indiceCorrecta,
    indicesCorrectas: indicesCorrectos(pregunta),
    clave: pregunta.clave === true,
    ...(pregunta.imagenUrl ? { imagenUrl: pregunta.imagenUrl } : {}),
    categoria,
    ...(typeof pregunta.respuesta === 'number' ? { respuesta: pregunta.respuesta } : {}),
    ...(pregunta.respuestasElegidas ? { respuestasElegidas: [...pregunta.respuestasElegidas] } : {}),
    opciones,
  }
}

function preguntasParaGuardar(preguntas: readonly PreguntaArmada[]): Examan['preguntas'] {
  const guardadas: Examan['preguntas'] = []

  for (const pregunta of preguntas) {
    const opciones: Examan['preguntas'][number]['opciones'] = []

    for (const opcion of pregunta.opciones) {
      opciones.push({
        texto: opcion.texto,
        ...(opcion.id ? { id: opcion.id } : {}),
      })
    }

    guardadas.push({
      ...(pregunta.id ? { id: pregunta.id } : {}),
      enunciado: pregunta.enunciado,
      indiceCorrecta: pregunta.indiceCorrecta,
      indicesCorrectas: pregunta.indicesCorrectas ?? [pregunta.indiceCorrecta],
      clave: pregunta.clave === true,
      ...(pregunta.imagenUrl ? { imagenUrl: pregunta.imagenUrl } : {}),
      categoria: pregunta.categoria,
      ...(typeof pregunta.respuesta === 'number' ? { respuesta: pregunta.respuesta } : {}),
      ...(pregunta.respuestasElegidas ? { respuestasElegidas: pregunta.respuestasElegidas } : {}),
      opciones,
    })
  }

  return guardadas
}

async function preguntasDelExamen(examen: Examan) {
  const banco = await basePayload.find({
    collection: 'pregunta',
    limit: 200,
    depth: 0,
    overrideAccess: true,
  })
  const porEnunciado = new Map<string, string>()

  for (const pregunta of banco.docs) {
    if (pregunta.enunciado && esSlugCategoria(pregunta.tipo)) {
      porEnunciado.set(pregunta.enunciado, pregunta.tipo)
    }
  }

  const actuales: PreguntaArmada[] = []

  for (const pregunta of examen.preguntas ?? []) {
    const categoriaGuardada = esSlugCategoria(pregunta.categoria ?? '') ? pregunta.categoria : null
    const categoria = categoriaGuardada ?? porEnunciado.get(pregunta.enunciado) ?? null
    const armada = aPreguntaArmada({
      ...pregunta,
      ...(categoria ? { categoria } : {}),
    })

    if (!armada) {
      return null
    }

    actuales.push(armada)
  }

  return actuales
}

async function guardarPreguntas(examenId: string, preguntas: Examan['preguntas']) {
  await basePayload.update({
    collection: 'examen',
    id: examenId,
    data: { preguntas },
    overrideAccess: true,
  })
}

async function categoriasDelCatalogo(valores: readonly string[]) {
  const catalogo = await listarCategoriasCon(basePayload)

  return categoriasParaRendir(valores, categoriasElegibles(catalogo))
}

function slugsDeFut(categorias: readonly string[]) {
  return [...categorias] as ('motos' | 'autos' | 'otros')[]
}

async function guardarCategoriasFut(futId: string, categorias: readonly string[]) {
  await basePayload.update({
    collection: 'fut',
    id: futId,
    data: { categorias: slugsDeFut(categorias) },
    overrideAccess: true,
  })
}

export async function actualizarCategoriasDelFut(input: {
  fut: string
  categorias: string[]
}): Promise<ResultadoAviso> {
  const user = await requireUser()

  if (!user) {
    return { ok: false, error: 'Tenés que iniciar sesión' }
  }

  const fut = normalizarFut(input.fut)

  if (!FUT_PATTERN.test(fut)) {
    return { ok: false, error: MENSAJE_FUT }
  }

  const categorias = await categoriasDelCatalogo(Array.isArray(input.categorias) ? input.categorias : [])

  if (categorias.length === 0) {
    return { ok: false, error: 'Elegí al menos una categoría' }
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
    return { ok: false, error: 'No existe ese FUT' }
  }

  const examenes = await basePayload.find({
    collection: 'examen',
    where: { fut: { equals: doc.id } },
    limit: 20,
    depth: 0,
    overrideAccess: true,
  })
  const unico = examenUnicoGuardado(examenes.docs)
  const anteriores = categoriasValidas(Array.isArray(doc.categorias) ? doc.categorias : [])

  if (!unico && examenes.totalDocs > 0) {
    return { ok: false, error: MENSAJE_SIN_EXAMEN_UNICO }
  }

  if (unico && !puedeEditarCategorias(unico.estado)) {
    return { ok: false, error: MENSAJE_CATEGORIAS_BLOQUEADAS }
  }

  if (unico && mismasCategorias(anteriores, categorias)) {
    return { ok: true, aviso: AVISO_CATEGORIAS_IGUALES }
  }

  if (!unico) {
    try {
      await guardarCategoriasFut(doc.id, categorias)
      await generarExamenesParaFut({
        payload: basePayload,
        futId: doc.id,
        futCodigo: fut,
        categorias,
      })
    } catch (error) {
      console.error(error)

      try {
        await guardarCategoriasFut(doc.id, anteriores)
      } catch (restoreError) {
        console.error(restoreError)
      }

      return {
        ok: false,
        error: error instanceof Error ? error.message : 'No se pudieron guardar las categorías',
      }
    }

    revalidarExamen(fut, TIPO_EXAMEN_UNICO)

    return { ok: true, aviso: AVISO_CATEGORIAS_NUEVAS }
  }

  const actuales = await preguntasDelExamen(unico)

  if (!actuales) {
    return { ok: false, error: MENSAJE_EXAMEN_INCOMPLETO }
  }

  const catalogo = await listarCategoriasCon(basePayload)
  const tipos = tiposExamenParaCategorias(categorias, catalogo)
  const agregadas: Partial<Record<string, PreguntaArmada[]>> = {}

  try {
    for (const tipo of tipos) {
      let yaEsta = false

      for (const pregunta of actuales) {
        if (pregunta.categoria === tipo) {
          yaEsta = true
        }
      }

      if (yaEsta) {
        continue
      }

      agregadas[tipo] = await preguntasActivasDeTipo(basePayload, tipo)
    }
  } catch (error) {
    console.error(error)

    return {
      ok: false,
      error: error instanceof Error ? error.message : 'No se pudieron guardar las categorías',
    }
  }

  let rearmadas: PreguntaArmada[]

  try {
    rearmadas = rearmarPreguntas(actuales, tipos, agregadas)
  } catch (error) {
    console.error(error)

    return {
      ok: false,
      error: error instanceof Error ? error.message : 'No se pudieron guardar las categorías',
    }
  }

  const preguntasNuevas = preguntasParaGuardar(rearmadas)
  const preguntasViejas = preguntasParaGuardar(actuales)

  try {
    await guardarPreguntas(unico.id, preguntasNuevas)
  } catch (error) {
    console.error(error)

    return { ok: false, error: 'No se pudieron guardar las categorías. El examen quedó como estaba.' }
  }

  try {
    await guardarCategoriasFut(doc.id, categorias)
  } catch (error) {
    console.error(error)

    try {
      await guardarPreguntas(unico.id, preguntasViejas)
    } catch (restoreError) {
      console.error(restoreError)

      return {
        ok: false,
        error: 'Se cambiaron las preguntas, pero no las categorías del FUT. Volvé a guardar.',
      }
    }

    return { ok: false, error: 'No se pudieron guardar las categorías. El examen quedó como estaba.' }
  }

  revalidarExamen(fut, TIPO_EXAMEN_UNICO)

  return { ok: true, aviso: AVISO_CATEGORIAS_GUARDADAS }
}

export async function agregarCategoriasFaltantes(input: {
  fut: string
  categorias: string[]
}): Promise<ResultadoAviso> {
  const user = await requireUser()

  if (!user) {
    return { ok: false, error: 'Tenés que iniciar sesión' }
  }

  const fut = normalizarFut(input.fut)

  if (!FUT_PATTERN.test(fut)) {
    return { ok: false, error: MENSAJE_FUT }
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
    return { ok: false, error: 'No existe ese FUT' }
  }

  const examenes = await basePayload.find({
    collection: 'examen',
    where: { fut: { equals: doc.id } },
    limit: 20,
    depth: 0,
    overrideAccess: true,
  })
  const unico = examenUnicoGuardado(examenes.docs)

  if (!unico) {
    return { ok: false, error: MENSAJE_SIN_EXAMEN_UNICO }
  }

  const tiposExistentes: string[] = []

  for (const examen of examenes.docs) {
    tiposExistentes.push(examen.tipo)
  }

  const catalogo = await listarCategoriasCon(basePayload)
  const plan = planificarCategoriasFaltantes({
    estadoUnico: unico.estado,
    categoriasActuales: Array.isArray(doc.categorias) ? doc.categorias : [],
    categoriasPedidas: categoriasPedidas(input.categorias),
    tiposExistentes,
    futCodigo: fut,
    elegibles: categoriasElegibles(catalogo),
  })

  if (!plan.ok) {
    return plan
  }

  const preparados: { tipo: string; titulo: string; preguntas: Examan['preguntas'] }[] = []

  try {
    for (const examen of plan.examenes) {
      const preguntas = await preguntasActivasDeTipo(basePayload, examen.tipo)
      preparados.push({
        tipo: examen.tipo,
        titulo: examen.titulo,
        preguntas: preguntasParaGuardar(preguntas),
      })
    }
  } catch (error) {
    console.error(error)

    return {
      ok: false,
      error: error instanceof Error ? error.message : 'No se pudo agregar el examen',
    }
  }

  const creados: string[] = []

  try {
    for (const examen of preparados) {
      const creado = await basePayload.create({
        collection: 'examen',
        overrideAccess: true,
        data: {
          titulo: examen.titulo,
          fut: doc.id,
          tipo: examen.tipo,
          estado: 'pendiente',
          abierto: true,
          aprobado: false,
          preguntas: examen.preguntas,
        },
      })
      creados.push(creado.id)
    }

    await guardarCategoriasFut(doc.id, plan.categorias)
  } catch (error) {
    console.error(error)

    for (const id of creados) {
      try {
        await basePayload.delete({
          collection: 'examen',
          id,
          overrideAccess: true,
        })
      } catch (restoreError) {
        console.error(restoreError)
      }
    }

    return {
      ok: false,
      error: 'No se pudo agregar el examen. El examen ya calificado quedó como estaba.',
    }
  }

  for (const examen of preparados) {
    revalidarExamen(fut, examen.tipo)
  }

  return { ok: true, aviso: AVISO_CATEGORIA_FALTANTE }
}

export async function definirAccesoExamen(futCodigo: string, abierto: boolean): Promise<ResultadoAviso> {
  const quedaAbierto = abierto === true
  const user = await requireUser()

  if (!user) {
    return { ok: false, error: 'Tenés que iniciar sesión' }
  }

  const fut = normalizarFut(futCodigo)

  if (!FUT_PATTERN.test(fut)) {
    return { ok: false, error: MENSAJE_FUT }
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
    return { ok: false, error: 'No existe ese FUT' }
  }

  const examenes = await basePayload.find({
    collection: 'examen',
    where: { fut: { equals: doc.id } },
    limit: 20,
    depth: 0,
    overrideAccess: true,
  })

  if (examenes.docs.length === 0) {
    return { ok: false, error: 'Este FUT todavía no tiene examen.' }
  }

  const unico = examenUnicoGuardado(examenes.docs)
  const referencia = unico ?? examenes.docs[0]
  const previos: { id: string; abierto: boolean }[] = []

  for (const examen of examenes.docs) {
    previos.push({ id: examen.id, abierto: examenEstaAbierto(examen.abierto) })
  }

  try {
    for (const examen of examenes.docs) {
      await basePayload.update({
        collection: 'examen',
        id: examen.id,
        data: { abierto: quedaAbierto },
        overrideAccess: true,
      })
    }
  } catch (error) {
    console.error(error)

    for (const previo of previos) {
      try {
        await basePayload.update({
          collection: 'examen',
          id: previo.id,
          data: { abierto: previo.abierto },
          overrideAccess: true,
        })
      } catch (restoreError) {
        console.error(restoreError)
      }
    }

    return { ok: false, error: 'No se pudo cambiar el acceso al examen.' }
  }

  revalidarExamen(fut, referencia.tipo)

  return { ok: true, aviso: avisoAlCambiarAcceso(quedaAbierto, referencia.estado) }
}
