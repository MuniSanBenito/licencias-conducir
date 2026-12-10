import type { CollectionBeforeValidateHook, CollectionConfig } from 'payload'
import { esSlugCategoria } from '@/exams/reglas'
import { soloAutenticados } from '../access'

type OpcionPregunta = {
  esCorrecta?: boolean | null
}

function validarCorrectas({
  data,
}: {
  data?: { opciones?: OpcionPregunta[] | null }
}) {
  if (!data?.opciones) {
    return data
  }

  const opciones = data.opciones
  let correctas = 0

  for (const opcion of opciones) {
    if (opcion.esCorrecta === true) {
      correctas += 1
    }
  }

  if (opciones.length < 2) {
    throw new Error('La pregunta necesita al menos dos opciones')
  }

  if (correctas < 1) {
    throw new Error('Marcá al menos una opción correcta')
  }

  return data
}

const validarTipo: CollectionBeforeValidateHook = async function ({ data, req }) {
  const tipo = data && typeof data.tipo === 'string' ? data.tipo : ''

  if (!esSlugCategoria(tipo)) {
    throw new Error('Elegí el tipo de pregunta')
  }

  const encontrada = await req.payload.find({
    collection: 'categoria-examen',
    where: { slug: { equals: tipo } },
    limit: 1,
    depth: 0,
    req,
    overrideAccess: true,
  })

  if (encontrada.totalDocs === 0) {
    throw new Error('Elegí el tipo de pregunta')
  }

  return data
}

export const Pregunta: CollectionConfig = {
  slug: 'pregunta',
  labels: {
    singular: 'Pregunta',
    plural: 'Preguntas',
  },
  admin: {
    useAsTitle: 'enunciado',
    group: 'Exámenes',
    description: 'Banco local. Cada pregunta pertenece a un tipo de examen.',
    defaultColumns: ['enunciado', 'tipo', 'activa'],
  },
  access: {
    read: soloAutenticados,
    create: soloAutenticados,
    update: soloAutenticados,
    delete: soloAutenticados,
  },
  timestamps: true,
  hooks: {
    beforeValidate: [validarCorrectas, validarTipo],
  },
  fields: [
    {
      name: 'tipo',
      type: 'text',
      required: true,
      index: true,
      admin: { description: 'Slug de la categoría del examen.' },
    },
    {
      name: 'enunciado',
      type: 'textarea',
      required: true,
    },
    {
      name: 'esClave',
      type: 'checkbox',
      label: 'Pregunta clave',
      defaultValue: false,
      admin: {
        description: 'Si se responde mal, el examen no puede aprobarse.',
      },
    },
    {
      name: 'imagen',
      type: 'upload',
      relationTo: 'imagen-pregunta',
      admin: {
        description: 'Opcional. Por ejemplo, la señal que hay que reconocer.',
      },
    },
    {
      name: 'activa',
      type: 'checkbox',
      defaultValue: true,
    },
    {
      name: 'opciones',
      type: 'array',
      required: true,
      minRows: 2,
      fields: [
        { name: 'texto', type: 'text', required: true },
        { name: 'esCorrecta', type: 'checkbox', label: 'Correcta', defaultValue: false },
      ],
    },
  ],
}
