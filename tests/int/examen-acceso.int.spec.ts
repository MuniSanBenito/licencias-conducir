import { describe, expect, it } from 'vitest'
import {
  codigoPuestoCoincide,
  decisionDeIdentificacion,
  generarCodigoPuesto,
  hashCodigoPuesto,
  LARGO_CODIGO_PUESTO,
  tabletEstaHabilitada,
} from '@/exams/codigo-puesto'
import { coincidenDatosPostulante } from '@/exams/reglas'
import { rearmarPreguntas, type PreguntaArmada } from '@/exams/rearmar-preguntas'
import {
  AVISO_CATEGORIAS_GUARDADAS,
  AVISO_CATEGORIAS_IGUALES,
  avisoAlCambiarAcceso,
  examenEstaAbierto,
  MENSAJE_CATEGORIAS_BLOQUEADAS,
  MENSAJE_EXAMEN_CERRADO,
  faseExamen,
  identidadParcial,
  MENSAJE_CATEGORIAS_EN_CURSO,
  puedeEditarCategorias,
  puedeRendirExamen,
  textoPuedeRendir,
} from '@/exams/reglas'

function pregunta(
  categoria: PreguntaArmada['categoria'],
  enunciado: string,
  respuesta?: number,
): PreguntaArmada {
  return {
    id: enunciado,
    enunciado,
    indiceCorrecta: 0,
    categoria,
    ...(respuesta === undefined ? {} : { respuesta }),
    opciones: [{ texto: 'Sí' }, { texto: 'No' }],
  }
}

describe('rearmar categorías del examen', () => {
  it('suma motos y conserva general y autos, con la respuesta que ya tenía', () => {
    const general = pregunta('general', 'Señal')
    const autos = pregunta('autos', 'Estacionar', 1)
    const motos = pregunta('motos', 'Casco')

    expect(rearmarPreguntas([general, autos], ['general', 'motos', 'autos'], { motos: [motos] })).toEqual([
      general,
      {
        id: 'Casco',
        enunciado: 'Casco',
        indiceCorrecta: 0,
        categoria: 'motos',
        opciones: [{ texto: 'Sí' }, { texto: 'No' }],
      },
      autos,
    ])
  })

  it('saca motos y deja las respuestas de lo que sigue', () => {
    const general = pregunta('general', 'Señal', 0)
    const motos = pregunta('motos', 'Casco', 1)
    const autos = pregunta('autos', 'Estacionar', 0)

    expect(rearmarPreguntas([general, motos, autos], ['general', 'autos'], {})).toEqual([general, autos])
  })

  it('ordena por categoría y conserva el orden dentro de cada bloque', () => {
    const autoUno = pregunta('autos', 'Uno')
    const general = pregunta('general', 'Señal')
    const autoDos = pregunta('autos', 'Dos')

    expect(rearmarPreguntas([autoUno, general, autoDos], ['general', 'autos'], {})).toEqual([
      general,
      autoUno,
      autoDos,
    ])
  })

  it('arma el examen desde cero cuando todavía no hay preguntas', () => {
    const general = pregunta('general', 'Señal')
    const autos = pregunta('autos', 'Estacionar')

    expect(rearmarPreguntas([], ['general', 'autos'], { general: [general], autos: [autos] })).toEqual([
      {
        id: 'Señal',
        enunciado: 'Señal',
        indiceCorrecta: 0,
        categoria: 'general',
        opciones: [{ texto: 'Sí' }, { texto: 'No' }],
      },
      {
        id: 'Estacionar',
        enunciado: 'Estacionar',
        indiceCorrecta: 0,
        categoria: 'autos',
        opciones: [{ texto: 'Sí' }, { texto: 'No' }],
      },
    ])
  })

  it('no cambia nada si faltan preguntas de la categoría nueva', () => {
    expect(() =>
      rearmarPreguntas([pregunta('general', 'Señal'), pregunta('autos', 'Estacionar')], ['general', 'motos', 'autos'], {}),
    ).toThrow('No hay preguntas activas para el examen motos')
  })
})

