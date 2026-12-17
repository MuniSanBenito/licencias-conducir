import type { Access } from 'payload'

export const soloAutenticados: Access = function ({ req }) {
  return Boolean(req.user)
}

export const soloAdminDev: Access = function ({ req }) {
  return req.user?.collection === 'dev'
}
