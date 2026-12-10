export function elegirPreguntas<T extends { clave?: boolean | null }>(
  preguntas: readonly T[],
  cantidad: number,
  aleatorio: () => number,
) {
  const claves: T[] = []
  const resto: T[] = []

  for (const pregunta of preguntas) {
    if (pregunta.clave === true) {
      claves.push(pregunta)
    } else {
      resto.push(pregunta)
    }
  }

  if (claves.length >= cantidad) {
    return barajar(claves, aleatorio)
  }

  const sorteadas = barajar(resto, aleatorio).slice(0, cantidad - claves.length)

  return barajar([...claves, ...sorteadas], aleatorio)
}

function indiceAleatorio(tope: number, aleatorio: () => number) {
  const crudo = aleatorio()
  const normal = crudo <= 0 ? 0 : crudo >= 1 ? 1 - Number.EPSILON : crudo

  return Math.floor(normal * tope)
}

function barajar<T>(items: readonly T[], aleatorio: () => number) {
  const copia = [...items]

  for (let indice = copia.length - 1; indice > 0; indice -= 1) {
    const destino = indiceAleatorio(indice + 1, aleatorio)
    const actual = copia[indice]
    copia[indice] = copia[destino]
    copia[destino] = actual
  }

  return copia
}
