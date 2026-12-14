export const MENSAJE_PREGUNTA_CLAVE =
  'Una pregunta clave está mal o quedó en blanco. Corregila para poder aprobar.'
export const MENSAJE_OPCIONES_MINIMAS = 'La pregunta necesita al menos dos opciones'
export const MENSAJE_SIN_CORRECTA = 'Marcá al menos una opción correcta'

export type OpcionBancoInput = {
  texto: string
  esCorrecta: boolean
}

type ResultadoOpciones =
  | { ok: true; opciones: OpcionBancoInput[] }
  | { ok: false; error: string }

function porNumero(izquierda: number, derecha: number) {
  return izquierda - derecha
}

export function mismosIndices(izquierda: readonly number[], derecha: readonly number[]) {
  if (izquierda.length !== derecha.length) {
    return false
  }

  const ordenIzquierda = [...izquierda].sort(porNumero)
  const ordenDerecha = [...derecha].sort(porNumero)

  for (let indice = 0; indice < ordenIzquierda.length; indice += 1) {
    if (ordenIzquierda[indice] !== ordenDerecha[indice]) {
      return false
    }
  }

  return true
}

export function indicesCorrectos(pregunta: {
  indiceCorrecta?: number | null
  indicesCorrectas?: readonly number[] | null
}) {
  const lista: number[] = []

  for (const indice of pregunta.indicesCorrectas ?? []) {
    if (typeof indice === 'number' && Number.isInteger(indice) && indice >= 0) {
      lista.push(indice)
    }
  }

  if (lista.length > 0) {
    return lista.sort(porNumero)
  }

  if (typeof pregunta.indiceCorrecta === 'number' && Number.isInteger(pregunta.indiceCorrecta) && pregunta.indiceCorrecta >= 0) {
    return [pregunta.indiceCorrecta]
  }

  return []
}

export function indicesElegidosGuardados(pregunta: {
  respuesta?: number | null
  respuestasElegidas?: readonly number[] | null
}) {
  const lista: number[] = []

  for (const indice of pregunta.respuestasElegidas ?? []) {
    if (typeof indice === 'number' && Number.isInteger(indice) && indice >= 0) {
      lista.push(indice)
    }
  }

  if (lista.length > 0) {
    return lista.sort(porNumero)
  }

  if (typeof pregunta.respuesta === 'number' && Number.isInteger(pregunta.respuesta) && pregunta.respuesta >= 0) {
    return [pregunta.respuesta]
  }

  return []
}

export function normalizarSeleccion(valor: string | readonly string[] | undefined) {
  const partes = Array.isArray(valor) ? valor : valor ? [valor] : []
  const indices: number[] = []

  for (const parte of partes) {
    if (!/^\d+$/.test(parte)) {
      continue
    }

    const indice = Number(parte)

    if (!indices.includes(indice)) {
      indices.push(indice)
    }
  }

  return indices.sort(porNumero).join(',')
}

export function parsearIndicesOpcional(valor: string, totalOpciones: number) {
  if (!valor) {
    return []
  }

  return parsearIndices(valor, totalOpciones)
}

export function parsearIndices(valor: string, totalOpciones: number) {
  if (!valor) {
    throw new Error('Respondé todas las preguntas')
  }

  const partes = valor.split(',')
  const indices: number[] = []

  for (const parte of partes) {
    if (!/^\d+$/.test(parte)) {
      throw new Error('Hay una respuesta inválida')
    }

    const indice = Number(parte)

    if (indice >= totalOpciones) {
      throw new Error('Hay una respuesta inválida')
    }

    if (!indices.includes(indice)) {
      indices.push(indice)
    }
  }

  if (indices.length === 0) {
    throw new Error('Respondé todas las preguntas')
  }

  return indices.sort(porNumero)
}

export function puntajeDeConjuntos(
  elegidas: readonly (readonly number[])[],
  correctas: readonly (readonly number[])[],
) {
  if (elegidas.length !== correctas.length || correctas.length === 0) {
    throw new Error('La cantidad de respuestas no coincide con el examen')
  }

  let aciertos = 0

  for (let indice = 0; indice < correctas.length; indice += 1) {
    if (mismosIndices(elegidas[indice], correctas[indice])) {
      aciertos += 1
    }
  }

  return {
    aciertos,
    puntaje: Math.round((aciertos / correctas.length) * 100),
  }
}

export function puedeAprobarConClaves(
  elegidas: readonly (readonly number[])[],
  correctas: readonly (readonly number[])[],
  claves: readonly boolean[],
) {
  if (elegidas.length !== claves.length || correctas.length !== claves.length) {
    throw new Error('La cantidad de respuestas no coincide con el examen')
  }

  for (let indice = 0; indice < claves.length; indice += 1) {
    if (claves[indice] && !mismosIndices(elegidas[indice], correctas[indice])) {
      return false
    }
  }

  return true
}

export function indicesDeSeleccion(valor: string | readonly string[] | undefined) {
  const texto = normalizarSeleccion(valor)

  if (!texto) {
    return []
  }

  const indices: number[] = []

  for (const parte of texto.split(',')) {
    indices.push(Number(parte))
  }

  return indices
}

export function camposConservados(pregunta: {
  indiceCorrecta?: number | null
  indicesCorrectas?: readonly number[] | null
  clave?: boolean | null
  imagenUrl?: string | null
  respuesta?: number | null
  respuestasElegidas?: readonly number[] | null
  respuestasOriginales?: readonly number[] | null
}) {
  const correctos = indicesCorrectos(pregunta)
  const elegidos = indicesElegidosGuardados(pregunta)

  return {
    indiceCorrecta: correctos[0] ?? pregunta.indiceCorrecta ?? 0,
    indicesCorrectas: correctos,
    clave: pregunta.clave === true,
    ...(pregunta.imagenUrl ? { imagenUrl: pregunta.imagenUrl } : {}),
    ...(elegidos.length > 0 ? { respuesta: elegidos[0], respuestasElegidas: elegidos } : {}),
    ...(Array.isArray(pregunta.respuestasOriginales)
      ? { respuestasOriginales: [...pregunta.respuestasOriginales] }
      : {}),
  }
}

export function validarOpcionesBanco(opciones: readonly OpcionBancoInput[]): ResultadoOpciones {
  const limpias: OpcionBancoInput[] = []
  let correctas = 0

  for (const opcion of opciones) {
    const texto = opcion.texto.trim()

    if (!texto) {
      continue
    }

    const esCorrecta = opcion.esCorrecta === true
    limpias.push({ texto, esCorrecta })

    if (esCorrecta) {
      correctas += 1
    }
  }

  if (limpias.length < 2) {
    return { ok: false, error: MENSAJE_OPCIONES_MINIMAS }
  }

  if (correctas < 1) {
    return { ok: false, error: MENSAJE_SIN_CORRECTA }
  }

  return { ok: true, opciones: limpias }
}
