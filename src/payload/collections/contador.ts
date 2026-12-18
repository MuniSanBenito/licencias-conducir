import type { CollectionConfig } from 'payload'
import { soloAutenticados } from '../access'

// Guarda los contadores internos que el sistema incrementa de forma atómica.
// No se usa desde el panel: solo la lógica de exámenes lo toca por modelo.
export const Contador: CollectionConfig = {
  slug: 'contador',
  labels: {
    singular: 'Contador',
    plural: 'Contadores',
  },
  admin: {
    hidden: true,
  },
  access: {
    read: soloAutenticados,
    create: soloAutenticados,
    update: soloAutenticados,
    delete: soloAutenticados,
  },
  timestamps: true,
  fields: [
    { name: 'clave', type: 'text', required: true, unique: true, index: true },
    { name: 'valor', type: 'number', required: true, defaultValue: 0 },
  ],
}
