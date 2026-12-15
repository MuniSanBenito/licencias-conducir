import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'

export const LARGO_CODIGO_PUESTO = 6

export type DecisionIdentificacion = 'tablet' | 'categorias' | 'datos' | 'crear' | 'entrar'

export function generarCodigoPuesto() {
  return randomInt(0, 1_000_000).toString().padStart(LARGO_CODIGO_PUESTO, '0')
}

export function normalizarCodigoPuesto(codigo: string) {
  return codigo.replace(/\D/g, '')
}

export function hashCodigoPuesto(codigo: string, secreto: string) {
  return createHmac('sha256', secreto).update(normalizarCodigoPuesto(codigo)).digest('base64url')
}

export function codigoPuestoCoincide(hash: string | null | undefined, codigo: string, secreto: string) {
  if (!hash) {
    return false
  }

  const actual = Buffer.from(hashCodigoPuesto(codigo, secreto))
  const guardado = Buffer.from(hash)

  if (actual.length !== guardado.length) {
    return false
  }

  return timingSafeEqual(actual, guardado)
}

export function tabletEstaHabilitada(habilitado: boolean | null | undefined) {
  return habilitado === true
}

export function decisionDeIdentificacion(input: {
  tabletHabilitada: boolean
  existe: boolean
  datosCoinciden: boolean
  cantidadCategorias: number
}): DecisionIdentificacion {
  if (!input.tabletHabilitada) {
    return 'tablet'
  }

  if (!input.existe) {
    return input.cantidadCategorias > 0 ? 'crear' : 'categorias'
  }

  return input.datosCoinciden ? 'entrar' : 'datos'
}
