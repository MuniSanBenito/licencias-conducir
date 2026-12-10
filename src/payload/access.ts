import type { Access } from 'payload'

export const soloAutenticados: Access = ({ req }) => Boolean(req.user)
