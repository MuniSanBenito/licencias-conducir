import type { CollectionConfig } from 'payload'
import { soloAdminDev } from '../access'

export const Dev: CollectionConfig = {
  slug: 'dev',
  labels: {
    singular: 'Administrador',
    plural: 'Administradores',
  },
  admin: {
    useAsTitle: 'email',
    group: 'Acceso',
    description:
      'Administradores del panel. El primero se crea al abrir /admin con la base vacía. Desde acá se dan de alta los evaluadores.',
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
