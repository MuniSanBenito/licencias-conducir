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
    description: 'Tablet de la sala. El personal le pone nombre una sola vez.',
    defaultColumns: ['nombre', 'codigo', 'vistoEn'],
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
  ],
}
