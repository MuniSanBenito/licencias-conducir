'use client'

import { canjearCodigoTablet } from '@/exams/sesion-examen'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

type Valores = {
  clave: string
}

export function CodigoTabletForm() {
  const router = useRouter()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Valores>({ defaultValues: { clave: '' } })

  const enviar = handleSubmit(async (data) => {
    const result = await canjearCodigoTablet(data.clave)

    if (!result.ok) {
      toast.error(result.error)
      return
    }

    router.refresh()
  })

  return (
    <article className="card card-border bg-base-100">
      <form className="card-body gap-4" onSubmit={enviar} aria-label="Código de la tablet">
        <header>
          <h2 className="text-xl font-bold">Habilitar esta tablet</h2>
          <p className="mt-2 text-sm leading-relaxed opacity-70">
            Pedile el código al instructor. Se usa una sola vez. Después esta tablet queda habilitada para los exámenes.
          </p>
        </header>
        <label className="fieldset-legend" htmlFor="codigo-tablet">
          Código
        </label>
        <input
          id="codigo-tablet"
          className="input input-bordered w-full max-w-xs"
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-invalid={errors.clave ? true : undefined}
          {...register('clave', { required: 'Ingresá el código' })}
        />
        {errors.clave ? (
          <p role="alert" className="text-error text-sm">
            {errors.clave.message}
          </p>
        ) : null}
        <button type="submit" className="btn btn-primary w-fit" disabled={isSubmitting}>
          Habilitar tablet
        </button>
      </form>
    </article>
  )
}
