import type { Payload, PayloadRequest } from 'payload'
import {
  CANTIDAD_PREGUNTAS_INICIAL,
  CATALOGO_INICIAL,
  type CategoriaCatalogo,
} from './reglas'

export type CategoriaExamenVista = CategoriaCatalogo & { id: string }

type DocumentoCategoria = {
  id: string
  slug?: string | null
  nombre?: string | null
  cantidad?: number | null
  siempre?: boolean | null
  orden?: number | null
  activa?: boolean | null
}

function cantidadGuardada(valor: number | null | undefined) {
  if (typeof valor === 'number' && Number.isInteger(valor) && valor >= 1) {
    return valor
  }

  return CANTIDAD_PREGUNTAS_INICIAL
}

export function aCategoriaExamen(doc: DocumentoCategoria): CategoriaExamenVista | null {
  if (!doc.slug || !doc.nombre) {
    return null
  }

  return {
    id: doc.id,
    slug: doc.slug,
    nombre: doc.nombre,
    cantidad: cantidadGuardada(doc.cantidad),
    siempre: doc.siempre === true,
    orden: typeof doc.orden === 'number' ? doc.orden : 0,
    activa: doc.activa !== false,
  }
}

export async function listarCategoriasCon(payload: Payload, req?: PayloadRequest) {
  const resultado = await payload.find({
    collection: 'categoria-examen',
    sort: 'orden',
    limit: 200,
    depth: 0,
    overrideAccess: true,
    ...(req ? { req } : {}),
  })
  const categorias: CategoriaExamenVista[] = []

  for (const doc of resultado.docs) {
    const vista = aCategoriaExamen(doc)

    if (vista) {
      categorias.push(vista)
    }
  }

  return categorias
}

let siembraEnCurso: Promise<void> | undefined

function textosDeError(error: unknown) {
  const textos: string[] = []

  if (error instanceof Error) {
    textos.push(error.message)
  }

  if (!error || typeof error !== 'object') {
    return textos
  }

  const detalle = error as {
    data?: { errors?: { message?: string }[] }
    errors?: { message?: string }[]
  }

  for (const campo of detalle.errors ?? []) {
    if (campo.message) {
      textos.push(campo.message)
    }
  }

  for (const campo of detalle.data?.errors ?? []) {
    if (campo.message) {
      textos.push(campo.message)
    }
  }

  return textos
}

function esConflictoDeArranque(error: unknown) {
  const texto = textosDeError(error).join(' ')

  return (
    texto.includes('already in use') ||
    texto.includes('WriteConflict') ||
    texto.includes('LockTimeout') ||
    texto.includes('Unable to acquire') ||
    texto.includes('Please retry')
  )
}

function esDuplicado(error: unknown) {
  const texto = textosDeError(error).join(' ').toLowerCase()

  return (
    texto.includes('único') ||
    texto.includes('unique') ||
    texto.includes('e11000') ||
    texto.includes('duplicate')
  )
}

async function asegurarIndiceSlug(payload: Payload) {
  try {
    const modelo = payload.db.collections['categoria-examen']
    await modelo.collection.createIndex({ slug: 1 }, { unique: true })
  } catch {
    // Con copias ya guardadas Mongo no puede crear el índice.
    // El próximo arranque, después de borrarlas, lo crea.
  }
}

async function crearCategoriaInicial(payload: Payload, categoria: (typeof CATALOGO_INICIAL)[number]) {
  for (let intento = 1; intento <= 8; intento += 1) {
    const existente = await payload.find({
      collection: 'categoria-examen',
      where: { slug: { equals: categoria.slug } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })

    if (existente.totalDocs > 0) {
      return
    }

    try {
      await payload.create({
        collection: 'categoria-examen',
        data: {
          slug: categoria.slug,
          nombre: categoria.nombre,
          cantidad: categoria.cantidad,
          siempre: categoria.siempre,
          orden: categoria.orden,
          activa: true,
        },
        overrideAccess: true,
      })
      return
    } catch (error) {
      if (esDuplicado(error)) {
        return
      }

      if (!esConflictoDeArranque(error) || intento === 8) {
        throw error
      }

      await new Promise(function esperar(resolver) {
        setTimeout(resolver, 150 * intento)
      })
    }
  }
}

async function sembrarCategorias(payload: Payload) {
  await asegurarIndiceSlug(payload)

  for (const categoria of CATALOGO_INICIAL) {
    await crearCategoriaInicial(payload, categoria)
  }
}

export function asegurarCategoriasExamen(payload: Payload) {
  if (!siembraEnCurso) {
    siembraEnCurso = sembrarCategorias(payload).finally(function liberar() {
      siembraEnCurso = undefined
    })
  }

  return siembraEnCurso
}

export async function estadoCategoria(payload: Payload, slug: string, req?: PayloadRequest) {
  const resultado = await payload.find({
    collection: 'categoria-examen',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    ...(req ? { req } : {}),
  })
  const doc = resultado.docs[0]

  if (!doc) {
    return { estado: 'ausente' } as const
  }

  if (doc.activa === false) {
    return { estado: 'inactiva' } as const
  }

  return { estado: 'ok', cantidad: cantidadGuardada(doc.cantidad) } as const
}
