import type { Payload, PayloadRequest } from 'payload'
import { listarCategoriasCon, estadoCategoria } from './categorias-examen'
import { elegirPreguntas } from './elegir-preguntas'
import type { PreguntaArmada } from './rearmar-preguntas'
import { TIPO_EXAMEN_UNICO, tiposExamenParaCategorias } from './reglas'

type OpcionBanco = {
  texto: string
  esCorrecta?: boolean | null
}

type ImagenBanco = {
  url?: string | null
}

type PreguntaBanco = {
  enunciado: string
  esClave?: boolean | null
  imagen?: string | ImagenBanco | null
  opciones?: OpcionBanco[] | null
}

type GenerarExamenesArgs = {
  payload: Payload
  req?: PayloadRequest
  futId: string
  futCodigo: string
  categorias: readonly string[]
}

function urlDeImagen(imagen: PreguntaBanco['imagen']) {
  if (!imagen || typeof imagen === 'string') {
    return null
  }

  if (typeof imagen.url === 'string' && imagen.url.length > 0) {
    return imagen.url
  }

  return null
}

function armarSnapshot(pregunta: PreguntaBanco, categoria: string): PreguntaArmada {
  const opciones = pregunta.opciones ?? []
  const textos: { texto: string }[] = []
  const indicesCorrectas: number[] = []

  for (let indice = 0; indice < opciones.length; indice += 1) {
    textos.push({ texto: opciones[indice].texto })

    if (opciones[indice].esCorrecta === true) {
      indicesCorrectas.push(indice)
    }
  }

  if (indicesCorrectas.length === 0) {
    throw new Error('La pregunta no tiene opción correcta')
  }

  const imagenUrl = urlDeImagen(pregunta.imagen)

  return {
    enunciado: pregunta.enunciado,
    indiceCorrecta: indicesCorrectas[0],
    indicesCorrectas,
    clave: pregunta.esClave === true,
    ...(imagenUrl ? { imagenUrl } : {}),
    categoria,
    opciones: textos,
  }
}

function preguntasDelBanco(docs: PreguntaBanco[], categoria: string) {
  const preguntas: ReturnType<typeof armarSnapshot>[] = []

  for (const pregunta of docs) {
    preguntas.push(armarSnapshot(pregunta, categoria))
  }

  return preguntas
}

const PAGINAS_BANCO = 50

async function bancoActivo(payload: Payload, tipo: string, req?: PayloadRequest) {
  const docs: PreguntaBanco[] = []
  let pagina = 1

  while (pagina <= PAGINAS_BANCO) {
    const banco = await payload.find({
      collection: 'pregunta',
      where: {
        and: [{ tipo: { equals: tipo } }, { activa: { equals: true } }],
      },
      sort: 'createdAt',
      limit: 100,
      page: pagina,
      depth: 1,
      ...(req ? { req } : {}),
    })

    for (const doc of banco.docs) {
      docs.push(doc)
    }

    if (banco.hasNextPage !== true) {
      break
    }

    pagina += 1
  }

  return docs
}

export async function preguntasActivasDeTipo(payload: Payload, tipo: string, req?: PayloadRequest) {
  const categoria = await estadoCategoria(payload, tipo, req)

  if (categoria.estado === 'ausente') {
    throw new Error(`No existe la categoría ${tipo}`)
  }

  if (categoria.estado === 'inactiva') {
    throw new Error(`La categoría ${tipo} no está activa`)
  }

  const docs = await bancoActivo(payload, tipo, req)

  if (docs.length === 0) {
    throw new Error(`No hay preguntas activas para el examen ${tipo}`)
  }

  return elegirPreguntas(preguntasDelBanco(docs, tipo), categoria.cantidad, Math.random)
}

async function preguntasDeTipo(args: GenerarExamenesArgs, tipo: string) {
  return preguntasActivasDeTipo(args.payload, tipo, args.req)
}

export async function generarExamenesParaFut(args: GenerarExamenesArgs) {
  const catalogo = await listarCategoriasCon(args.payload, args.req)
  const tipos = tiposExamenParaCategorias(args.categorias, catalogo)
  const existente = await args.payload.find({
    collection: 'examen',
    where: { fut: { equals: args.futId } },
    limit: 1,
    depth: 0,
    ...(args.req ? { req: args.req } : {}),
  })

  if (existente.totalDocs > 0) {
    return
  }

  const preguntas: ReturnType<typeof armarSnapshot>[] = []

  for (const tipo of tipos) {
    const delTipo = await preguntasDeTipo(args, tipo)
    preguntas.push(...delTipo)
  }

  await args.payload.create({
    collection: 'examen',
    ...(args.req ? { req: args.req } : {}),
    data: {
      titulo: `Examen · ${args.futCodigo}`,
      fut: args.futId,
      tipo: TIPO_EXAMEN_UNICO,
      estado: 'pendiente',
      fase: 'preparado',
      abierto: false,
      aprobado: false,
      preguntas,
    },
  })
}
