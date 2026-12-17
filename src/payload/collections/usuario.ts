import type { CollectionConfig } from 'payload'
import { soloAdminDev } from '../access'

export const Usuario: CollectionConfig = {
  slug: 'usuario',
  labels: {
    singular: 'Usuario',
    plural: 'Usuarios',
  },
  admin: {
    useAsTitle: 'email',
    group: 'Acceso',
    description: 'Evaluadores del escritorio. Los crea un administrador desde este panel.',
  },
  auth: true,
  trash: true,
  access: {
    create: soloAdminDev,
    read: soloAdminDev,
    update: soloAdminDev,
    delete: soloAdminDev,
    unlock: soloAdminDev,
  },
  fields: [],
}
