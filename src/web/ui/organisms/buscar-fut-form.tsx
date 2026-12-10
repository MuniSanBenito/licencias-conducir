'use client'

import { FUT_PATTERN, MENSAJE_FUT, normalizarFut } from '@/exams/reglas'
import { IconSearch } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'

type BuscarFutValues = {
  fut: string
}

export function BuscarFutForm({ futInicial }: { futInicial?: string }) {
  const router = useRouter()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BuscarFutValues>({
    defaultValues: { fut: futInicial ?? '' },
  })

  const onSubmit = handleSubmit((data) => {
    const fut = normalizarFut(data.fut)
    router.push(`/escritorio?fut=${encodeURIComponent(fut)}`)
  })

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} aria-label="Buscar FUT">
      <fieldset className="fieldset">
        <label className="fieldset-legend" htmlFor="buscar-fut">
          FUT
        </label>
        <input
          id="buscar-fut"
          className="input input-bordered w-full"
          inputMode="numeric"
          autoComplete="off"
          aria-invalid={errors.fut ? true : undefined}
          aria-describedby={errors.fut ? 'buscar-fut-error' : undefined}
          {...register('fut', {
            required: 'Ingresá el FUT',
            validate: (value) => FUT_PATTERN.test(normalizarFut(value)) || MENSAJE_FUT,
          })}
        />
        {errors.fut && (
          <p id="buscar-fut-error" role="alert" className="text-error text-sm">
            {errors.fut.message}
          </p>
        )}
      </fieldset>
      <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
        <IconSearch size={18} aria-hidden="true" />
        Buscar
      </button>
    </form>
  )
}
