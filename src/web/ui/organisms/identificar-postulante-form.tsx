'use client'

import { identificarPostulante } from '@/exams/acciones'
import { FUT_PATTERN, MENSAJE_FUT, normalizarFut } from '@/exams/reglas'
import { IconLoader2 } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

type OpcionCategoria = { slug: string; nombre: string }

type IdentificarValues = {
  fut: string
  dni: string
  apellido: string
  nombre: string
  categorias: string[]
}

export function IdentificarPostulanteForm({ elegibles }: { elegibles: OpcionCategoria[] }) {
  const router = useRouter()
  const [guardando, setGuardando] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<IdentificarValues>({
    defaultValues: { fut: '', dni: '', apellido: '', nombre: '', categorias: [] },
  })

  const onSubmit = handleSubmit(async (data) => {
    setGuardando(true)
    const result = await identificarPostulante(data)
    setGuardando(false)

    if (!result.ok) {
      toast.error(result.error)
      return
    }

    router.push(`/rendir/${encodeURIComponent(result.fut)}`)
  })

  return (
    <form className="grid gap-4 lg:grid-cols-2" onSubmit={onSubmit} aria-label="Identificarte para rendir">
      <fieldset className="fieldset">
        <label className="fieldset-legend" htmlFor="postulante-fut">
          FUT
        </label>
        <input
          id="postulante-fut"
          className="input input-lg input-bordered w-full"
          inputMode="numeric"
          autoComplete="off"
          aria-invalid={errors.fut ? true : undefined}
          {...register('fut', {
            required: 'Ingresá el FUT',
            validate: (value) => FUT_PATTERN.test(normalizarFut(value)) || MENSAJE_FUT,
          })}
        />
        {errors.fut && (
          <p role="alert" className="text-error text-sm">
            {errors.fut.message}
          </p>
        )}
      </fieldset>

      <fieldset className="fieldset">
        <label className="fieldset-legend" htmlFor="postulante-dni">
          DNI
        </label>
        <input
          id="postulante-dni"
          className="input input-lg input-bordered w-full"
          inputMode="numeric"
          autoComplete="off"
          aria-invalid={errors.dni ? true : undefined}
          {...register('dni', { required: 'Ingresá el DNI' })}
        />
        {errors.dni && (
          <p role="alert" className="text-error text-sm">
            {errors.dni.message}
          </p>
        )}
      </fieldset>

      <fieldset className="fieldset">
        <label className="fieldset-legend" htmlFor="postulante-apellido">
          Apellido
        </label>
        <input
          id="postulante-apellido"
          className="input input-lg input-bordered w-full"
          autoComplete="family-name"
          aria-invalid={errors.apellido ? true : undefined}
          {...register('apellido', { required: 'Ingresá el apellido' })}
        />
        {errors.apellido && (
          <p role="alert" className="text-error text-sm">
            {errors.apellido.message}
          </p>
        )}
      </fieldset>

      <fieldset className="fieldset">
        <label className="fieldset-legend" htmlFor="postulante-nombre">
          Nombre
        </label>
        <input
          id="postulante-nombre"
          className="input input-lg input-bordered w-full"
          autoComplete="given-name"
          aria-invalid={errors.nombre ? true : undefined}
          {...register('nombre', { required: 'Ingresá el nombre' })}
        />
        {errors.nombre && (
          <p role="alert" className="text-error text-sm">
            {errors.nombre.message}
          </p>
        )}
      </fieldset>

      <fieldset className="fieldset lg:col-span-2">
        <legend className="fieldset-legend">Categorías</legend>
        <section className="grid gap-3 md:grid-cols-3" role="group" aria-label="Categorías">
          {elegibles.map((categoria) => (
            <label key={categoria.slug} className="flex min-h-12 items-center gap-4">
              <input type="checkbox" value={categoria.slug} className="checkbox checkbox-lg" {...register('categorias')} />
              {categoria.nombre}
            </label>
          ))}
        </section>
        <p className="text-sm opacity-70">
          Si el FUT es nuevo, elegí al menos una. El examen es uno solo, con esas preguntas y las generales. Si el FUT
          ya existe, estas casillas no lo cambian: para corregir las categorías, pedile al evaluador.
        </p>
      </fieldset>

      <button type="submit" className="btn btn-primary btn-lg w-full lg:col-span-2 lg:w-fit" disabled={guardando}>
        {guardando && <IconLoader2 size={18} className="animate-spin" aria-hidden="true" />}
        Continuar
      </button>
    </form>
  )
}
