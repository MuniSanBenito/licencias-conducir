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

export async function asegurarCategoriasExamen(payload: Payload) {
  for (const categoria of CATALOGO_INICIAL) {
    const existente = await payload.find({
      collection: 'categoria-examen',
      where: { slug: { equals: categoria.slug } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })

    if (existente.totalDocs > 0) {
      continue
    }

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
  }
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
