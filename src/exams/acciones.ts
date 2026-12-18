'use server'

import { revalidatePath } from 'next/cache'
import { basePayload } from '@/web/libs/payload/server'
import { usuarioEvaluador } from '@/web/libs/payload/sesion'
import type { Examan } from '@/payload-types'
import { AVISO_CATEGORIA_FALTANTE, planificarCategoriasFaltantes } from './categoria-faltante'
import { listarCategoriasCon } from './categorias-examen'
import { generarExamenesParaFut, preguntasActivasDeTipo } from './generar-examenes'
import { rearmarPreguntas, type PreguntaArmada } from './rearmar-preguntas'
import {
  indicesCorrectos,
  indicesElegidosGuardados,
  MENSAJE_PREGUNTA_CLAVE,
  parsearIndices,
  parsearIndicesOpcional,
  puedeAprobarConClaves,
  puntajeDeConjuntos,
} from './preguntas-banco'
import {
  armarRectificaciones,
  AVISO_CATEGORIAS_GUARDADAS,
  AVISO_CATEGORIAS_IGUALES,
  AVISO_CATEGORIAS_NUEVAS,
  categoriasElegibles,
  categoriasParaRendir,
  categoriasValidas,
  coincidenDatosPostulante,
  type CategoriaLicencia,
  DNI_PATTERN,
  esSlugCategoria,
  esTipoExamenGuardado,
  faseExamen,
  FUT_PATTERN,
  MENSAJE_CATEGORIAS_BLOQUEADAS,
  MENSAJE_CATEGORIAS_EN_CURSO,
  MENSAJE_EXAMEN_CERRADO,
  mensajeObligatorias,
  numerosObligatoriosSinRespuesta,
  MENSAJE_EXAMEN_INCOMPLETO,
  MENSAJE_FUT,
  MENSAJE_SIN_EXAMEN_UNICO,
  normalizarDni,
  normalizarFut,
  puedeEditarCategorias,
  TIPO_EXAMEN_UNICO,
  tiposExamenParaCategorias,
} from './reglas'
import { decisionDeIdentificacion } from './codigo-puesto'
import { siguienteNumeroTeorico } from './numero-teorico'
import { puestoDeTabletHabilitada } from './sesion-examen'
import { borrarSesionPostulante, guardarSesionPostulante, leerFutPostulante } from './sesion-postulante'

type AltaFutInput = {
  fut: string
  dni: string
  nombre: string
  apellido: string
  categorias: string[]
}

type CorreccionInput = {
  respuestas: Record<string, string>
  aprobado: boolean
  motivoDecision?: string
}

type IdentificarInput = {
  fut: string
  dni: string
  nombre: string
  apellido: string
  domicilio?: string
  categorias?: string[]
}

type ResultadoAlta = { ok: true; fut: string } | { ok: false; error: string }

type ResultadoEnvio = { ok: true } | { ok: false; error: string }

type ResultadoCorreccion =
  | { ok: true; puntaje: number; aprobado: boolean; numeroTeorico: number | null }
  | { ok: false; error: string }

type ExamenCargado =
  | { ok: true; fut: string; examen: Examan }
  | { ok: false; error: string }

async function requireUser() {
  return usuarioEvaluador()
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
      ...(Array.isArray(pregunta.respuestasOriginales)
        ? { respuestasOriginales: numerosDeLista(pregunta.respuestasOriginales) }
        : {}),
      ...(pregunta.categoria ? { categoria: pregunta.categoria } : {}),
      opciones,
    })
  }

  return actualizadas
}

function numerosDeLista(valor: readonly number[] | null | undefined) {
  const numeros: number[] = []

  for (const indice of valor ?? []) {
    if (Number.isInteger(indice) && indice >= 0) {
      numeros.push(indice)
    }
  }

  return numeros
}

