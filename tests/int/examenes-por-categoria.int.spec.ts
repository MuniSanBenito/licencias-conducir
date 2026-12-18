import { describe, expect, it } from 'vitest'
import { puntajeDeConjuntos, puedeAprobarConClaves } from '@/exams/preguntas-banco'
import {
  armarCorreccion,
  armarEntrega,
  armarRectificaciones,
  calcularResultado,
  coincidenDatosPostulante,
  copiaDeEntrega,
  mensajeObligatorias,
  motivoSiSeAparta,
  normalizarDni,
  numerosObligatoriosSinRespuesta,
  FUT_PATTERN,
  normalizarFut,
  CATALOGO_INICIAL,
  tiposExamenParaCategoria,
  tiposExamenParaCategorias,
} from '@/exams/reglas'

describe('exámenes según la categoría del FUT', () => {
  it('motos rinde solo motos, sin el examen general', () => {
    expect(tiposExamenParaCategoria('motos')).toEqual(['motos'])
  })

  it('autos rinde solo autos, sin el examen general', () => {
    expect(tiposExamenParaCategoria('autos')).toEqual(['autos'])
  })

  it('otros rinde solo otros, sin el examen general', () => {
    expect(tiposExamenParaCategoria('otros')).toEqual(['otros'])
  })

  it('el examen general entra solo si se lo elige, como cualquier categoría', () => {
    expect(tiposExamenParaCategoria('general')).toEqual(['general'])
    expect(tiposExamenParaCategorias(['autos', 'general'])).toEqual(['general', 'autos'])
  })

  it('todas las categorías elegidas arman un solo conjunto, en orden de catálogo', () => {
    expect(tiposExamenParaCategorias(['autos', 'motos', 'otros'])).toEqual(['motos', 'autos', 'otros'])
    expect(tiposExamenParaCategorias(['autos', 'general', 'motos', 'otros'])).toEqual([
      'general',
      'motos',
      'autos',
      'otros',
    ])
  })

  it('una categoría nueva entra solo si se la elige, sin sumar ninguna otra', () => {
    expect(
      tiposExamenParaCategorias(
        ['camiones'],
        [...CATALOGO_INICIAL, { slug: 'camiones', nombre: 'Camiones', cantidad: 40, orden: 4, activa: true }],
      ),
    ).toEqual(['camiones'])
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

  it('una pregunta obligatoria vacía no deja enviar y no revela la opción correcta', () => {
    expect(numerosObligatoriosSinRespuesta([true, false], [[], [1]])).toEqual([1])
    expect(mensajeObligatorias([1, 4])).toBe(
      'Faltan preguntas obligatorias: 1, 4. Respondelas para enviar el examen.',
    )
    expect(mensajeObligatorias([1])).not.toContain('correcta')
  })

  it('un blanco común cuenta como no acertado y no obliga a completarlo para corregir', () => {
    expect(puntajeDeConjuntos([[], [0], [1], [2], [3]], [[0], [0], [1], [2], [3]])).toEqual({
      aciertos: 4,
      puntaje: 80,
    })
    expect(puntajeDeConjuntos([[0], [1], [2], [0]], [[0], [1], [2], [3]])).toEqual({
      aciertos: 3,
      puntaje: 75,
    })
    expect(puedeAprobarConClaves([[]], [[0]], [true])).toBe(false)
    expect(puedeAprobarConClaves([[1]], [[0]], [true])).toBe(false)
    expect(puedeAprobarConClaves([[0]], [[0]], [true])).toBe(true)
  })

  it('el 80 por ciento recomienda y apartarse exige motivo', () => {
    expect(motivoSiSeAparta(80, true, '')).toBe('')
    expect(motivoSiSeAparta(79, false, '')).toBe('')
    expect(motivoSiSeAparta(100, false, 'La persona no completó el examen')).toBe(
      'La persona no completó el examen',
    )
    expect(() => motivoSiSeAparta(79, true, 'corto')).toThrow('80')
    expect(() => motivoSiSeAparta(80, false, '')).toThrow('80')
  })

  it('la corrección no reemplaza la entrega original', () => {
    const original = copiaDeEntrega([[0], []])
    const cambios = armarRectificaciones(
      [
        { id: 'general', numero: 1 },
        { id: 'clave', numero: 2 },
      ],
      original,
      [[0], [1]],
      { clave: 'La persona marcó la opción correcta y el lápiz no tomó' },
    )

    expect(original).toEqual([[0], []])
    expect(cambios).toEqual([
      {
        preguntaId: 'clave',
        anteriores: [],
        nuevas: [1],
        motivo: 'La persona marcó la opción correcta y el lápiz no tomó',
      },
    ])
    expect(() =>
      armarRectificaciones([{ id: 'clave', numero: 2 }], [[]], [[1]], { clave: 'corto' }),
    ).toThrow('pregunta 2')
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

  it('con DNI guardado, el nombre y el apellido no bloquean si el DNI coincide', () => {
    expect(
      coincidenDatosPostulante(
        { nombre: 'Ana', apellido: 'Perez', dni: '30111222' },
        { nombre: 'Ana Maria', apellido: 'Peres', dni: '30111222' },
      ),
    ).toBe(true)
  })

  it('sin DNI guardado, las tildes del nombre y el apellido no bloquean', () => {
    expect(
      coincidenDatosPostulante(
        { nombre: 'María', apellido: 'Pérez', dni: null },
        { nombre: 'maria', apellido: 'perez', dni: '30111222' },
      ),
    ).toBe(true)
  })

  it('sin DNI guardado, rechaza el apellido que no coincide', () => {
    expect(
      coincidenDatosPostulante(
        { nombre: 'Ana', apellido: 'Perez', dni: null },
        { nombre: 'Ana', apellido: 'Gomez', dni: '30111222' },
      ),
    ).toBe(false)
  })
})
