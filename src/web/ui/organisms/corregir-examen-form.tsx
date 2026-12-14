'use client'

import { corregirExamenDelFut } from '@/exams/acciones'
import { indicesDeSeleccion, MENSAJE_PREGUNTA_CLAVE, mismosIndices, normalizarSeleccion, puntajeDeConjuntos } from '@/exams/preguntas-banco'
import { seccionesPorCategoria } from '@/exams/presentados'
import { etiquetaTipo, MOTIVO_MINIMO, PUNTAJE_MINIMO_APROBACION, recomendadoPorNota } from '@/exams/reglas'
import type { PreguntaCorreccion, RectificacionVista } from '@/exams/tipos'
import { IconLoader2 } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

type CorregirValues = {
  respuestas: Record<string, string | string[]>
  motivos: Record<string, string>
  aprobado: 'si' | 'no'
  motivoDecision: string
}

type CorregirExamenFormProps = {
  fut: string
  preguntas: PreguntaCorreccion[]
  decision: boolean | null
  entregaConservada: boolean
  puntajeInicial: number | null
  motivoDecision: string | null
  rectificaciones: RectificacionVista[]
  nombres?: Readonly<Record<string, string>>
}

function respuestasIniciales(preguntas: PreguntaCorreccion[]) {
  const respuestas: Record<string, string | string[]> = {}

  for (const pregunta of preguntas) {
    const elegidas = pregunta.respuestasElegidas.length > 0
      ? pregunta.respuestasElegidas
      : pregunta.respuesta !== null
        ? [pregunta.respuesta]
        : []

    if (elegidas.length === 0) {
      continue
    }

    const textos: string[] = []

    for (const elegida of elegidas) {
      textos.push(String(elegida))
    }

    respuestas[pregunta.id] = pregunta.varias ? textos : textos[0]
  }

  return respuestas
}

function puntajeActual(
  preguntas: readonly PreguntaCorreccion[],
  respuestas: Record<string, string | string[]> | undefined,
) {
  if (preguntas.length === 0) {
    return null
  }

  const elegidas: number[][] = []
  const correctas: number[][] = []

  for (const pregunta of preguntas) {
    elegidas.push(indicesDeSeleccion(respuestas?.[pregunta.id]))
    correctas.push(pregunta.indicesCorrectas)
  }

  return puntajeDeConjuntos(elegidas, correctas).puntaje
}

function hayClaveMal(preguntas: readonly PreguntaCorreccion[], respuestas: Record<string, string | string[]>) {
  for (const pregunta of preguntas) {
    if (!pregunta.clave) {
      continue
    }

    if (!mismosIndices(indicesDeSeleccion(respuestas[pregunta.id]), pregunta.indicesCorrectas)) {
      return true
    }
  }

  return false
}

