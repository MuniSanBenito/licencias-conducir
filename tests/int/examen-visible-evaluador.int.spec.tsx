import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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

function examenPendiente(): ExamenCorreccion {
  return {
    id: 'examen-1',
    fut: '3001',
    tipo: 'unico',
    estado: 'pendiente',
    numeroTeorico: null,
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

function examenEnviadoIncorrecto(): ExamenCorreccion {
  const examen = examenPendiente()

  return {
    ...examen,
    estado: 'enviado',
    preguntas: [
      {
        ...examen.preguntas[0],
        respuesta: 0,
        respuestasElegidas: [0],
        respuestasOriginales: [0],
        seleccion: '0',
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

  it('resalta la pregunta incorrecta en vivo y cambiarla no pide motivo', () => {
    render(<CorregirExamenPage examen={examenEnviadoIncorrecto()} />)

    expect(screen.getByText('Incorrecta')).toBeTruthy()
    expect(screen.getByText('Incorrectas: 1 de 1')).toBeTruthy()
    expect(screen.queryByLabelText(/Motivo de la corrección/)).toBeNull()

    const nota = screen.getByLabelText(/Notas o comentarios/)
    expect(nota.getAttribute('required')).toBeNull()

    fireEvent.click(screen.getByRole('radio', { name: /El que ya circula/ }))

    expect(screen.queryByText('Incorrecta')).toBeNull()
    expect(screen.getByText('Incorrectas: 0 de 1')).toBeTruthy()
    expect(screen.queryByLabelText(/Motivo de la corrección/)).toBeNull()
  })

  it('muestra una corrección anterior aunque no tenga motivo', () => {
    render(
      <CorregirExamenPage
        examen={{
          ...examenEnviadoIncorrecto(),
          rectificaciones: [
            {
              preguntaId: 'pregunta-1',
              anteriores: [0],
              nuevas: [1],
              motivo: '',
              responsableNombre: 'evaluador@ejemplo.test',
              fecha: '2026-12-18T00:00:00.000Z',
            },
          ],
        }}
      />,
    )

    expect(screen.getByText(/Cambió la respuesta/)).toBeTruthy()
  })

  it('muestra el número teórico en el trámite y en la corrección', () => {
    render(
      <ListaExamenes
        fut="3001"
        categorias={['autos']}
        examenes={[{ ...pendiente, estado: 'corregido', aprobado: true, numeroTeorico: 5 }]}
      />,
    )

    expect(screen.getByText('N° 5')).toBeTruthy()
  })

  it('muestra el número teórico en el panel de corrección', () => {
    render(
      <CorregirExamenPage
        examen={{ ...examenEnviadoIncorrecto(), estado: 'corregido', numeroTeorico: 5 }}
      />,
    )

    expect(screen.getByText(/Examen N° 5/)).toBeTruthy()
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
