'use client'

import { enviarExamen, guardarBorrador } from '@/exams/acciones'
import { normalizarSeleccion } from '@/exams/preguntas-banco'
import { seccionesPorCategoria } from '@/exams/presentados'
import { etiquetaTipo } from '@/exams/reglas'
import type { PreguntaVisible } from '@/exams/tipos'
import { IconLoader2 } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { twJoin } from 'tailwind-merge'

type RendirValues = {
  respuestas: Record<string, string | string[]>
}

type RendirExamenFormProps = {
  fut: string
  tipo: string
  examenId: string
  preguntas: PreguntaVisible[]
  nombres?: Readonly<Record<string, string>>
}

type PreguntaPendiente = {
  id: string
  numero: number
  enunciado: string
  obligatoria: boolean
}

type EstadoGuardado = 'guardando' | 'guardado' | 'sin-conexion' | null

function respuestasIniciales(preguntas: readonly PreguntaVisible[]) {
  const respuestas: Record<string, string | string[]> = {}

  for (const pregunta of preguntas) {
    if (!pregunta.seleccion) {
      continue
    }

    const partes = pregunta.seleccion.split(',')
    respuestas[pregunta.id] = pregunta.varias ? partes : partes[0]
  }

  return respuestas
}

function normalizadasDe(
  preguntas: readonly { id: string }[],
  respuestas: Record<string, string | string[]> | undefined,
) {
  const normalizadas: Record<string, string> = {}

  for (const pregunta of preguntas) {
    normalizadas[pregunta.id] = normalizarSeleccion(respuestas?.[pregunta.id])
  }

  return normalizadas
}

function letraOpcion(indice: number) {
  return String.fromCharCode(65 + indice)
}

function contarRespondidas(
  preguntas: readonly { id: string }[],
  respuestas: Record<string, string | string[]> | undefined,
) {
  let respondidas = 0

  for (const pregunta of preguntas) {
    if (normalizarSeleccion(respuestas?.[pregunta.id])) {
      respondidas += 1
    }
  }

  return respondidas
}

function textoFaltantes(faltan: number, hayObligatoria: boolean) {
  if (faltan === 0) {
    return 'Todas las preguntas tienen respuesta.'
  }

  if (hayObligatoria) {
    return 'Hay preguntas obligatorias sin responder. Esas no se pueden dejar en blanco.'
  }

  if (faltan === 1) {
    return 'Falta 1 pregunta. Podés enviarlo igual y cuenta como no acertada.'
  }

  return `Faltan ${faltan} preguntas. Podés enviarlo igual y cuentan como no acertadas.`
}

function textoGuardado(estado: EstadoGuardado) {
  if (estado === 'guardando') {
    return 'Guardando'
  }

  if (estado === 'guardado') {
    return 'Guardado'
  }

  if (estado === 'sin-conexion') {
    return 'Sin conexión'
  }

  return 'Las respuestas se guardan solas.'
}

function preguntasPendientes(
  preguntas: readonly PreguntaVisible[],
  respuestas: Record<string, string | string[]> | undefined,
) {
  const pendientes: PreguntaPendiente[] = []

  for (let indice = 0; indice < preguntas.length; indice += 1) {
    const pregunta = preguntas[indice]

    if (!normalizarSeleccion(respuestas?.[pregunta.id])) {
      pendientes.push({
        id: pregunta.id,
        numero: indice + 1,
        enunciado: pregunta.enunciado,
        obligatoria: pregunta.obligatoria,
      })
    }
  }

  return pendientes
}

function textoAviso(cantidad: number) {
  if (cantidad === 1) {
    return 'Quedó una pregunta sin responder. Si enviás el examen ahora, esa pregunta queda sin respuesta.'
  }

  return `Quedaron ${cantidad} preguntas sin responder. Si enviás el examen ahora, esas preguntas quedan sin respuesta y cuentan como no acertadas.`
}

