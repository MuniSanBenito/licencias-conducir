import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: () => undefined, push: () => undefined }),
}))
import type { ExamenCorreccion, ExamenVista } from '@/exams/tipos'
import { ListaExamenes } from '@/web/ui/organisms/lista-examenes'
import { TablaExamenesPresentados } from '@/web/ui/organisms/tabla-examenes-presentados'
import { CorregirExamenPage } from '@/web/ui/templates/corregir-examen-page'

const pendiente: ExamenVista = {
  id: 'examen-1',
  tipo: 'unico',
  estado: 'pendiente',
  puntaje: null,
  aprobado: false,
  abierto: true,
  fase: 'en_curso',
  puesto: null,
  respondidas: 0,
  total: 1,
  actividadEn: null,
}

function examenPendiente(): ExamenCorreccion {
  return {
    id: 'examen-1',
    fut: '3001',
    tipo: 'unico',
    estado: 'pendiente',
    puntaje: null,
    aprobado: false,
    abierto: true,
    fase: 'en_curso',
    mixto: false,
    entregaConservada: false,
    puntajeInicial: null,
    motivoDecision: null,
    rectificaciones: [],
    preguntas: [
      {
        id: 'pregunta-1',
        enunciado: '¿Quién tiene prioridad en una rotonda?',
        opciones: ['El que entra', 'El que ya circula'],
        categoria: 'general',
        indiceCorrecta: 1,
        indicesCorrectas: [1],
        respuesta: null,
        respuestasElegidas: [],
        clave: false,
        varias: false,
        imagenUrl: null,
        obligatoria: false,
        seleccion: '',
        respuestasOriginales: null,
      },
    ],
  }
}

afterEach(() => {
  cleanup()
})

describe('el evaluador ve el examen apenas se crea', () => {
  it('abre el examen pendiente desde el trámite', () => {
    render(<ListaExamenes fut="3001" categorias={['autos']} examenes={[pendiente]} />)

    const enlace = screen.getByRole('link', { name: 'Ver examen' })

    expect(enlace.getAttribute('href')).toBe('/examenes/3001/corregir')
  })

  it('muestra las preguntas y la clave aunque nadie lo haya enviado', () => {
    render(<CorregirExamenPage examen={examenPendiente()} />)

    expect(screen.getByText('¿Quién tiene prioridad en una rotonda?')).toBeTruthy()
    expect(screen.getByText('El que ya circula')).toBeTruthy()
    expect(screen.getByText('Correcta')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Guardar corrección' })).toBeNull()
  })

  it('sigue ofreciendo corregir cuando el examen ya se envió', () => {
    const enviado: ExamenVista = { ...pendiente, estado: 'enviado' }

    render(<ListaExamenes fut="3001" categorias={['autos']} examenes={[enviado]} />)

    expect(screen.getByRole('link', { name: 'Corregir' }).getAttribute('href')).toBe('/examenes/3001/corregir')
  })

  it('en la corrección de un examen enviado se puede agregar la categoría que faltó', () => {
    render(<CorregirExamenPage examen={{ ...examenPendiente(), estado: 'enviado' }} categorias={['motos']} />)

    expect(screen.getByRole('heading', { name: 'Falta una categoría' })).toBeTruthy()
    expect(screen.getByRole('checkbox', { name: 'Autos' })).toBeTruthy()
    expect(screen.queryByRole('checkbox', { name: 'Motos' })).toBeNull()
  })

  it('un examen pendiente no ofrece agregar categorías desde la corrección', () => {
    render(<CorregirExamenPage examen={examenPendiente()} categorias={['motos']} />)

    expect(screen.queryByRole('heading', { name: 'Falta una categoría' })).toBeNull()
  })

  it('la lista deja corregir y también abre el trámite', () => {
    render(
      <TablaExamenesPresentados
        filas={[
          {
            id: 'unico',
            fut: '789465',
            apellido: 'Fontana',
            nombre: 'Mauricio',
            categorias: 'General, Motos',
            estado: 'Enviado',
            claseEstado: 'badge-info',
            presentado: '9/12/2026',
            href: '/examenes/789465/corregir',
          },
        ]}
      />,
    )

    expect(screen.getByRole('link', { name: 'Corregir' }).getAttribute('href')).toBe('/examenes/789465/corregir')
    expect(screen.getByRole('link', { name: 'Ver trámite' }).getAttribute('href')).toBe('/examenes/789465')
  })
})
