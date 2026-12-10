'use client'

import { corregirExamenDelFut } from '@/exams/acciones'
import { indicesDeSeleccion, MENSAJE_PREGUNTA_CLAVE, mismosIndices, normalizarSeleccion } from '@/exams/preguntas-banco'
import { seccionesPorCategoria } from '@/exams/presentados'
import { etiquetaTipo } from '@/exams/reglas'
import type { PreguntaCorreccion } from '@/exams/tipos'
import { IconLoader2 } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

type CorregirValues = {
  respuestas: Record<string, string | string[]>
  aprobado: 'si' | 'no'
}

type CorregirExamenFormProps = {
  fut: string
  preguntas: PreguntaCorreccion[]
  decision: boolean | null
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

export function CorregirExamenForm({ fut, preguntas, decision, nombres }: CorregirExamenFormProps) {
  const router = useRouter()
  const [guardando, setGuardando] = useState(false)
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CorregirValues>({
    defaultValues: {
      respuestas: respuestasIniciales(preguntas),
      ...(decision === null ? {} : { aprobado: decision ? ('si' as const) : ('no' as const) }),
    },
  })

  const onSubmit = handleSubmit(async (data) => {
    if (data.aprobado === 'si' && hayClaveMal(preguntas, data.respuestas)) {
      toast.error(MENSAJE_PREGUNTA_CLAVE)
      return
    }

    const normalizadas: Record<string, string> = {}

    for (const pregunta of preguntas) {
      const texto = normalizarSeleccion(data.respuestas[pregunta.id])

      if (!texto) {
        toast.error('Elegí una opción en cada pregunta')
        return
      }

      normalizadas[pregunta.id] = texto
    }

    setGuardando(true)
    const result = await corregirExamenDelFut(fut, normalizadas, data.aprobado === 'si')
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
  const claveMal = hayClaveMal(preguntas, respuestasActuales ?? {})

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
                    {...register(`respuestas.${pregunta.id}`, {
                      validate: (valor) => normalizarSeleccion(valor).length > 0 || 'Elegí una opción',
                    })}
                  />
                  {opcion}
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
          </fieldset>
        )
          })}
        </section>
      ))}
      </section>

      <aside className="xl:sticky xl:top-8">
      <section className="card card-border bg-base-100">
      <section className="card-body">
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
