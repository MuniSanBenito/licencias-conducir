import type { CollectionBeforeChangeHook, CollectionBeforeDeleteHook, CollectionConfig } from 'payload'
import { esSlugCategoria, slugDeNombre } from '@/exams/reglas'
import { soloAutenticados } from '../access'

const prepararCategoria: CollectionBeforeChangeHook = function ({ data, originalDoc, operation }) {
  const nombre = typeof data.nombre === 'string' ? data.nombre : ''

  if (operation === 'update' && originalDoc && typeof originalDoc.slug === 'string') {
    data.slug = originalDoc.slug
  } else {
    const pedido = typeof data.slug === 'string' && data.slug.length > 0 ? data.slug : nombre
    data.slug = slugDeNombre(pedido)
  }

  if (typeof data.slug !== 'string' || !esSlugCategoria(data.slug)) {
    throw new Error('El nombre no sirve como identificador')
  }

  if (typeof data.cantidad === 'number' && (!Number.isInteger(data.cantidad) || data.cantidad < 1)) {
    throw new Error('La cantidad tiene que ser un entero de 1 o más')
  }

  return data
}

const impedirBorradoConPreguntas: CollectionBeforeDeleteHook = async function ({ id, req }) {
  const doc = await req.payload.findByID({
    collection: 'categoria-examen',
    id,
    depth: 0,
    req,
    overrideAccess: true,
  })
  const preguntas = await req.payload.count({
    collection: 'pregunta',
    where: { tipo: { equals: doc.slug } },
    req,
    overrideAccess: true,
  })

  if (preguntas.totalDocs > 0) {
    throw new Error('Esta categoría tiene preguntas. Desactivala en lugar de borrarla.')
  }
}

export const CategoriaExamen: CollectionConfig = {
  slug: 'categoria-examen',
  labels: {
    singular: 'Categoría de examen',
    plural: 'Categorías de examen',
  },
  admin: {
    useAsTitle: 'nombre',
    group: 'Exámenes',
    description: 'Cada categoría define cuántas preguntas entran en el examen. Las claves entran siempre.',
    defaultColumns: ['nombre', 'cantidad', 'siempre', 'activa'],
  },
  access: {
    read: soloAutenticados,
    create: soloAutenticados,
    update: soloAutenticados,
    delete: soloAutenticados,
  },
  timestamps: true,
  hooks: {
    beforeChange: [prepararCategoria],
    beforeDelete: [impedirBorradoConPreguntas],
  },
  fields: [
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        description: 'Se arma con el nombre y no cambia. Las preguntas y los trámites lo usan.',
      },
    },
    { name: 'nombre', type: 'text', required: true },
    {
      name: 'cantidad',
      type: 'number',
      required: true,
      min: 1,
      defaultValue: 100,
      admin: {
        description: 'Cuántas preguntas activas entran en el examen. Si hay menos, entran todas.',
      },
    },
    {
      name: 'siempre',
      type: 'checkbox',
      label: 'Entra en todos los exámenes',
      defaultValue: false,
      admin: {
        description: 'General entra sola. Las demás se eligen en el trámite.',
      },
    },
    {
      name: 'orden',
      type: 'number',
      required: true,
      defaultValue: 0,
      admin: { description: 'Orden de la sección dentro del examen. El menor va primero.' },
    },
    {
      name: 'activa',
      type: 'checkbox',
      label: 'Activa',
      defaultValue: true,
      admin: { description: 'Una inactiva no entra en exámenes nuevos ni se ofrece en el trámite.' },
    },
  ],
}
