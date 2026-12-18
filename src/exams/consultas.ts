import { basePayload } from '@/web/libs/payload/server'
import type { Examan, Pregunta } from '@/payload-types'
import { listarCategoriasCon } from './categorias-examen'
import {
  categoriasValidas,
  estadoExamen,
  esSlugCategoria,
  esTipoExamenGuardado,
  examenEstaAbierto,
  faseExamen,
  normalizarFut,
  ordenarSlugs,
  TIPO_EXAMEN_UNICO,
  tiposExamenParaCategorias,
} from './reglas'
import {
  agruparPorFut,
  esExamenPresentado,
  TAMANO_PAGINA_EXAMENES,
  type ParteExamen,
} from './presentados'
import {
  camposConservados,
  indicesCorrectos,
  indicesElegidosGuardados,
} from './preguntas-banco'
import type {
  ExamenCorreccion,
  ExamenPresentado,
  ExamenVisible,
  ExamenVista,
  FutVista,
  PaginaExamenesPresentados,
  PreguntaBancoVista,
  PreguntaCorreccion,
  PreguntaVisible,
  SesionExamen,
} from './tipos'

const ORDEN_TIPO = ['general', 'motos', 'autos', 'otros'] as const

function faseDe(examen: Pick<Examan, 'fase' | 'abierto' | 'estado'>) {
  return faseExamen(examen.fase, examen.abierto, examen.estado)
}

function avanceDe(preguntas: Examan['preguntas']) {
  let respondidas = 0
  let total = 0

  for (const pregunta of preguntas ?? []) {
    if (!pregunta.id) {
      continue
    }

    total += 1

    if (indicesElegidosGuardados(pregunta).length > 0) {
      respondidas += 1
    }
  }

  return { respondidas, total }
}

function seleccionGuardada(pregunta: { respuesta?: number | null; respuestasElegidas?: number[] | null }) {
  return indicesElegidosGuardados(pregunta).join(',')
}

function rectificacionesDe(examen: Examan) {
  const lista: ExamenCorreccion['rectificaciones'] = []

  for (const cambio of examen.rectificaciones ?? []) {
    if (!cambio.preguntaId || !cambio.fecha) {
      continue
    }

    lista.push({
      preguntaId: cambio.preguntaId,
      anteriores: cambio.anteriores ?? [],
      nuevas: cambio.nuevas ?? [],
      motivo: cambio.motivo ?? '',
      responsableNombre: cambio.responsableNombre ?? 'Instructor',
      fecha: cambio.fecha,
    })
  }

  return lista
}

function indiceTipo(tipo: string) {
  if (tipo === TIPO_EXAMEN_UNICO) {
    return -1
  }

  const orden = ordenarSlugs([tipo])

  if (orden.length === 0) {
    return Number.MAX_SAFE_INTEGER
  }

  return ordenarSlugs(['general', 'motos', 'autos', 'otros', tipo]).indexOf(tipo)
}

function compararExamenes(examenA: ExamenVista, examenB: ExamenVista) {
  return indiceTipo(examenA.tipo) - indiceTipo(examenB.tipo)
}

function categoriaDePregunta(categoria: string | null | undefined, tipoExamen: string) {
  if (categoria && esSlugCategoria(categoria)) {
    return categoria
  }

  if (esSlugCategoria(tipoExamen)) {
    return tipoExamen
  }

  return null
}

async function categoriasPorEnunciado() {
  const banco = await basePayload.find({
    collection: 'pregunta',
    limit: 200,
    depth: 0,
    overrideAccess: true,
  })
  const mapa = new Map<string, string>()

  for (const pregunta of banco.docs) {
    if (pregunta.enunciado && esSlugCategoria(pregunta.tipo)) {
      mapa.set(pregunta.enunciado, pregunta.tipo)
    }
  }

  return mapa
}

