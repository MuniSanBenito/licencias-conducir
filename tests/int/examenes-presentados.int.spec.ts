import { describe, expect, it } from 'vitest'
import {
  agruparPorFut,
  hrefCorregirExamen,
  hrefPaginaEscritorio,
  ordenarPresentados,
  paginasVisibles,
  seccionesPorCategoria,
  TAMANO_PAGINA_EXAMENES,
} from '@/exams/presentados'

describe('exámenes presentados en el escritorio', () => {
  it('ordena del último presentado al más viejo y deja afuera los pendientes', () => {
    const ordenados = ordenarPresentados([
      {
        id: 'viejo',
        estado: 'enviado',
        enviadoEn: '2026-12-01T12:00:00.000Z',
        updatedAt: '2026-12-01T12:00:00.000Z',
      },
      {
        id: 'nuevo',
        estado: 'corregido',
        enviadoEn: '2026-12-03T12:00:00.000Z',
        updatedAt: '2026-12-04T18:00:00.000Z',
      },
      {
        id: 'sin-enviar',
        estado: 'pendiente',
        enviadoEn: null,
        updatedAt: '2026-12-05T12:00:00.000Z',
      },
      {
        id: 'sin-fecha',
        estado: 'rendido',
        enviadoEn: null,
        updatedAt: '2026-12-02T12:00:00.000Z',
      },
    ])

    expect(ordenados.map((examen) => examen.id)).toEqual(['nuevo', 'sin-fecha', 'viejo'])
  })

  it('arma las pestañas de a una página y no trae el resto', () => {
    expect(TAMANO_PAGINA_EXAMENES).toBe(10)
    expect(paginasVisibles(1, 1)).toEqual([])
    expect(paginasVisibles(1, 3)).toEqual([1, 2, 3])
    expect(paginasVisibles(5, 20)).toEqual([2, 3, 4, 5, 6, 7, 8])
    expect(paginasVisibles(20, 20)).toEqual([14, 15, 16, 17, 18, 19, 20])
  })

  it('la pestaña conserva la búsqueda por FUT', () => {
    expect(hrefPaginaEscritorio(1, '')).toBe('/escritorio')
    expect(hrefPaginaEscritorio(2, '')).toBe('/escritorio?pagina=2')
    expect(hrefPaginaEscritorio(2, '3001')).toBe('/escritorio?fut=3001&pagina=2')
  })

  it('el enlace de corregir distingue el examen único', () => {
    expect(hrefCorregirExamen('3001', 'unico')).toBe('/examenes/3001/corregir')
    expect(hrefCorregirExamen('3001', 'motos')).toBe('/examenes/3001/motos/corregir')
  })

  it('un FUT es un solo examen y las categorías quedan adentro', () => {
    const grupos = agruparPorFut([
      {
        id: 'general',
        fut: '3001',
        apellido: 'Martin',
        nombre: 'Fontana',
        tipo: 'general',
        categorias: ['general'],
        estado: 'corregido',
        aprobado: false,
        presentadoEn: '2026-12-03T12:15:00.000Z',
      },
      {
        id: 'motos',
        fut: '3001',
        apellido: 'Martin',
        nombre: 'Fontana',
        tipo: 'motos',
        categorias: ['motos'],
        estado: 'corregido',
        aprobado: true,
        presentadoEn: '2026-12-03T12:21:00.000Z',
      },
      {
        id: 'unico',
        fut: '9001',
        apellido: 'Suarez',
        nombre: 'Lucia',
        tipo: 'unico',
        categorias: ['general', 'motos', 'autos'],
        estado: 'enviado',
        aprobado: false,
        presentadoEn: '2026-12-03T13:00:00.000Z',
      },
    ])

    expect(grupos.map((grupo) => grupo.fut)).toEqual(['9001', '3001'])
    expect(grupos[0].categorias).toEqual(['general', 'motos', 'autos'])
    expect(grupos[1].categorias).toEqual(['general', 'motos'])
    expect(grupos[1].mixto).toBe(true)
    expect(grupos[1].href).toBe('/examenes/3001/corregir')
  })

  it('las preguntas del examen se agrupan por categoría, con el general primero', () => {
    const secciones = seccionesPorCategoria([
      { id: 'auto', categoria: 'autos' as const },
      { id: 'general-1', categoria: 'general' as const },
      { id: 'general-2', categoria: 'general' as const },
      { id: 'moto', categoria: 'motos' as const },
    ])

    expect(secciones.map((seccion) => seccion.categoria)).toEqual(['general', 'motos', 'autos'])
    expect(secciones[0].preguntas.map((pregunta) => pregunta.id)).toEqual(['general-1', 'general-2'])
  })
})
