'use client'

import { completarDni, cancelarHabilitacion, habilitarExamen, listarPuestosEnLinea, pausarExamen, reanudarExamen, type PuestoEnLinea } from '@/exams/sesion-examen'
import { DNI_PATTERN, ETIQUETA_FASE, etiquetaExamen, normalizarDni, type FaseExamen } from '@/exams/reglas'
import { IconDeviceTablet, IconLoader2, IconPlayerPause, IconPlayerPlay } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { twJoin } from 'tailwind-merge'

type ControlExamenProps = {
  fut: string
  examenId: string
  tipo: string
  fase: FaseExamen
  dni: string | null
  puesto: string | null
  respondidas: number
  total: number
  actividadEn: string | null
  nombres?: Readonly<Record<string, string>>
}

function textoActividad(valor: string | null) {
  if (!valor) {
    return 'Sin actividad'
  }

  const fecha = new Date(valor)

  if (Number.isNaN(fecha.getTime())) {
    return 'Sin actividad'
  }

  return new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' }).format(fecha)
}

function claseFase(fase: FaseExamen) {
  if (fase === 'en_curso') {
    return 'badge-success'
  }

  if (fase === 'habilitado') {
    return 'badge-info'
  }

  if (fase === 'pausado') {
    return 'badge-warning'
  }

  return 'badge-ghost'
}

export function ControlExamen({
  fut,
  examenId,
  tipo,
  fase,
  dni,
  puesto,
  respondidas,
  total,
  actividadEn,
  nombres,
}: ControlExamenProps) {
  const router = useRouter()
  const [puestos, setPuestos] = useState<PuestoEnLinea[]>([])
  const [puestoElegido, setPuestoElegido] = useState('')
  const [verificado, setVerificado] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ dni: string }>({ defaultValues: { dni: dni ?? '' } })

  useEffect(() => {
    let activo = true

    const cargar = async () => {
      const lista = await listarPuestosEnLinea()

      if (activo) {
        setPuestos(lista)
      }
    }

    void cargar()
    const reloj = window.setInterval(() => {
      void cargar()
    }, 8000)

    return () => {
      activo = false
      window.clearInterval(reloj)
    }
  }, [])

  const terminar = (aviso: string) => {
    toast.success(aviso)
    router.refresh()
  }

  const ejecutar = async (accion: () => Promise<{ ok: true; aviso: string } | { ok: false; error: string }>) => {
    setGuardando(true)
    const result = await accion()
    setGuardando(false)

    if (!result.ok) {
      toast.error(result.error)
      return
    }

    terminar(result.aviso)
  }

  const guardarDni = handleSubmit(async (data) => {
    const result = await completarDni(fut, data.dni)

    if (!result.ok) {
      toast.error(result.error)
      return
    }

    terminar(result.aviso)
  })

  const habilitar = async () => {
    await ejecutar(() => habilitarExamen({ fut, examenId, puesto: puestoElegido, verificado }))
  }

  return (
    <article className="card card-border bg-base-100">
      <section className="card-body gap-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold">{etiquetaExamen(tipo, nombres)}</h3>
          <p className={twJoin('badge', claseFase(fase))} role="status">
            {ETIQUETA_FASE[fase]}
          </p>
        </header>
        <p>
          Avance {respondidas} de {total}. Última actividad: {textoActividad(actividadEn)}.
          {puesto ? ` Tablet: ${puesto}.` : ''}
        </p>
        <progress className="progress progress-neutral w-full" value={respondidas} max={total || 1} aria-label="Respuestas guardadas" />

        {!dni ? (
          <form className="flex flex-col gap-3" onSubmit={guardarDni} aria-label="Cargar DNI">
            <label className="fieldset-legend" htmlFor={`dni-${examenId}`}>
              DNI
            </label>
            <input
              id={`dni-${examenId}`}
              className="input input-bordered w-full max-w-xs"
              inputMode="numeric"
              aria-invalid={errors.dni ? true : undefined}
              {...register('dni', {
                required: 'Ingresá el DNI',
                validate: (value) => DNI_PATTERN.test(normalizarDni(value)) || 'El DNI debe tener 7 u 8 números',
              })}
            />
            {errors.dni ? (
              <p role="alert" className="text-error text-sm">
                {errors.dni.message}
              </p>
            ) : null}
            <button type="submit" className="btn btn-outline w-fit" disabled={isSubmitting}>
              Guardar DNI
            </button>
          </form>
        ) : (
          <p>DNI {dni}</p>
        )}

        {fase === 'preparado' ? (
          <section className="flex flex-col gap-3" aria-label="Habilitar examen">
            <p className="text-sm leading-relaxed">
              Verificá el documento y las categorías. Después elegí la tablet que está en espera.
            </p>
            {puestos.length === 0 ? (
              <p>No hay tablets en espera. Abrí el examen en la tablet y dejá esa pantalla visible.</p>
            ) : (
              <fieldset className="fieldset">
                <legend className="fieldset-legend">Tablet</legend>
                {puestos.map((item) => (
                  <label key={item.codigo} className="flex min-h-11 items-center gap-3">
                    <input
                      type="radio"
                      name={`puesto-${examenId}`}
                      className="radio"
                      value={item.codigo}
                      checked={puestoElegido === item.codigo}
                      onChange={() => setPuestoElegido(item.codigo)}
                    />
                    <IconDeviceTablet size={18} aria-hidden="true" />
                    {item.nombre}
                  </label>
                ))}
              </fieldset>
            )}
            <label className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                className="checkbox"
                checked={verificado}
                onChange={(event) => setVerificado(event.target.checked)}
              />
              Verifiqué el DNI, el nombre y las categorías
            </label>
            <button
              type="button"
              className="btn btn-primary w-fit"
              onClick={habilitar}
              disabled={guardando || !dni || !verificado || puestoElegido.length === 0}
            >
              {guardando ? <IconLoader2 size={18} className="animate-spin" aria-hidden="true" /> : null}
              Habilitar examen
            </button>
          </section>
        ) : null}

        {fase === 'habilitado' ? (
          <button
            type="button"
            className="btn btn-outline w-fit"
            onClick={() => ejecutar(() => cancelarHabilitacion(fut, examenId))}
            disabled={guardando}
          >
            Cancelar habilitación
          </button>
        ) : null}

        {fase === 'en_curso' ? (
          <button
            type="button"
            className="btn btn-outline w-fit"
            onClick={() => ejecutar(() => pausarExamen(fut, examenId))}
            disabled={guardando}
          >
            <IconPlayerPause size={18} aria-hidden="true" />
            Pausar
          </button>
        ) : null}

        {fase === 'pausado' ? (
          <button
            type="button"
            className="btn btn-primary w-fit"
            onClick={() => ejecutar(() => reanudarExamen(fut, examenId))}
            disabled={guardando}
          >
            <IconPlayerPlay size={18} aria-hidden="true" />
            Reanudar
          </button>
        ) : null}
      </section>
    </article>
  )
}
