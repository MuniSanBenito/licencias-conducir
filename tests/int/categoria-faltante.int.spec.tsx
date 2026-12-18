import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import {
  AVISO_CATEGORIA_FALTANTE,
  categoriasQueFaltanRendir,
  hayExamenComplementario,
  MENSAJE_CATEGORIA_FALTANTE_PENDIENTE,
  MENSAJE_CATEGORIA_YA_TIENE_EXAMEN,
  planificarCategoriasFaltantes,
  textoFaltaRendir,
} from '@/exams/categoria-faltante'
import { agruparPorFut } from '@/exams/presentados'
import type { ExamenVista } from '@/exams/tipos'
import { ListaExamenes } from '@/web/ui/organisms/lista-examenes'
import { ListaExamenesPostulante } from '@/web/ui/organisms/lista-examenes-postulante'

const unicoCorregido: ExamenVista = {
  id: 'unico',
  tipo: 'unico',
  estado: 'corregido',
  numeroTeorico: null,
  puntaje: 90,
  aprobado: true,
  abierto: true,
  fase: 'preparado',
  puesto: null,
  respondidas: 0,
  total: 1,
  actividadEn: null,
}

const autosPendiente: ExamenVista = {
  id: 'autos',
  tipo: 'autos',
  estado: 'pendiente',
  numeroTeorico: null,
  puntaje: null,
  aprobado: false,
  abierto: true,
  fase: 'en_curso',
  puesto: null,
  respondidas: 0,
  total: 1,
  actividadEn: null,
}

afterEach(() => {
  cleanup()
})

describe('agregar la categoría que faltó', () => {
  it('no deja agregar mientras el examen sigue pendiente', () => {
    const plan = planificarCategoriasFaltantes({
      estadoUnico: 'pendiente',
      categoriasActuales: ['motos'],
      categoriasPedidas: ['autos'],
      tiposExistentes: ['unico'],
      futCodigo: '3001',
    })

    expect(plan).toEqual({ ok: false, error: MENSAJE_CATEGORIA_FALTANTE_PENDIENTE })
  })

  it('no modifica el examen calificado y crea el de autos', () => {
    const plan = planificarCategoriasFaltantes({
      estadoUnico: 'corregido',
      categoriasActuales: ['motos'],
      categoriasPedidas: ['autos'],
      tiposExistentes: ['unico'],
      futCodigo: '3001',
    })

    expect(plan.ok).toBe(true)

    if (!plan.ok) {
      return
    }

    expect(plan.examenes).toEqual([{ tipo: 'autos', titulo: 'Examen Autos · 3001' }])
    expect(plan.categorias).toEqual(['motos', 'autos'])
    expect(AVISO_CATEGORIA_FALTANTE).toContain('no cambia')
  })

  it('no duplica una categoría que ya tiene examen', () => {
    const plan = planificarCategoriasFaltantes({
      estadoUnico: 'enviado',
      categoriasActuales: ['motos'],
      categoriasPedidas: ['autos'],
      tiposExistentes: ['unico', 'autos'],
      futCodigo: '3001',
    })

    expect(plan).toEqual({ ok: false, error: MENSAJE_CATEGORIA_YA_TIENE_EXAMEN })
  })

  it('un FUT con un solo examen conserva el enlace de corregir', () => {
    const grupos = agruparPorFut([
      {
        id: 'unico',
        fut: '9001',
        apellido: 'Suarez',
        nombre: 'Lucia',
        tipo: 'unico',
        categorias: ['general', 'motos'],
        estado: 'corregido',
        aprobado: true,
        presentadoEn: '2026-12-03T13:00:00.000Z',
      },
    ])

    expect(grupos[0].href).toBe('/examenes/9001/corregir')
    expect(grupos[0].categorias).toEqual(['general', 'motos'])
  })

  it('un FUT con el examen único y otro presentado abre el detalle y muestra la categoría nueva', () => {
    const grupos = agruparPorFut([
      {
        id: 'unico',
        fut: '9001',
        apellido: 'Suarez',
        nombre: 'Lucia',
        tipo: 'unico',
        categorias: ['general', 'motos'],
        estado: 'corregido',
        aprobado: true,
        presentadoEn: '2026-12-03T13:00:00.000Z',
      },
      {
        id: 'autos',
        fut: '9001',
        apellido: 'Suarez',
        nombre: 'Lucia',
        tipo: 'autos',
        categorias: ['autos'],
        estado: 'enviado',
        aprobado: false,
        presentadoEn: '2026-12-03T15:00:00.000Z',
      },
    ])

    expect(grupos).toHaveLength(1)
    expect(grupos[0].href).toBe('/examenes/9001')
    expect(grupos[0].categorias).toEqual(['general', 'motos', 'autos'])
  })

  it('la persona con un solo examen no ve el aviso de la categoría que falta', () => {
    expect(hayExamenComplementario([{ tipo: 'unico' }])).toBe(false)
    expect(hayExamenComplementario([{ tipo: 'motos' }])).toBe(false)
    expect(textoFaltaRendir(['autos'])).toBe('Te falta rendir Autos.')
    expect(categoriasQueFaltanRendir([unicoCorregido, autosPendiente])).toEqual(['autos'])
  })

  it('muestra el resultado ya calificado y el botón para rendir lo que falta', () => {
    render(
      <ListaExamenesPostulante
        fut="3001"
        categorias={['motos', 'autos']}
        examenes={[unicoCorregido, autosPendiente]}
      />,
    )

    expect(screen.getByText('Examen: Aprobado.')).toBeTruthy()
    expect(screen.getByText('Te falta rendir Autos.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Rendir Autos' }).getAttribute('href')).toBe('/rendir/3001/autos')
  })

  it('un trámite viejo, sin examen único, sigue ofreciendo rendir su categoría', () => {
    render(
      <ListaExamenesPostulante
        fut="3001"
        categorias={['motos']}
        examenes={[
          {
            id: 'motos',
            tipo: 'motos',
            estado: 'pendiente',
            numeroTeorico: null,
            puntaje: null,
            aprobado: false,
            abierto: true,
            fase: 'en_curso',
            puesto: null,
            respondidas: 0,
            total: 1,
            actividadEn: null,
          },
        ]}
      />,
    )

    expect(screen.queryByText(/Te falta rendir/)).toBeNull()
    expect(screen.getByRole('link', { name: 'Rendir Motos' }).getAttribute('href')).toBe('/rendir/3001/motos')
  })

  it('el evaluador corrige cada examen por separado', () => {
    render(
      <ListaExamenes
        fut="3001"
        categorias={['motos', 'autos']}
        examenes={[unicoCorregido, autosPendiente]}
      />,
    )

    expect(screen.getByRole('link', { name: 'Corregir' }).getAttribute('href')).toBe('/examenes/3001/corregir')
    expect(screen.getByRole('link', { name: 'Ver Autos' }).getAttribute('href')).toBe(
      '/examenes/3001/autos/corregir',
    )
  })
})
