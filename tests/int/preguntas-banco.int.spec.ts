import { describe, expect, it } from 'vitest'
import {
  MENSAJE_OPCIONES_MINIMAS,
  MENSAJE_SIN_CORRECTA,
  indicesCorrectos,
  mismosIndices,
  normalizarSeleccion,
  parsearIndices,
  parsearIndicesOpcional,
  puedeAprobarConClaves,
  puntajeDeConjuntos,
  validarOpcionesBanco,
} from '@/exams/preguntas-banco'

describe('banco de preguntas', () => {
  it('acepta varias opciones correctas y exige al menos una', () => {
    expect(
      validarOpcionesBanco([
        { texto: 'Pare', esCorrecta: true },
        { texto: 'Ceda el paso', esCorrecta: true },
        { texto: 'Estacionamiento', esCorrecta: false },
      ]),
    ).toEqual({
      ok: true,
      opciones: [
        { texto: 'Pare', esCorrecta: true },
        { texto: 'Ceda el paso', esCorrecta: true },
        { texto: 'Estacionamiento', esCorrecta: false },
      ],
    })

    expect(validarOpcionesBanco([{ texto: 'Solo una', esCorrecta: true }])).toEqual({
      ok: false,
      error: MENSAJE_OPCIONES_MINIMAS,
    })
    expect(
      validarOpcionesBanco([
        { texto: 'A', esCorrecta: false },
        { texto: 'B', esCorrecta: false },
      ]),
    ).toEqual({ ok: false, error: MENSAJE_SIN_CORRECTA })
  })

  it('cuenta bien una pregunta de varias respuestas y no aprueba si falla una clave', () => {
    expect(mismosIndices([2, 0], [0, 2])).toBe(true)
    expect(puntajeDeConjuntos([[0], [0, 2], [1]], [[0], [0, 2], [0]])).toEqual({
      aciertos: 2,
      puntaje: 67,
    })
    expect(puedeAprobarConClaves([[0], [1]], [[0], [0, 2]], [false, true])).toBe(false)
    expect(puedeAprobarConClaves([[0], [2, 0]], [[0], [0, 2]], [true, true])).toBe(true)
  })

  it('lee la clave vieja de una sola respuesta', () => {
    expect(indicesCorrectos({ indiceCorrecta: 1 })).toEqual([1])
    expect(indicesCorrectos({ indiceCorrecta: 0, indicesCorrectas: [1, 3] })).toEqual([1, 3])
    expect(normalizarSeleccion(['2', '0', '2'])).toBe('0,2')
    expect(() => parsearIndices('', 3)).toThrow('Respondé todas las preguntas')
    expect(parsearIndicesOpcional('', 3)).toEqual([])
    expect(() => parsearIndicesOpcional('4', 3)).toThrow('Hay una respuesta inválida')
  })
})