async function asegurarCategorias(examen: Examan) {
  if (examen.tipo !== TIPO_EXAMEN_UNICO) {
    return examen
  }

  const mapa = await categoriasPorEnunciado()
  const actualizadas: Examan['preguntas'] = []
  let cambio = false

  for (const pregunta of examen.preguntas ?? []) {
    const guardada = esSlugCategoria(pregunta.categoria ?? '') ? pregunta.categoria : null
    const categoria = guardada ?? mapa.get(pregunta.enunciado) ?? null
    const opciones: Examan['preguntas'][number]['opciones'] = []

    for (const opcion of pregunta.opciones ?? []) {
      opciones.push({
        texto: opcion.texto,
        ...(opcion.id ? { id: opcion.id } : {}),
      })
    }

    if (categoria && categoria !== pregunta.categoria) {
      cambio = true
    }

    actualizadas.push({
      ...(pregunta.id ? { id: pregunta.id } : {}),
      enunciado: pregunta.enunciado,
      ...camposConservados(pregunta),
      ...(categoria ? { categoria } : {}),
      opciones,
    })
  }

  if (!cambio) {
    return examen
  }

  await basePayload.update({
    collection: 'examen',
    id: examen.id,
    data: { preguntas: actualizadas },
    overrideAccess: true,
  })

  return { ...examen, preguntas: actualizadas }
}

function ordenarExamenes(examenes: ExamenVista[]) {
  return [...examenes].sort(compararExamenes)
}

