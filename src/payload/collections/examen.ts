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
    defaultColumns: ['titulo', 'numeroTeorico', 'tipo', 'estado', 'puntaje', 'aprobado'],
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
      name: 'fase',
      type: 'select',
      defaultValue: 'preparado',
      options: [
        { label: 'Preparado', value: 'preparado' },
        { label: 'Habilitado', value: 'habilitado' },
        { label: 'En curso', value: 'en_curso' },
        { label: 'Pausado', value: 'pausado' },
      ],
      admin: {
        description: 'Preparado espera la habilitación. En curso ya empezó en la tablet.',
      },
    },
    {
      name: 'puesto',
      type: 'text',
      index: true,
      admin: {
        description: 'Tablet asignada para este intento.',
      },
    },
    {
      name: 'actividadEn',
      type: 'date',
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Último guardado o cambio de la sesión.',
      },
    },
    {
      name: 'abierto',
      type: 'checkbox',
      defaultValue: false,
      label: 'Abierto',
      admin: {
        description: 'La tablet puede responder solo cuando la fase es en curso.',
      },
    },
    { name: 'puntaje', type: 'number' },
    {
      name: 'numeroTeorico',
      type: 'number',
      index: true,
      admin: {
        readOnly: true,
        description: 'Número consecutivo que asigna el sistema al corregir el examen. No cambia al re-corregir.',
      },
    },
    { name: 'puntajeInicial', type: 'number', admin: { readOnly: true, description: 'Nota de la entrega, antes de corregir.' } },
    {
      name: 'entregaConservada',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        readOnly: true,
        description: 'La entrega original quedó guardada aparte de la corrección.',
      },
    },
    { name: 'aprobado', type: 'checkbox', defaultValue: false },
    { name: 'motivoDecision', type: 'textarea' },
    {
      name: 'corregidoEn',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' }, readOnly: true },
    },
    { name: 'corregidoPorNombre', type: 'text', admin: { readOnly: true } },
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
            description: 'Opciones vigentes. Empiezan como la entrega y el instructor puede cambiarlas.',
          },
        },
        {
          name: 'respuestasOriginales',
          type: 'number',
          hasMany: true,
          admin: {
            readOnly: true,
            description: 'Opciones que entregó la persona. No cambian al corregir.',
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
    {
      name: 'rectificaciones',
      type: 'array',
      admin: {
        readOnly: true,
        description: 'Cada cambio del instructor sobre la entrega.',
      },
      fields: [
        { name: 'preguntaId', type: 'text', required: true },
        { name: 'anteriores', type: 'number', hasMany: true },
        { name: 'nuevas', type: 'number', hasMany: true },
        { name: 'motivo', type: 'textarea' },
        { name: 'responsableId', type: 'text' },
        { name: 'responsableNombre', type: 'text' },
        { name: 'fecha', type: 'date', required: true },
      ],
    },
  ],
}