function preguntasConEntrega(preguntas: Examan['preguntas'], conjuntos: number[][]) {
  const actualizadas = preguntasConRespuesta(preguntas, conjuntos)

  for (let indice = 0; indice < actualizadas.length; indice += 1) {
    actualizadas[indice] = {
      ...actualizadas[indice],
      respuestasOriginales: [...(conjuntos[indice] ?? [])],
    }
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

async function abrirExamenesParaRendir(futId: string, puesto: string) {
  const examenes = await basePayload.find({
    collection: 'examen',
    where: {
      and: [{ fut: { equals: futId } }, { estado: { equals: 'pendiente' } }],
    },
    limit: 10,
    depth: 0,
    overrideAccess: true,
  })

  for (const examen of examenes.docs) {
    const fase = faseExamen(examen.fase, examen.abierto, examen.estado)

    if (fase !== 'preparado' && fase !== 'habilitado') {
      continue
    }

    await basePayload.update({
      collection: 'examen',
      id: examen.id,
      data: {
        fase: 'en_curso',
        abierto: true,
        puesto,
        actividadEn: new Date().toISOString(),
      },
      overrideAccess: true,
    })
  }
}

export async function identificarPostulante(input: IdentificarInput): Promise<ResultadoAlta> {
  const fut = normalizarFut(input.fut)
  const dni = normalizarDni(input.dni)
  const nombre = input.nombre.trim()
  const apellido = input.apellido.trim()
  const domicilio = (input.domicilio ?? '').trim()

  if (!FUT_PATTERN.test(fut)) {
    return { ok: false, error: MENSAJE_FUT }
  }

  if (!DNI_PATTERN.test(dni)) {
    return { ok: false, error: 'El DNI debe tener 7 u 8 números' }
  }

  if (nombre.length < 2 || apellido.length < 2) {
    return { ok: false, error: 'Nombre y apellido son obligatorios' }
  }

  if (domicilio.length < 2) {
    return { ok: false, error: 'Ingresá el domicilio' }
  }

  const puesto = await puestoDeTabletHabilitada()
  const existentes = await basePayload.find({
    collection: 'fut',
    where: { fut: { equals: fut } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const doc = existentes.docs[0]
  const categorias = doc ? [] : await categoriasDelCatalogo(Array.isArray(input.categorias) ? input.categorias : [])
  const decision = decisionDeIdentificacion({
    tabletHabilitada: puesto !== null,
    existe: Boolean(doc),
    datosCoinciden: doc ? coincidenDatosPostulante(doc, { nombre, apellido, dni }) : false,
    cantidadCategorias: categorias.length,
  })

  if (decision === 'tablet') {
    return { ok: false, error: 'Esta tablet no está habilitada.' }
  }

  if (decision === 'categorias') {
    return { ok: false, error: 'Elegí al menos una categoría' }
  }

  if (decision === 'datos' || !puesto) {
    return { ok: false, error: 'Los datos no coinciden con el examen.' }
  }

  if (decision === 'crear') {
    try {
      await basePayload.create({
        collection: 'fut',
        data: {
          fut,
          dni,
          nombre,
          apellido,
          domicilio,
          categorias: slugsDeFut(categorias),
        },
        overrideAccess: true,
      })
    } catch (error) {
      console.error(error)
      return { ok: false, error: mensajeDeError(error) }
    }
  } else if (doc) {
    // El domicilio cargado no bloquea ni pisa el guardado: solo completa
    // lo que falte (DNI en FUT antiguos, domicilio si todavía no estaba).
    const datos: { dni?: string; domicilio?: string } = {}

    if (!doc.dni) {
      datos.dni = dni
    }

    if (!doc.domicilio && domicilio) {
      datos.domicilio = domicilio
    }

    if (Object.keys(datos).length > 0) {
      await basePayload.update({
        collection: 'fut',
        id: doc.id,
        data: datos,
        overrideAccess: true,
      })
    }
  }

  const guardado = doc
    ? doc
    : (
        await basePayload.find({
          collection: 'fut',
          where: { fut: { equals: fut } },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        })
      ).docs[0]

  if (!guardado) {
    return { ok: false, error: 'No se pudo guardar el FUT' }
  }

  await abrirExamenesParaRendir(guardado.id, puesto.codigo)
  await guardarSesionPostulante(fut)
  revalidarExamen(fut, TIPO_EXAMEN_UNICO)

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

  if (faseExamen(cargado.examen.fase, cargado.examen.abierto, cargado.examen.estado) !== 'en_curso') {
    return { ok: false, error: MENSAJE_EXAMEN_CERRADO }
  }

  try {
    const preguntas = cargado.examen.preguntas ?? []
    const leido = leerRespuestas(preguntas, respuestas, true)
    const obligatorias = numerosObligatoriosSinRespuesta(leido.claves, leido.conjuntos)
    const avisoObligatorias = mensajeObligatorias(obligatorias)

    if (avisoObligatorias) {
      return { ok: false, error: avisoObligatorias }
    }

    const resultado = puntajeDeConjuntos(leido.conjuntos, leido.correctas)
    const entrega = preguntasConEntrega(preguntas, leido.conjuntos)

    await basePayload.update({
      collection: 'examen',
      id: cargado.examen.id,
      data: {
        estado: 'enviado',
        puntaje: resultado.puntaje,
        puntajeInicial: resultado.puntaje,
        entregaConservada: true,
        aprobado: false,
        enviadoEn: new Date().toISOString(),
        actividadEn: new Date().toISOString(),
        preguntas: entrega,
      },
      overrideAccess: true,
    })

    await borrarSesionPostulante()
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

export async function guardarBorrador(
  futCodigo: string,
  tipo: string,
  examenId: string,
  respuestas: Record<string, string>,
): Promise<ResultadoEnvio> {
  const cargado = await cargarExamen(futCodigo, tipo, examenId)

  if (!cargado.ok) {
    return cargado
  }

  const sesion = await leerFutPostulante()

  if (sesion !== cargado.fut) {
    return { ok: false, error: 'Esta tablet no tiene el examen habilitado' }
  }

  if (cargado.examen.estado !== 'pendiente') {
    return { ok: false, error: 'Este examen ya fue enviado' }
  }

  const fase = faseExamen(cargado.examen.fase, cargado.examen.abierto, cargado.examen.estado)

  if (fase === 'pausado') {
    return { ok: false, error: 'El instructor pausó el examen. Las respuestas guardadas se conservan.' }
  }

  if (fase !== 'en_curso') {
    return { ok: false, error: MENSAJE_EXAMEN_CERRADO }
  }

  try {
    const preguntas = cargado.examen.preguntas ?? []
    const leido = leerRespuestas(preguntas, respuestas, true)

    await basePayload.update({
      collection: 'examen',
      id: cargado.examen.id,
      data: {
        actividadEn: new Date().toISOString(),
        preguntas: preguntasConRespuesta(preguntas, leido.conjuntos),
      },
      overrideAccess: true,
    })

    return { ok: true }
  } catch (error) {
    console.error(error)
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'No se pudo guardar el examen',
    }
  }
}

export async function corregirExamen(
  futCodigo: string,
  tipo: string,
  examenId: string,
  input: CorreccionInput,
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
    const correccion = await guardarCorreccion(cargado.examen, input, responsableDe(user))

    revalidarExamen(cargado.fut, tipo)

    return {
      ok: true,
      puntaje: correccion.puntaje,
      aprobado: correccion.aprobado,
      numeroTeorico: correccion.numeroTeorico,
    }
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

function responsableDe(user: { id: string | number; email?: string | null }) {
  return {
    id: String(user.id),
    nombre: user.email ?? 'Instructor',
  }
}

async function guardarCorreccion(
  examen: Examan,
  input: CorreccionInput,
  responsable: { id: string; nombre: string },
) {
  const preguntas = examen.preguntas ?? []
  const leido = leerRespuestas(preguntas, input.respuestas, true)
  const anteriores: number[][] = []
  const identificadas: { id: string; numero: number }[] = []

  for (let indice = 0; indice < preguntas.length; indice += 1) {
    const pregunta = preguntas[indice]

    if (!pregunta.id) {
      throw new Error('El examen está incompleto')
    }

    anteriores.push(indicesElegidosGuardados(pregunta))
    identificadas.push({ id: pregunta.id, numero: indice + 1 })
  }

  if (input.aprobado && !puedeAprobarConClaves(leido.conjuntos, leido.correctas, leido.claves)) {
    throw new Error(MENSAJE_PREGUNTA_CLAVE)
  }

  const resultado = puntajeDeConjuntos(leido.conjuntos, leido.correctas)
  const motivoDecision = (input.motivoDecision ?? '').trim()
  // El número teórico se asigna una sola vez, en la primera corrección.
  // Re-corregir conserva el que ya tiene el examen.
  const numeroTeorico =
    typeof examen.numeroTeorico === 'number' ? examen.numeroTeorico : await siguienteNumeroTeorico()
  const cambios = armarRectificaciones(identificadas, anteriores, leido.conjuntos)
  const ahora = new Date().toISOString()
  const historia = Array.isArray(examen.rectificaciones) ? [...examen.rectificaciones] : []

  for (const cambio of cambios) {
    historia.push({
      preguntaId: cambio.preguntaId,
      anteriores: cambio.anteriores,
      nuevas: cambio.nuevas,
      responsableId: responsable.id,
      responsableNombre: responsable.nombre,
      fecha: ahora,
    })
  }

  await basePayload.update({
    collection: 'examen',
    id: examen.id,
    data: {
      estado: 'corregido',
      puntaje: resultado.puntaje,
      numeroTeorico,
      aprobado: input.aprobado,
      motivoDecision,
      corregidoEn: ahora,
      corregidoPorNombre: responsable.nombre,
      rectificaciones: historia,
      preguntas: preguntasConRespuesta(preguntas, leido.conjuntos),
    },
    overrideAccess: true,
  })

  return { puntaje: resultado.puntaje, aprobado: input.aprobado, numeroTeorico }
}

export async function corregirExamenDelFut(
  futCodigo: string,
  input: CorreccionInput,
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
  let numeroTeorico: number | null = null

  try {
    for (const examen of examenes.docs) {
      if (examen.estado === 'pendiente' || !cubrePreguntas(examen.preguntas, input.respuestas)) {
        continue
      }

      const correccion = await guardarCorreccion(examen, input, responsableDe(user))
      puntaje = correccion.puntaje
      numeroTeorico = correccion.numeroTeorico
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

  return { ok: true, puntaje, aprobado: input.aprobado, numeroTeorico }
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
  return [...categorias] as CategoriaLicencia[]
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

  if (unico && !puedeEditarCategorias(unico.estado, unico.fase)) {
    const empezo = unico.fase === 'en_curso' || unico.fase === 'pausado'

    return { ok: false, error: empezo ? MENSAJE_CATEGORIAS_EN_CURSO : MENSAJE_CATEGORIAS_BLOQUEADAS }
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
          fase: 'preparado',
          abierto: false,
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

export async function definirAccesoExamen(
  _futCodigo: string,
  _abierto: boolean,
): Promise<ResultadoAviso> {
  const user = await requireUser()

  if (!user) {
    return { ok: false, error: 'Tenés que iniciar sesión' }
  }

  return {
    ok: false,
    error: 'Habilitá el examen desde el trámite, después de verificar el DNI y elegir la tablet.',
  }
}