function AvisoPreguntasPendientes({
  pendientes,
  guardando,
  permiteEnviar,
  onVolver,
  onEnviar,
}: {
  pendientes: PreguntaPendiente[]
  guardando: boolean
  permiteEnviar: boolean
  onVolver: () => void
  onEnviar: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const volverRef = useRef(onVolver)
  volverRef.current = onVolver

  useEffect(() => {
    const dialogo = dialogRef.current

    if (!dialogo) {
      return
    }

    const volver = (event: Event) => {
      event.preventDefault()
      volverRef.current()
    }

    dialogo.addEventListener('cancel', volver)
    dialogo.showModal()

    return () => {
      dialogo.removeEventListener('cancel', volver)

      if (dialogo.open) {
        dialogo.close()
      }
    }
  }, [])

  return (
    <dialog ref={dialogRef} className="modal" aria-labelledby="faltantes-titulo">
      <section className="modal-box max-w-2xl">
        <h2 id="faltantes-titulo" className="text-lg font-bold">
          {pendientes.length === 1 ? 'Falta una pregunta por responder' : 'Faltan preguntas por responder'}
        </h2>
        <p className="py-4 leading-relaxed">
          {permiteEnviar
            ? textoAviso(pendientes.length)
            : 'Estas preguntas son obligatorias. Respondelas para poder enviar el examen.'}
        </p>
        <ul className="flex max-h-64 flex-col gap-3 overflow-y-auto" aria-label="Preguntas sin responder">
          {pendientes.map((pregunta) => (
            <li key={pregunta.id} className="leading-relaxed">
              <span className="font-semibold">Pregunta {pregunta.numero}.</span> {pregunta.enunciado}
            </li>
          ))}
        </ul>
        <section className="modal-action">
          <button type="button" className="btn" onClick={onVolver} disabled={guardando}>
            Volver al examen
          </button>
          {permiteEnviar ? (
            <button type="button" className="btn btn-primary" onClick={onEnviar} disabled={guardando}>
              {guardando && <IconLoader2 size={18} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}
              Enviar de todos modos
            </button>
          ) : null}
        </section>
      </section>
      <form method="dialog" className="modal-backdrop">
        <button type="button" onClick={onVolver} disabled={guardando}>
          Cerrar
        </button>
      </form>
    </dialog>
  )
}

export function RendirExamenForm({ fut, tipo, examenId, preguntas, nombres }: RendirExamenFormProps) {
  const router = useRouter()
  const [guardando, setGuardando] = useState(false)
  const [estadoGuardado, setEstadoGuardado] = useState<EstadoGuardado>(null)
  const [permiteEnviar, setPermiteEnviar] = useState(true)
  const [revisar, setRevisar] = useState(false)
  const [pendientes, setPendientes] = useState<PreguntaPendiente[] | null>(null)
  const guardadoRef = useRef<string | null>(null)
  const enviandoRef = useRef(false)
  const {
    register,
    handleSubmit,
    watch,
  } = useForm<RendirValues>({
    defaultValues: { respuestas: respuestasIniciales(preguntas) },
  })
  const respuestas = watch('respuestas')
  const respuestasRef = useRef(respuestas)
  respuestasRef.current = respuestas
  const respondidas = contarRespondidas(preguntas, respuestas)
  const total = preguntas.length
  const faltan = total - respondidas
  const faltantesActuales = preguntasPendientes(preguntas, respuestas)
  const hayObligatoria = faltantesActuales.some((pregunta) => pregunta.obligatoria)
  const serial = JSON.stringify(respuestas ?? {})

  useEffect(() => {
    if (serial === '{}') {
      return
    }

    if (guardadoRef.current === null) {
      guardadoRef.current = serial
      return
    }

    if (guardadoRef.current === serial || enviandoRef.current) {
      return
    }

    const timer = window.setTimeout(async () => {
      guardadoRef.current = serial
      setEstadoGuardado('guardando')

      try {
        const result = await guardarBorrador(fut, tipo, examenId, normalizadasDe(preguntas, respuestasRef.current))

        if (!result.ok) {
          setEstadoGuardado('sin-conexion')
          toast.error(result.error)

          if (result.error.includes('pausó')) {
            router.refresh()
          }

          return
        }

        setEstadoGuardado('guardado')
      } catch {
        setEstadoGuardado('sin-conexion')
      }
    }, 700)

    return () => {
      window.clearTimeout(timer)
    }
  }, [serial, fut, tipo, examenId, preguntas, router])

  const enviar = async (normalizadas: Record<string, string>) => {
    enviandoRef.current = true
    setGuardando(true)
    const result = await enviarExamen(fut, tipo, examenId, normalizadas)
    setGuardando(false)

    if (!result.ok) {
      enviandoRef.current = false
      toast.error(result.error)
      return
    }

    setPendientes(null)
    router.push('/?enviado=1')
    router.refresh()
  }

  const onSubmit = handleSubmit(async (data) => {
    const faltantes = preguntasPendientes(preguntas, data.respuestas)
    const obligatorias = faltantes.filter((pregunta) => pregunta.obligatoria)

    if (obligatorias.length > 0) {
      setRevisar(true)
      setPermiteEnviar(false)
      setPendientes(obligatorias)
      return
    }

    if (faltantes.length > 0) {
      setRevisar(true)
      setPermiteEnviar(true)
      setPendientes(faltantes)
      return
    }

    await enviar(normalizadasDe(preguntas, data.respuestas))
  })

  const volverAlExamen = () => {
    const primera = pendientes?.[0]

    setPendientes(null)

    if (!primera) {
      return
    }

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.getElementById(`pregunta-${primera.id}`)?.scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth',
      block: 'center',
    })
  }

  return (
    <>
    <form className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]" onSubmit={onSubmit} aria-label="Rendir examen">
      <aside className="sticky top-4 z-10 xl:top-8 xl:col-start-2 xl:row-start-1">
        <article className="card card-border bg-base-100">
          <section className="card-body gap-4">
            <header className="flex items-end justify-between gap-4 xl:flex-col xl:items-stretch">
              <section>
                <p className="text-sm opacity-70">Respondidas</p>
                <p className="text-3xl font-bold" aria-live="polite">
                  {respondidas}
                  <span className="text-base font-normal opacity-70"> / {total}</span>
                </p>
              </section>
              <button
                type="submit"
                className="btn btn-primary btn-lg shrink-0 xl:w-full"
                disabled={guardando || total === 0}
                aria-describedby="avance-examen"
              >
                {guardando && <IconLoader2 size={18} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}
                Enviar examen
              </button>
            </header>
            <progress
              className="progress progress-neutral w-full"
              value={respondidas}
              max={total || 1}
              aria-label="Preguntas respondidas"
            />
            <p id="avance-examen" className="text-sm leading-relaxed">
              {textoFaltantes(faltan, hayObligatoria)}
            </p>
            <p role="status" aria-live="polite">
              {textoGuardado(estadoGuardado)}
            </p>
            {faltan > 0 ? (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  const primera = faltantesActuales[0]

                  if (!primera) {
                    return
                  }

                  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
                  document.getElementById(`pregunta-${primera.id}`)?.scrollIntoView({
                    behavior: reduce ? 'auto' : 'smooth',
                    block: 'center',
                  })
                }}
              >
                Ir a una pregunta pendiente
              </button>
            ) : null}
          </section>
        </article>
      </aside>

      <section className="flex flex-col gap-10 xl:col-start-1 xl:row-start-1">
        {seccionesPorCategoria(preguntas).map((seccion) => (
          <section
            key={seccion.categoria ?? 'resto'}
            className="flex flex-col gap-4"
            aria-labelledby={seccion.categoria ? `categoria-${seccion.categoria}` : undefined}
          >
            {seccion.categoria ? (
              <header className="flex items-end justify-between gap-4 border-b border-base-300 pb-3">
                <h3 id={`categoria-${seccion.categoria}`} className="text-xl font-bold">
                  {etiquetaTipo(seccion.categoria, nombres)}
                </h3>
                <p className="badge badge-neutral">{seccion.preguntas.length} preguntas</p>
              </header>
            ) : null}
            {seccion.preguntas.map((pregunta) => {
              const numero = preguntas.indexOf(pregunta) + 1
              const sinRespuesta = revisar && !normalizarSeleccion(respuestas?.[pregunta.id])
              const tituloId = `pregunta-${pregunta.id}`

              return (
                <article
                  key={pregunta.id}
                  id={tituloId}
                  className={twJoin('card card-border bg-base-100 scroll-mt-28', sinRespuesta && 'border-warning')}
                >
                  <section className="card-body gap-5">
                    <h4 id={`${tituloId}-enunciado`} className="flex items-start gap-4 text-lg font-semibold leading-relaxed">
                      <span className="badge badge-neutral badge-lg mt-0.5 shrink-0" aria-hidden="true">
                        {numero}
                      </span>
                      <span className="flex-1">{pregunta.enunciado}</span>
                      {pregunta.obligatoria ? <span className="badge badge-neutral shrink-0">Obligatoria</span> : null}
                      {sinRespuesta ? <span className="badge badge-warning shrink-0">Sin respuesta</span> : null}
                    </h4>
                    {pregunta.imagenUrl ? (
                      <img
                        src={pregunta.imagenUrl}
                        alt={`Figura de la pregunta ${numero}`}
                        className="max-h-64 w-auto rounded-box border border-base-300"
                      />
                    ) : null}
                    {pregunta.varias ? <p className="text-sm">Marcá todas las que correspondan.</p> : null}
                    <fieldset className="flex flex-col gap-3" aria-labelledby={`${tituloId}-enunciado`}>
                      {pregunta.opciones.map((opcion, opcionIndice) => (
                        <label
                          key={`${pregunta.id}-${opcionIndice}`}
                          className="flex min-h-16 cursor-pointer items-center gap-4 rounded-box border border-base-300 px-4 py-3 has-checked:border-neutral has-checked:bg-base-200"
                        >
                          <input
                            type={pregunta.varias ? 'checkbox' : 'radio'}
                            value={String(opcionIndice)}
                            className={pregunta.varias ? 'checkbox checkbox-lg checkbox-neutral' : 'radio radio-lg radio-neutral'}
                            aria-invalid={sinRespuesta ? true : undefined}
                            {...register(`respuestas.${pregunta.id}`)}
                          />
                          <span className="badge badge-ghost font-mono" aria-hidden="true">
                            {letraOpcion(opcionIndice)}
                          </span>
                          <span className="text-base leading-snug">{opcion}</span>
                        </label>
                      ))}
                    </fieldset>
                  </section>
                </article>
              )
            })}
          </section>
        ))}
      </section>
    </form>
    {pendientes ? (
      <AvisoPreguntasPendientes
        pendientes={pendientes}
        guardando={guardando}
        permiteEnviar={permiteEnviar}
        onVolver={volverAlExamen}
        onEnviar={() => {
          void enviar(normalizadasDe(preguntas, respuestas))
        }}
      />
    ) : null}
    </>
  )
}
