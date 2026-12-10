import type { CollectionConfig } from 'payload'
import { esSlugCategoria, TIPO_EXAMEN_UNICO } from '@/exams/reglas'
import { soloAutenticados } from '../access'

function validarTipoExamen(value: string | null | undefined) {
  if (value === TIPO_EXAMEN_UNICO || (typeof value === 'string' && esSlugCategoria(value))) {
    return true
  }

  return 'Elegí el tipo de examen'
}

function validarCategoriaPregunta(value: string | null | undefined) {
  if (!value || esSlugCategoria(value)) {
    return true
  }

  return 'La categoría de la pregunta no sirve'
}

export const Examen: CollectionConfig = {
  slug: 'examen',
  labels: {
    singular: 'Examen',
    plural: 'Exámenes',
  },
  admin: {
    useAsTitle: 'titulo',
    group: 'Exámenes',
    description: 'Instancia generada para un FUT. Las preguntas quedan congeladas al crearlo.',
    defaultColumns: ['titulo', 'tipo', 'estado', 'puntaje', 'aprobado'],
  },
  access: {
    read: soloAutenticados,
    create: soloAutenticados,
    update: soloAutenticados,
    delete: soloAutenticados,
  },
  timestamps: true,
  fields: [
    { name: 'titulo', type: 'text', required: true },
    {
      name: 'fut',
      type: 'relationship',
      relationTo: 'fut',
      required: true,
      index: true,
    },
    {
      name: 'tipo',
      type: 'text',
      required: true,
      validate: validarTipoExamen,
    },
    {
      name: 'estado',
      type: 'select',
      required: true,
      defaultValue: 'pendiente',
      options: [
        { label: 'Pendiente', value: 'pendiente' },
        { label: 'Enviado', value: 'enviado' },
        { label: 'Corregido', value: 'corregido' },
        { label: 'Rendido', value: 'rendido' },
      ],
      admin: {
        description: 'Enviado espera al evaluador. Corregido ya tiene su decisión.',
      },
    },
    {
      name: 'abierto',
      type: 'checkbox',
      defaultValue: true,
      label: 'Abierto',
      admin: {
        description: 'Cerrado impide que la persona responda. No corrige ni borra respuestas.',
      },
    },
    { name: 'puntaje', type: 'number' },
    { name: 'aprobado', type: 'checkbox', defaultValue: false },
    {
      name: 'enviadoEn',
      type: 'date',
      index: true,
      admin: {
        readOnly: true,
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Momento en que se presentó el examen. No cambia al corregir.',
      },
    },
    {
      name: 'preguntas',
      type: 'array',
      required: true,
      fields: [
        { name: 'enunciado', type: 'textarea', required: true },
        {
          name: 'indiceCorrecta',
          type: 'number',
          required: true,
          admin: { readOnly: true },
        },
        {
          name: 'indicesCorrectas',
          type: 'number',
          hasMany: true,
          admin: { readOnly: true },
        },
        {
          name: 'clave',
          type: 'checkbox',
          defaultValue: false,
          admin: {
            readOnly: true,
            description: 'Si está mal, el examen no puede aprobarse.',
          },
        },
        {
          name: 'imagenUrl',
          type: 'text',
          admin: { readOnly: true },
        },
        {
          name: 'respuesta',
          type: 'number',
          admin: {
            description: 'Primera opción elegida. Se conserva para los exámenes de una sola respuesta.',
          },
        },
        {
          name: 'respuestasElegidas',
          type: 'number',
          hasMany: true,
          admin: {
            description: 'Opciones elegidas. Quien rinde las envía y el evaluador puede cambiarlas.',
          },
        },
        {
          name: 'categoria',
          type: 'text',
          validate: validarCategoriaPregunta,
          admin: {
            readOnly: true,
            description: 'Categoría de esta pregunta dentro del examen único.',
          },
        },
        {
          name: 'opciones',
          type: 'array',
          required: true,
          fields: [{ name: 'texto', type: 'text', required: true }],
        },
      ],
    },
  ],
}