export function CorregirExamenForm({
  fut,
  preguntas,
  decision,
  entregaConservada,
  puntajeInicial,
  motivoDecision,
  rectificaciones,
  nombres,
}: CorregirExamenFormProps) {
  const router = useRouter()
  const [guardando, setGuardando] = useState(false)
  const iniciales = respuestasIniciales(preguntas)
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CorregirValues>({
    defaultValues: {
      respuestas: iniciales,
      motivos: {},
      motivoDecision: motivoDecision ?? '',
      ...(decision === null ? {} : { aprobado: decision ? ('si' as const) : ('no' as const) }),
    },
  })

  const onSubmit = handleSubmit(async (data) => {
    if (data.aprobado === 'si' && hayClaveMal(preguntas, data.respuestas)) {
      toast.error(MENSAJE_PREGUNTA_CLAVE)
      return
    }

    const normalizadas: Record<string, string> = {}
    const motivos: Record<string, string> = {}

    for (const pregunta of preguntas) {
      const texto = normalizarSeleccion(data.respuestas[pregunta.id])
      normalizadas[pregunta.id] = texto

      if (texto !== normalizarSeleccion(iniciales[pregunta.id])) {
        const motivo = (data.motivos?.[pregunta.id] ?? '').trim()

        if (motivo.length < MOTIVO_MINIMO) {
          toast.error(`Escribí por qué corregís la pregunta ${preguntas.indexOf(pregunta) + 1}`)
          return
        }

        motivos[pregunta.id] = motivo
      }
    }

    const nota = puntajeActual(preguntas, data.respuestas)
    const aprobado = data.aprobado === 'si'

    if (nota !== null && aprobado !== recomendadoPorNota(nota) && data.motivoDecision.trim().length < MOTIVO_MINIMO) {
      toast.error('Si te apartás del 80 %, escribí el motivo de la decisión.')
      return
    }

    setGuardando(true)
    const result = await corregirExamenDelFut(fut, {
      respuestas: normalizadas,
      aprobado,
      motivos,
      motivoDecision: data.motivoDecision,
    })
    setGuardando(false)

    if (!result.ok) {
      toast.error(result.error)
      return
    }

    toast.success(result.aprobado ? 'Examen aprobado' : 'Examen desaprobado')
    router.push(`/examenes/${encodeURIComponent(fut)}`)
    router.refresh()
  })

  const respuestasActuales = watch('respuestas')
  const decisionActual = watch('aprobado')
  const claveMal = hayClaveMal(preguntas, respuestasActuales ?? {})
  const nota = puntajeActual(preguntas, respuestasActuales)
  const seAparta = nota !== null && decisionActual !== undefined && (decisionActual === 'si') !== recomendadoPorNota(nota)

  return (
    <form className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]" onSubmit={onSubmit} aria-label="Corregir examen">
      <section className="flex flex-col gap-6">
      {seccionesPorCategoria(preguntas).map((seccion) => (
        <section key={seccion.categoria ?? 'resto'} className="flex flex-col gap-4" aria-labelledby={seccion.categoria ? `categoria-${seccion.categoria}` : undefined}>
          {seccion.categoria ? (
            <h3 id={`categoria-${seccion.categoria}`} className="text-lg font-semibold">
              {etiquetaTipo(seccion.categoria, nombres)}
            </h3>
          ) : null}
          {seccion.preguntas.map((pregunta) => {
        const numero = preguntas.indexOf(pregunta) + 1
        const error = errors.respuestas?.[pregunta.id]

        return (
          <fieldset key={pregunta.id} className="fieldset bg-base-100 rounded-box border-base-300 border p-4">
            <legend className="fieldset-legend flex flex-wrap items-center gap-2">
              {numero}. {pregunta.enunciado}
              {pregunta.clave ? <strong className="badge badge-neutral badge-sm">Clave</strong> : null}
            </legend>
            {pregunta.imagenUrl ? (
              <img
                src={pregunta.imagenUrl}
                alt="Imagen de la pregunta"
                className="mb-3 max-h-64 w-auto rounded-box border border-base-300"
              />
            ) : null}
            {pregunta.varias ? <p className="mb-2 text-sm">Puede haber más de una correcta.</p> : null}
            <section className="flex flex-col gap-2">
              {pregunta.opciones.map((opcion, opcionIndice) => (
                <label key={`${pregunta.id}-${opcionIndice}`} className="flex items-center gap-3">
                  <input
                    type={pregunta.varias ? 'checkbox' : 'radio'}
                    value={String(opcionIndice)}
                    className={pregunta.varias ? 'checkbox checkbox-neutral' : 'radio'}
                    aria-invalid={error ? true : undefined}
                    {...register(`respuestas.${pregunta.id}`)}
                  />
                  {opcion}
                  {pregunta.respuestasOriginales?.includes(opcionIndice) ? (
                    <strong className="badge badge-ghost badge-sm">Entrega</strong>
                  ) : null}
                  {pregunta.indicesCorrectas.includes(opcionIndice) && (
                    <strong className="badge badge-outline badge-sm">Correcta</strong>
                  )}
                </label>
              ))}
            </section>
            {error && (
              <p role="alert" className="text-error text-sm">
                {error.message}
              </p>
            )}
            {normalizarSeleccion(respuestasActuales?.[pregunta.id]) !== normalizarSeleccion(iniciales[pregunta.id]) ? (
              <label className="mt-3 flex flex-col gap-2" htmlFor={`motivo-${pregunta.id}`}>
                Motivo de la corrección
                <textarea
                  id={`motivo-${pregunta.id}`}
                  className="textarea textarea-bordered w-full"
                  {...register(`motivos.${pregunta.id}`)}
                />
              </label>
            ) : null}
          </fieldset>
        )
          })}
        </section>
      ))}
      </section>

      <aside className="xl:sticky xl:top-8">
      <section className="card card-border bg-base-100">
      <section className="card-body">
      <section className="flex flex-col gap-2" aria-label="Notas">
        <p>
          {entregaConservada && puntajeInicial !== null
            ? `Nota de la entrega: ${puntajeInicial}%`
            : 'La entrega original no quedó registrada.'}
        </p>
        <p>{nota === null ? 'Sin nota' : `Nota con la corrección: ${nota}%`}</p>
        <p>
          {nota === null
            ? 'El 80 % es orientativo.'
            : recomendadoPorNota(nota)
              ? `Con ${PUNTAJE_MINIMO_APROBACION}% o más, la recomendación es aprobar.`
              : `Por debajo del ${PUNTAJE_MINIMO_APROBACION}%, la recomendación es desaprobar.`}
        </p>
      </section>
      {rectificaciones.length > 0 ? (
        <section aria-label="Correcciones anteriores">
          <h3 className="font-semibold">Correcciones anteriores</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {rectificaciones.map((cambio, indice) => (
              <li key={`${cambio.preguntaId}-${cambio.fecha}-${indice}`} className="text-sm leading-relaxed">
                {cambio.responsableNombre}: {cambio.motivo}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <fieldset className="fieldset">
        <legend className="fieldset-legend">Resultado</legend>
        <label className="flex items-center gap-3">
          <input type="radio" value="si" className="radio" {...register('aprobado', { required: 'Definí si está aprobado o desaprobado' })} />
          Aprobado
        </label>
        <label className="flex items-center gap-3">
          <input type="radio" value="no" className="radio" {...register('aprobado', { required: 'Definí si está aprobado o desaprobado' })} />
          Desaprobado
        </label>
        {claveMal && (
          <p role="status" className="text-sm">
            {MENSAJE_PREGUNTA_CLAVE}
          </p>
        )}
        {errors.aprobado && (
          <p role="alert" className="text-error text-sm">
            {errors.aprobado.message}
          </p>
        )}
        {seAparta ? (
          <label className="mt-3 flex flex-col gap-2" htmlFor="motivo-decision">
            Motivo de la decisión
            <textarea id="motivo-decision" className="textarea textarea-bordered w-full" {...register('motivoDecision')} />
          </label>
        ) : null}
      </fieldset>

      <button type="submit" className="btn btn-primary w-full" disabled={guardando}>
        {guardando && <IconLoader2 size={18} className="animate-spin" aria-hidden="true" />}
        Guardar corrección
      </button>
      </section>
      </section>
      </aside>
    </form>
  )
}
