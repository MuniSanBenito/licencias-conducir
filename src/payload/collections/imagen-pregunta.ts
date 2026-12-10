import type { CollectionConfig } from 'payload'
import { soloAutenticados } from '../access'

export const ImagenPregunta: CollectionConfig = {
  slug: 'imagen-pregunta',
  labels: {
    singular: 'Imagen de pregunta',
    plural: 'Imágenes de preguntas',
  },
  admin: {
    description: 'Imágenes del banco, por ejemplo una señal de tránsito.',
  },
  access: {
    read: () => true,
    create: soloAutenticados,
    update: soloAutenticados,
    delete: soloAutenticados,
  },
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    filesRequiredOnCreate: true,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      defaultValue: 'Imagen de la pregunta',
    },
  ],
}
