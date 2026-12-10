import { describe, expect, it } from 'vitest'
import {
  armarCorreccion,
  armarEntrega,
  calcularResultado,
  coincidenDatosPostulante,
  normalizarDni,
  FUT_PATTERN,
  normalizarFut,
  CATALOGO_INICIAL,
  tiposExamenParaCategoria,
  tiposExamenParaCategorias,
} from '@/exams/reglas'

describe('exámenes según la categoría del FUT', () => {
  it('motos incluye las preguntas generales y las de motos', () => {
    expect(tiposExamenParaCategoria('motos')).toEqual(['general', 'motos'])
  })

  it('autos incluye las preguntas generales y las de autos', () => {
    expect(tiposExamenParaCategoria('autos')).toEqual(['general', 'autos'])
  })

  it('otros incluye las preguntas generales y las de otros', () => {
    expect(tiposExamenParaCategoria('otros')).toEqual(['general', 'otros'])
  })

  it('todas las categorías arman un solo conjunto, con el general una vez', () => {
    expect(tiposExamenParaCategorias(['autos', 'motos', 'otros'])).toEqual(['general', 'motos', 'autos', 'otros'])
  })

  it('una categoría nueva se suma después de general', () => {
    expect(
      tiposExamenParaCategorias(
        ['camiones'],
        [
          ...CATALOGO_INICIAL,
          { slug: 'camiones', nombre: 'Camiones', cantidad: 40, siempre: false, orden: 4, activa: true },
        ],
      ),
    ).toEqual(['general', 'camiones'])
  })

  it('rechaza un FUT sin categorías', () => {
    expect(() => tiposExamenParaCategorias([])).toThrow('Elegí al menos una categoría')
  })

  it('el FUT es solo un número', () => {
    expect(normalizarFut('  3001  ')).toBe('3001')
    expect(FUT_PATTERN.test('3001')).toBe(true)
    expect(FUT_PATTERN.test('FUT-2048')).toBe(false)
  })

  it('aprueba con el 80 por ciento', () => {
    expect(calcularResultado([0, 1, 2], [0, 1, 2])).toEqual({
      aciertos: 3,
      puntaje: 100,
      aprobado: true,
    })
  })

  it('desaprueba por debajo del 80 por ciento', () => {
    expect(calcularResultado([0, 1, 0], [0, 1, 2])).toEqual({
      aciertos: 2,
      puntaje: 67,
      aprobado: false,
    })
  })

  it('rechaza un examen sin la misma cantidad de respuestas', () => {
    expect(() => calcularResultado([0], [0, 1])).toThrow(
      'La cantidad de respuestas no coincide con el examen',
    )
  })

  it('rechaza una respuesta que no es un índice entero', () => {
    expect(() => calcularResultado([0.5], [0])).toThrow('Hay una respuesta inválida')
  })

  it('enviar el examen guarda las respuestas y no define el aprobado', () => {
    expect(armarEntrega([0, 1, 2], 3)).toEqual({
      estado: 'enviado',
      respuestas: [0, 1, 2],
    })
  })

  it('el evaluador puede aprobar aunque el puntaje no llegue a 80', () => {
    expect(armarCorreccion([0, 0, 0], [1, 1, 1], true)).toEqual({
      estado: 'corregido',
      respuestas: [0, 0, 0],
      puntaje: 0,
      aprobado: true,
    })
  })

  it('el evaluador puede desaprobar aunque el puntaje llegue a 80', () => {
    expect(armarCorreccion([0, 1, 2], [0, 1, 2], false)).toEqual({
      estado: 'corregido',
      respuestas: [0, 1, 2],
      puntaje: 100,
      aprobado: false,
    })
  })

  it('el postulante se identifica con FUT, DNI, nombre y apellido', () => {
    expect(normalizarDni('30.111.222')).toBe('30111222')
    expect(
      coincidenDatosPostulante(
        { nombre: 'Ana', apellido: 'Perez', dni: null },
        { nombre: ' ana ', apellido: 'PEREZ', dni: '30111222' },
      ),
    ).toBe(true)
  })

  it('rechaza el DNI si el trámite ya tiene otro', () => {
    expect(
      coincidenDatosPostulante(
        { nombre: 'Ana', apellido: 'Perez', dni: '30111222' },
        { nombre: 'Ana', apellido: 'Perez', dni: '40111222' },
      ),
    ).toBe(false)
  })

  it('rechaza el apellido que no coincide', () => {
    expect(
      coincidenDatosPostulante(
        { nombre: 'Ana', apellido: 'Perez', dni: null },
        { nombre: 'Ana', apellido: 'Gomez', dni: '30111222' },
      ),
    ).toBe(false)
  })
})
