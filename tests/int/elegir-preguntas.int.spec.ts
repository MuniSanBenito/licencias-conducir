import { describe, expect, it } from 'vitest'
import { elegirPreguntas } from '@/exams/elegir-preguntas'

type Pregunta = { id: string; clave: boolean }

function pregunta(id: string, clave: boolean): Pregunta {
  return { id, clave }
}

function banco(claves: number, resto: number) {
  const preguntas: Pregunta[] = []

  for (let indice = 0; indice < claves; indice += 1) {
    preguntas.push(pregunta(`clave-${indice}`, true))
  }

  for (let indice = 0; indice < resto; indice += 1) {
    preguntas.push(pregunta(`resto-${indice}`, false))
  }

  return preguntas
}

function cero() {
  return 0
}

function ids(preguntas: readonly { id: string }[]) {
  const lista: string[] = []

  for (const preguntaElegida of preguntas) {
    lista.push(preguntaElegida.id)
  }

  return lista
}

function tieneTodasLasClaves(elegidas: readonly Pregunta[], preguntas: readonly Pregunta[]) {
  for (const preguntaOriginal of preguntas) {
    if (!preguntaOriginal.clave) {
      continue
    }

    let encontrada = false

    for (const elegida of elegidas) {
      if (elegida.id === preguntaOriginal.id) {
        encontrada = true
      }
    }

    if (!encontrada) {
      return false
    }
  }

  return true
}

describe('sorteo de preguntas por categoría', () => {
  it('completa la cantidad con claves y un sorteo del resto', () => {
    const preguntas = banco(5, 55)
    const elegidas = elegirPreguntas(preguntas, 40, cero)

    expect(elegidas).toHaveLength(40)
    expect(tieneTodasLasClaves(elegidas, preguntas)).toBe(true)
    expect(new Set(ids(elegidas)).size).toBe(40)
  })

  it('si el banco no alcanza, entran todas', () => {
    const preguntas = banco(2, 8)
    const elegidas = elegirPreguntas(preguntas, 40, cero)

    expect(elegidas).toHaveLength(10)
    expect(new Set(ids(elegidas)).size).toBe(10)
  })

  it('si las claves superan la cantidad, entran todas y ninguna otra', () => {
    const preguntas = banco(45, 15)
    const elegidas = elegirPreguntas(preguntas, 40, cero)

    expect(elegidas).toHaveLength(45)
    expect(tieneTodasLasClaves(elegidas, preguntas)).toBe(true)

    for (const elegida of elegidas) {
      expect(elegida.clave).toBe(true)
    }
  })

  it('no cambia el orden del banco original', () => {
    const preguntas = banco(2, 3)
    const antes = ids(preguntas)

    elegirPreguntas(preguntas, 4, cero)

    expect(ids(preguntas)).toEqual(antes)
  })
})
