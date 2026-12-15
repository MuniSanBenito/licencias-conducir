import type { CollectionConfig } from 'payload'
import { soloAutenticados } from '../access'

export const Puesto: CollectionConfig = {
  slug: 'puesto',
  labels: {
    singular: 'Puesto',
    plural: 'Puestos',
  },
  admin: {
    useAsTitle: 'nombre',
    group: 'Exámenes',
    description: 'Tablet de la sala. El personal genera un código de un solo uso y, al usarlo, queda habilitada.',
    defaultColumns: ['nombre', 'habilitado', 'vistoEn'],
  },
  access: {
    read: soloAutenticados,
    create: soloAutenticados,
    update: soloAutenticados,
    delete: soloAutenticados,
  },
  timestamps: true,
  fields: [
    {
      name: 'codigo',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    { name: 'nombre', type: 'text', required: true },
    {
      name: 'vistoEn',
      type: 'date',
      index: true,
      admin: { date: { pickerAppearance: 'dayAndTime' } },
    },
    {
      name: 'codigoAcceso',
      type: 'text',
      index: true,
      admin: {
        description: 'Hash del código de un solo uso. Se borra cuando la tablet lo usa.',
      },
    },
    {
      name: 'habilitado',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description: 'La tablet ya usó el código y puede tomar exámenes hasta que el personal la deshabilite.',
      },
    },
  ],
}