describe('abrir y cerrar el examen', () => {
  it('un examen viejo, sin el dato abierto, sigue abierto', () => {
    expect(examenEstaAbierto(undefined)).toBe(true)
    expect(examenEstaAbierto(null)).toBe(true)
    expect(examenEstaAbierto(true)).toBe(true)
    expect(examenEstaAbierto(false)).toBe(false)
  })

  it('se rinde solo si está abierto y pendiente', () => {
    expect(puedeRendirExamen('pendiente', true)).toBe(true)
    expect(puedeRendirExamen('pendiente', undefined)).toBe(true)
    expect(puedeRendirExamen('pendiente', false)).toBe(false)
    expect(puedeRendirExamen('enviado', true)).toBe(false)
    expect(puedeRendirExamen('corregido', true)).toBe(false)
    expect(puedeRendirExamen('rendido', false)).toBe(false)
  })

  it('un examen preparado o habilitado no se rinde hasta tocar Comenzar', () => {
    expect(faseExamen(undefined, true, 'pendiente')).toBe('en_curso')
    expect(faseExamen(undefined, false, 'pendiente')).toBe('preparado')
    expect(puedeRendirExamen('pendiente', true, 'habilitado')).toBe(false)
    expect(puedeRendirExamen('pendiente', false, 'preparado')).toBe(false)
    expect(puedeRendirExamen('pendiente', false, 'pausado')).toBe(false)
    expect(puedeRendirExamen('pendiente', true, 'en_curso')).toBe(true)
  })

  it('las categorías se editan solo mientras está pendiente', () => {
    expect(puedeEditarCategorias('pendiente')).toBe(true)
    expect(puedeEditarCategorias('pendiente', 'habilitado')).toBe(true)
    expect(puedeEditarCategorias('pendiente', 'en_curso')).toBe(false)
    expect(puedeEditarCategorias('pendiente', 'pausado')).toBe(false)
    expect(puedeEditarCategorias('enviado')).toBe(false)
    expect(puedeEditarCategorias('corregido')).toBe(false)
    expect(puedeEditarCategorias('rendido')).toBe(false)
    expect(MENSAJE_CATEGORIAS_EN_CURSO).toContain('ya empezó')
  })

  it('la tablet muestra una identidad parcial', () => {
    expect(identidadParcial({ nombre: 'Ana María', apellido: 'perez', dni: '30111222' })).toBe('Ana P. · DNI ···222')
  })

  it('abrir un examen ya enviado avisa que no se puede rendir de nuevo', () => {
    expect(avisoAlCambiarAcceso(true, 'enviado')).toBe(
      'Examen abierto. Ya fue enviado, así que no lo puede rendir de nuevo.',
    )
    expect(avisoAlCambiarAcceso(true, 'corregido')).toBe(
      'Examen abierto. Ya fue enviado, así que no lo puede rendir de nuevo.',
    )
    expect(avisoAlCambiarAcceso(true, 'pendiente')).toBe(
      'Examen abierto. La persona entra de nuevo con su FUT, DNI y nombre, o recarga la página.',
    )
    expect(avisoAlCambiarAcceso(false, 'enviado')).toBe(
      'Examen cerrado. La persona no puede responder hasta que lo abras.',
    )
  })

  it('el texto de la ficha dice qué puede hacer la persona', () => {
    expect(textoPuedeRendir(false, 'pendiente')).toContain('no corrige ni borra')
    expect(textoPuedeRendir(false, 'corregido')).toContain('no borra la corrección')
    expect(textoPuedeRendir(true, 'enviado')).toContain('no lo puede rendir de nuevo')
    expect(textoPuedeRendir(true, 'pendiente')).toContain('recargar o volver a identificarse')
  })

  it('sin tablet habilitada no se puede empezar, y un puesto deshabilitado tampoco', () => {
    expect(tabletEstaHabilitada(undefined)).toBe(false)
    expect(tabletEstaHabilitada(false)).toBe(false)
    expect(tabletEstaHabilitada(true)).toBe(true)
    expect(
      decisionDeIdentificacion({
        tabletHabilitada: false,
        existe: false,
        datosCoinciden: false,
        cantidadCategorias: 1,
      }),
    ).toBe('tablet')
    expect(
      decisionDeIdentificacion({
        tabletHabilitada: false,
        existe: true,
        datosCoinciden: true,
        cantidadCategorias: 0,
      }),
    ).toBe('tablet')
  })

  it('un código incorrecto no coincide y uno ya usado deja de servir', () => {
    const secreto = 'secreto-de-prueba'
    const clave = generarCodigoPuesto()
    const hash = hashCodigoPuesto(clave, secreto)

    expect(clave).toHaveLength(LARGO_CODIGO_PUESTO)
    const distinta = clave === '000000' ? '000001' : '000000'

    expect(codigoPuestoCoincide(hash, clave, secreto)).toBe(true)
    expect(codigoPuestoCoincide(hash, distinta, secreto)).toBe(false)
    expect(codigoPuestoCoincide(null, clave, secreto)).toBe(false)
    expect(codigoPuestoCoincide(undefined, clave, secreto)).toBe(false)
  })

  it('un FUT nuevo pide categoría y uno existente exige que los datos coincidan', () => {
    expect(
      decisionDeIdentificacion({
        tabletHabilitada: true,
        existe: false,
        datosCoinciden: false,
        cantidadCategorias: 0,
      }),
    ).toBe('categorias')
    expect(
      decisionDeIdentificacion({
        tabletHabilitada: true,
        existe: false,
        datosCoinciden: false,
        cantidadCategorias: 1,
      }),
    ).toBe('crear')
    expect(
      decisionDeIdentificacion({
        tabletHabilitada: true,
        existe: true,
        datosCoinciden: false,
        cantidadCategorias: 2,
      }),
    ).toBe('datos')
    expect(
      decisionDeIdentificacion({
        tabletHabilitada: true,
        existe: true,
        datosCoinciden: true,
        cantidadCategorias: 0,
      }),
    ).toBe('entrar')
    expect(coincidenDatosPostulante({ nombre: 'Ana', apellido: 'Paz', dni: '30111222' }, { nombre: 'ana', apellido: 'paz', dni: '30111222' })).toBe(
      true,
    )
    expect(coincidenDatosPostulante({ nombre: 'Ana', apellido: 'Paz', dni: '30111222' }, { nombre: 'Ana', apellido: 'Paz', dni: '40111222' })).toBe(
      false,
    )
  })

  it('los avisos le dicen cómo volver a entrar y cuándo no se puede editar', () => {
    expect(MENSAJE_EXAMEN_CERRADO).toContain('recargá la página')
    expect(MENSAJE_CATEGORIAS_BLOQUEADAS).toBe('Este examen ya fue enviado. Las categorías no se pueden cambiar.')
    expect(AVISO_CATEGORIAS_IGUALES).toBe('Esas ya son las categorías del examen.')
    expect(AVISO_CATEGORIAS_GUARDADAS).toContain('volver a identificarse')
  })
})
