import { headers } from 'next/headers'
import { basePayload } from './server'

export async function sesionActual() {
  const headersStore = await headers()

  return basePayload.auth({ headers: headersStore })
}

export async function usuarioEvaluador() {
  const auth = await sesionActual()

  if (auth.user?.collection !== 'usuario') {
    return null
  }

  return auth.user
}