export async function buscarFut(codigo: string): Promise<FutVista | null> {
  const fut = normalizarFut(codigo)
  const resultado = await basePayload.find({
    collection: 'fut',
    where: { fut: { equals: fut } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  const doc = resultado.docs[0]

  if (!doc) {
    return null
  }

  const categorias = categoriasValidas(Array.isArray(doc.categorias) ? doc.categorias : [])

  const examenes = await basePayload.find({
    collection: 'examen',
    where: { fut: { equals: doc.id } },
    limit: 10,
    depth: 0,
    overrideAccess: true,
  })

  const vista: ExamenVista[] = []

  for (const examen of examenes.docs) {
    if (!esTipoExamenGuardado(examen.tipo)) {
      continue
    }

    const avance = avanceDe(examen.preguntas)

    vista.push({
      id: examen.id,
      tipo: examen.tipo,
      estado: estadoExamen(examen.estado),
      numeroTeorico: typeof examen.numeroTeorico === 'number' ? examen.numeroTeorico : null,
      puntaje: typeof examen.puntaje === 'number' ? examen.puntaje : null,
      aprobado: examen.aprobado === true,
      abierto: examenEstaAbierto(examen.abierto),
      fase: faseDe(examen),
      puesto: examen.puesto ?? null,
      respondidas: avance.respondidas,
      total: avance.total,
      actividadEn: examen.actividadEn ?? null,
    })
  }

  return {
    id: doc.id,
    fut: doc.fut,
    nombre: doc.nombre,
    apellido: doc.apellido,
    dni: doc.dni ?? null,
    categorias,
    examenes: ordenarExamenes(vista),
  }
}

export async function obtenerExamen(codigo: string, tipo: string): Promise<ExamenVisible | null> {
  const fut = await buscarFut(codigo)

  if (!fut) {
    return null
  }

  const resultado = await basePayload.find({
    collection: 'examen',
    where: {
      and: [{ fut: { equals: fut.id } }, { tipo: { equals: tipo } }],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  let examen = resultado.docs[0]

  if (!examen || !esTipoExamenGuardado(examen.tipo) || examen.tipo !== tipo) {
    return null
  }

  examen = await asegurarCategorias(examen)

  const preguntas: PreguntaVisible[] = []

  for (const pregunta of examen.preguntas ?? []) {
    if (!pregunta.id || !pregunta.enunciado) {
      continue
    }

    const opciones: string[] = []

    for (const opcion of pregunta.opciones ?? []) {
      if (opcion.texto) {
        opciones.push(opcion.texto)
      }
    }

    const correctos = indicesCorrectos(pregunta)

    preguntas.push({
      id: pregunta.id,
      enunciado: pregunta.enunciado,
      opciones,
      categoria: categoriaDePregunta(pregunta.categoria, examen.tipo),
      varias: correctos.length > 1,
      imagenUrl: pregunta.imagenUrl || null,
      obligatoria: pregunta.clave === true,
      seleccion: seleccionGuardada(pregunta),
    })
  }

  return {
    id: examen.id,
    fut: fut.fut,
    tipo: examen.tipo,
    estado: estadoExamen(examen.estado),
    numeroTeorico: typeof examen.numeroTeorico === 'number' ? examen.numeroTeorico : null,
    puntaje: typeof examen.puntaje === 'number' ? examen.puntaje : null,
    aprobado: examen.aprobado === true,
    abierto: examenEstaAbierto(examen.abierto),
    fase: faseDe(examen),
    preguntas,
  }
}

export async function obtenerExamenParaCorregir(
  codigo: string,
  tipo: string,
): Promise<ExamenCorreccion | null> {
  const fut = await buscarFut(codigo)

  if (!fut) {
    return null
  }

  const resultado = await basePayload.find({
    collection: 'examen',
    where: {
      and: [{ fut: { equals: fut.id } }, { tipo: { equals: tipo } }],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  let examen = resultado.docs[0]

  if (!examen || !esTipoExamenGuardado(examen.tipo) || examen.tipo !== tipo) {
    return null
  }

  examen = await asegurarCategorias(examen)

  const preguntas: PreguntaCorreccion[] = []

  for (const pregunta of examen.preguntas ?? []) {
    if (!pregunta.id || !pregunta.enunciado || typeof pregunta.indiceCorrecta !== 'number') {
      continue
    }

    const opciones: string[] = []

    for (const opcion of pregunta.opciones ?? []) {
      if (opcion.texto) {
        opciones.push(opcion.texto)
      }
    }

    const correctos = indicesCorrectos(pregunta)
    const elegidos = indicesElegidosGuardados(pregunta)

    preguntas.push({
      id: pregunta.id,
      enunciado: pregunta.enunciado,
      opciones,
      categoria: categoriaDePregunta(pregunta.categoria, examen.tipo),
      indiceCorrecta: correctos[0] ?? pregunta.indiceCorrecta,
      indicesCorrectas: correctos,
      respuesta: elegidos[0] ?? null,
      respuestasElegidas: elegidos,
      respuestasOriginales: examen.entregaConservada === true ? (pregunta.respuestasOriginales ?? []) : null,
      clave: pregunta.clave === true,
      varias: correctos.length > 1,
      imagenUrl: pregunta.imagenUrl || null,
      obligatoria: pregunta.clave === true,
      seleccion: elegidos.join(','),
    })
  }

  return {
    id: examen.id,
    fut: fut.fut,
    tipo: examen.tipo,
    estado: estadoExamen(examen.estado),
    numeroTeorico: typeof examen.numeroTeorico === 'number' ? examen.numeroTeorico : null,
    puntaje: typeof examen.puntaje === 'number' ? examen.puntaje : null,
    aprobado: examen.aprobado === true,
    abierto: examenEstaAbierto(examen.abierto),
    fase: faseDe(examen),
    mixto: false,
    entregaConservada: examen.entregaConservada === true,
    puntajeInicial: typeof examen.puntajeInicial === 'number' ? examen.puntajeInicial : null,
    motivoDecision: examen.motivoDecision ?? null,
    rectificaciones: rectificacionesDe(examen),
    preguntas,
  }
}

async function completarFechasEnvio() {
  const resultado = await basePayload.find({
    collection: 'examen',
    where: {
      and: [{ estado: { in: ['enviado', 'corregido', 'rendido'] } }, { enviadoEn: { exists: false } }],
    },
    sort: '-updatedAt',
    limit: 100,
    depth: 0,
    select: { updatedAt: true },
    overrideAccess: true,
  })

  for (const examen of resultado.docs) {
    await basePayload.update({
      collection: 'examen',
      id: examen.id,
      data: { enviadoEn: examen.updatedAt },
      overrideAccess: true,
    })
  }
}

export async function listarExamenesPresentados(pagina: number): Promise<PaginaExamenesPresentados> {
  await completarFechasEnvio()

  const resultado = await basePayload.find({
    collection: 'examen',
    where: { estado: { in: ['enviado', 'corregido', 'rendido'] } },
    sort: '-enviadoEn',
    limit: 1000,
    depth: 1,
    select: {
      fut: true,
      tipo: true,
      estado: true,
      aprobado: true,
      enviadoEn: true,
      updatedAt: true,
      preguntas: { categoria: true },
    },
    overrideAccess: true,
  })

  const catalogo = await listarCategoriasCon(basePayload)
  const partes: ParteExamen[] = []

  for (const examen of resultado.docs) {
    if (!esTipoExamenGuardado(examen.tipo) || !esExamenPresentado(examen.estado) || typeof examen.fut === 'string') {
      continue
    }

    partes.push({
      id: examen.id,
      fut: examen.fut.fut,
      apellido: examen.fut.apellido,
      nombre: examen.fut.nombre,
      tipo: examen.tipo,
      categorias: categoriasGuardadas(examen, catalogo),
      estado: estadoExamen(examen.estado),
      aprobado: examen.aprobado === true,
      presentadoEn: examen.enviadoEn || examen.updatedAt,
    })
  }

  const grupos = agruparPorFut(partes)
  const totalPaginas = grupos.length === 0 ? 0 : Math.ceil(grupos.length / TAMANO_PAGINA_EXAMENES)
  const inicio = (pagina - 1) * TAMANO_PAGINA_EXAMENES
  const filas: ExamenPresentado[] = grupos.slice(inicio, inicio + TAMANO_PAGINA_EXAMENES)

  return {
    filas,
    pagina,
    totalPaginas,
    total: grupos.length,
  }
}

function categoriasGuardadas(
  examen: {
    tipo: string
    preguntas?: { categoria?: string | null }[] | null
    fut: string | { categorias?: string[] | null }
  },
  catalogo: Awaited<ReturnType<typeof listarCategoriasCon>>,
) {
  if (esSlugCategoria(examen.tipo)) {
    return [examen.tipo]
  }

  const slugs: string[] = []

  for (const pregunta of examen.preguntas ?? []) {
    if (pregunta.categoria) {
      slugs.push(pregunta.categoria)
    }
  }

  const encontradas = ordenarSlugs(slugs, catalogo)

  if (encontradas.length > 0) {
    return encontradas
  }

  if (typeof examen.fut === 'string') {
    return []
  }

  const categorias = categoriasValidas(Array.isArray(examen.fut.categorias) ? examen.fut.categorias : [])

  if (categorias.length === 0) {
    return []
  }

  return tiposExamenParaCategorias(categorias, catalogo)
}

export async function obtenerExamenUnificado(codigo: string): Promise<ExamenCorreccion | null> {
  const unico = await obtenerExamenParaCorregir(codigo, TIPO_EXAMEN_UNICO)

  if (unico) {
    return unico
  }

  const fut = await buscarFut(codigo)

  if (!fut) {
    return null
  }

  const resultado = await basePayload.find({
    collection: 'examen',
    where: { fut: { equals: fut.id } },
    limit: 10,
    depth: 0,
    overrideAccess: true,
  })

  const preguntas: PreguntaCorreccion[] = []
  const partes: ParteExamen[] = []
  let abierto = true

  for (const tipo of ORDEN_TIPO) {
    for (const examen of resultado.docs) {
      if (examen.tipo !== tipo || !esExamenPresentado(examen.estado)) {
        continue
      }

      if (!examenEstaAbierto(examen.abierto)) {
        abierto = false
      }

      partes.push({
        id: examen.id,
        fut: fut.fut,
        apellido: fut.apellido,
        nombre: fut.nombre,
        tipo,
        categorias: [tipo],
        estado: estadoExamen(examen.estado),
        aprobado: examen.aprobado === true,
        presentadoEn: examen.updatedAt,
      })

      for (const pregunta of examen.preguntas ?? []) {
        if (!pregunta.id || !pregunta.enunciado || typeof pregunta.indiceCorrecta !== 'number') {
          continue
        }

        const opciones: string[] = []

        for (const opcion of pregunta.opciones ?? []) {
          if (opcion.texto) {
            opciones.push(opcion.texto)
          }
        }

        const correctos = indicesCorrectos(pregunta)
        const elegidos = indicesElegidosGuardados(pregunta)

        preguntas.push({
          id: pregunta.id,
          enunciado: pregunta.enunciado,
          opciones,
          categoria: tipo,
          indiceCorrecta: correctos[0] ?? pregunta.indiceCorrecta,
          indicesCorrectas: correctos,
          respuesta: elegidos[0] ?? null,
          respuestasElegidas: elegidos,
          respuestasOriginales: null,
          clave: pregunta.clave === true,
          varias: correctos.length > 1,
          imagenUrl: pregunta.imagenUrl || null,
          obligatoria: pregunta.clave === true,
          seleccion: elegidos.join(','),
        })
      }
    }
  }

  if (partes.length === 0) {
    return null
  }

  const grupo = agruparPorFut(partes)[0]
  const base = resultado.docs.find(function esLaBase(doc) { return doc.id === grupo.id })

  return {
    id: grupo.id,
    fut: fut.fut,
    tipo: TIPO_EXAMEN_UNICO,
    estado: grupo.estado,
    numeroTeorico:
      base && typeof base.numeroTeorico === 'number' ? base.numeroTeorico : null,
    puntaje: null,
    aprobado: grupo.aprobado,
    abierto,
    fase: 'preparado',
    mixto: grupo.mixto,
    entregaConservada: false,
    puntajeInicial: null,
    motivoDecision: null,
    rectificaciones: [],
    preguntas,
  }
}

function urlImagenPregunta(imagen: Pregunta['imagen']) {
  if (!imagen || typeof imagen === 'string') {
    return null
  }

  return imagen.url || null
}

function aVistaBanco(pregunta: Pregunta): PreguntaBancoVista | null {
  if (!esSlugCategoria(pregunta.tipo) || !pregunta.enunciado) {
    return null
  }

  const opciones: PreguntaBancoVista['opciones'] = []

  for (const opcion of pregunta.opciones ?? []) {
    if (!opcion.texto) {
      continue
    }

    opciones.push({
      texto: opcion.texto,
      esCorrecta: opcion.esCorrecta === true,
    })
  }

  return {
    id: pregunta.id,
    tipo: pregunta.tipo,
    enunciado: pregunta.enunciado,
    esClave: pregunta.esClave === true,
    activa: pregunta.activa !== false,
    imagenUrl: urlImagenPregunta(pregunta.imagen),
    opciones,
  }
}

export async function listarPreguntasBanco() {
  const resultado = await basePayload.find({
    collection: 'pregunta',
    sort: '-createdAt',
    limit: 200,
    depth: 1,
    overrideAccess: true,
  })
  const filas: PreguntaBancoVista[] = []

  for (const pregunta of resultado.docs) {
    const vista = aVistaBanco(pregunta)

    if (vista) {
      filas.push(vista)
    }
  }

  return filas
}

export async function obtenerPreguntaBanco(id: string) {
  try {
    const pregunta = await basePayload.findByID({
      collection: 'pregunta',
      id,
      depth: 1,
      overrideAccess: true,
    })

    return aVistaBanco(pregunta)
  } catch {
    return null
  }
}

function pesoFase(fase: SesionExamen['fase']) {
  if (fase === 'en_curso') {
    return 0
  }

  if (fase === 'pausado') {
    return 1
  }

  if (fase === 'habilitado') {
    return 2
  }

  return 3
}

function compararSesiones(izquierda: SesionExamen, derecha: SesionExamen) {
  return pesoFase(izquierda.fase) - pesoFase(derecha.fase)
}

export async function listarSesionesDeExamen(): Promise<SesionExamen[]> {
  const resultado = await basePayload.find({
    collection: 'examen',
    where: { estado: { equals: 'pendiente' } },
    sort: '-updatedAt',
    limit: 40,
    depth: 1,
    overrideAccess: true,
  })
  const sesiones: SesionExamen[] = []

  for (const examen of resultado.docs) {
    if (!examen.fut || typeof examen.fut === 'string') {
      continue
    }

    const avance = avanceDe(examen.preguntas)

    sesiones.push({
      id: examen.id,
      fut: examen.fut.fut,
      apellido: examen.fut.apellido,
      nombre: examen.fut.nombre,
      dni: examen.fut.dni ?? null,
      fase: faseDe(examen),
      puesto: examen.puesto ?? null,
      respondidas: avance.respondidas,
      total: avance.total,
      actividadEn: examen.actividadEn ?? examen.updatedAt,
    })
  }

  sesiones.sort(compararSesiones)

  return sesiones
}
