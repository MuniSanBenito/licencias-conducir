'use client'

import { entrarAlExamen, estadoTablet, registrarPuesto, type ExamenTablet } from '@/exams/sesion-examen'
import { IconLoader2 } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

type EsperaTabletProps = {
  nombreInicial: string | null
  examenInicial: ExamenTablet | null
  enviado: boolean
}

function PanelExamen({ examen, ocupado, onEntrar }: { examen: ExamenTablet; ocupado: boolean; onEntrar: () => void }) {
  const pausado = examen.fase === 'pausado'
  const continuar = examen.fase === 'en_curso'

  return (
    <article className="card card-border bg-base-100">
      <section className="card-body gap-5">
        <header className="flex flex-col gap-2">
          <p className="badge badge-neutral badge-outline w-fit">FUT {examen.fut}</p>
          <h2 className="text-3xl font-bold">{examen.identidad}</h2>
          <p className="text-lg">{examen.categorias}</p>
        </header>
        {pausado ? (
          <p className="leading-relaxed" role="status">
            El instructor pausó el examen. Las respuestas guardadas se conservan. Esperá en esta tablet.
          </p>
        ) : (
          <>
            <ol className="flex list-decimal flex-col gap-2 pl-5 leading-relaxed">
              <li>Revisá que el nombre sea el tuyo.</li>
              <li>Las preguntas obligatorias tienen que estar respondidas.</li>
              <li>El resto puede quedar en blanco y cuenta como no acertada.</li>
              <li>Si se corta la tablet, se recuperan las respuestas ya guardadas.</li>
              <li>Al terminar, devolvé la tablet.</li>
            </ol>
            <button type="button" className="btn btn-primary btn-lg min-h-16 w-fit" onClick={onEntrar} disabled={ocupado}>
              {ocupado ? <IconLoader2 size={18} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : null}
              {continuar ? 'Continuar' : 'Comenzar'}
            </button>
          </>
        )}
      </section>
    </article>
  )
}

export function EsperaTablet({ nombreInicial, examenInicial, enviado }: EsperaTabletProps) {
  const router = useRouter()
  const [nombre, setNombre] = useState(nombreInicial)
  const [examen, setExamen] = useState<ExamenTablet | null>(examenInicial)
  const [ocupado, setOcupado] = useState(false)
  const [avisoEnvio, setAvisoEnvio] = useState(enviado)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ nombre: string }>({ defaultValues: { nombre: '' } })

  useEffect(() => {
    if (!enviado) {
      return
    }

    setAvisoEnvio(true)
    const timer = window.setTimeout(() => {
      router.replace('/')
    }, 8000)

    return () => {
      window.clearTimeout(timer)
    }
  }, [enviado, router])

  useEffect(() => {
    if (!nombre) {
      return
    }

    let activo = true

    const sincronizar = async () => {
      const estado = await estadoTablet()

      if (!activo) {
        return
      }

      if (!estado.puesto) {
        setNombre(null)
        setExamen(null)
        return
      }

      setNombre(estado.nombre)
      setExamen(estado.examen)
    }

    const reloj = window.setInterval(() => {
      void sincronizar()
    }, 4000)

    return () => {
      activo = false
      window.clearInterval(reloj)
    }
  }, [nombre])

  const guardarPuesto = handleSubmit(async (data) => {
    const result = await registrarPuesto(data.nombre)

    if (!result.ok) {
      toast.error(result.error)
      return
    }

    setNombre(result.nombre)
    router.refresh()
  })

  const entrar = async () => {
    setOcupado(true)
    const result = await entrarAlExamen()
    setOcupado(false)

    if (!result.ok) {
      toast.error(result.error)
      return
    }

    router.push(result.href)
    router.refresh()
  }

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-6" aria-labelledby="espera-heading">
      <header className="flex flex-col gap-2">
        <h1 id="espera-heading" className="text-3xl font-bold">
          Examen teórico
        </h1>
        <p className="leading-relaxed">
          {nombre ? `Puesto ${nombre}. El instructor habilita el examen cuando verifica la identidad.` : 'Esta tablet todavía no tiene puesto. El personal le pone un nombre, una sola vez.'}
        </p>
      </header>

      {avisoEnvio ? (
        <p className="alert alert-success" role="status">
          El examen se envió. Esta tablet queda libre para la siguiente persona.
        </p>
      ) : null}

      {!nombre ? (
        <form className="card card-border bg-base-100" onSubmit={guardarPuesto} aria-label="Nombrar tablet">
          <section className="card-body gap-4">
            <label className="fieldset-legend" htmlFor="nombre-puesto">
              Nombre del puesto
            </label>
            <input
              id="nombre-puesto"
              className="input input-bordered input-lg w-full"
              aria-invalid={errors.nombre ? true : undefined}
              aria-describedby={errors.nombre ? 'nombre-puesto-error' : undefined}
              {...register('nombre', { required: 'Poné un nombre para esta tablet', minLength: { value: 2, message: 'Muy corto' } })}
            />
            {errors.nombre ? (
              <p id="nombre-puesto-error" role="alert" className="text-error text-sm">
                {errors.nombre.message}
              </p>
            ) : null}
            <button type="submit" className="btn btn-primary btn-lg min-h-16 w-fit" disabled={isSubmitting}>
              Guardar puesto
            </button>
          </section>
        </form>
      ) : null}

      {nombre && !examen ? (
        <article className="card card-border bg-base-100">
          <section className="card-body gap-3">
            <h2 className="text-xl font-bold">Esperando al instructor</h2>
            <p className="leading-relaxed" role="status" aria-live="polite">
              Cuando habilite el examen, vas a ver tu nombre y el botón Comenzar.
            </p>
          </section>
        </article>
      ) : null}

      {examen ? <PanelExamen examen={examen} ocupado={ocupado} onEntrar={entrar} /> : null}
    </section>
  )
}
