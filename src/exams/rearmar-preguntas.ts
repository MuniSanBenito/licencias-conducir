export type PreguntaArmada = {
  id?: string
  enunciado: string
  indiceCorrecta: number
  indicesCorrectas?: number[]
  clave?: boolean
  imagenUrl?: string | null
  categoria: string
  respuesta?: number | null
  respuestasElegidas?: number[]
  opciones: { id?: string; texto: string }[]
}

export function rearmarPreguntas(
  actuales: readonly PreguntaArmada[],
  tipos: readonly string[],
  agregadas: Partial<Record<string, readonly PreguntaArmada[]>>,
): PreguntaArmada[] {
  const resultado: PreguntaArmada[] = []

  for (const tipo of tipos) {
    const existentes: PreguntaArmada[] = []

    for (const pregunta of actuales) {
      if (pregunta.categoria === tipo) {
        existentes.push(pregunta)
      }
    }

    if (existentes.length > 0) {
      for (const pregunta of existentes) {
        resultado.push(pregunta)
      }
      continue
    }

    const nuevas = agregadas[tipo]

    if (!nuevas || nuevas.length === 0) {
      throw new Error(`No hay preguntas activas para el examen ${tipo}`)
    }

    for (const pregunta of nuevas) {
      resultado.push({
        ...(pregunta.id ? { id: pregunta.id } : {}),
        enunciado: pregunta.enunciado,
        indiceCorrecta: pregunta.indiceCorrecta,
        ...(pregunta.indicesCorrectas ? { indicesCorrectas: [...pregunta.indicesCorrectas] } : {}),
        ...(pregunta.clave === true ? { clave: true } : {}),
        ...(pregunta.imagenUrl ? { imagenUrl: pregunta.imagenUrl } : {}),
        categoria: tipo,
        opciones: pregunta.opciones,
      })
    }
  }

  return resultado
}
