'use client'

import { crearFut } from '@/exams/acciones'
import { DNI_PATTERN, FUT_PATTERN, MENSAJE_FUT, normalizarDni, normalizarFut } from '@/exams/reglas'
import { IconClipboardPlus, IconLoader2 } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

type OpcionCategoria = { slug: string; nombre: string }

type AltaFutValues = {
  fut: string
  dni: string
  apellido: string
  nombre: string
  categorias: string[]
}

export function AltaFutForm({
  futInicial,
  elegibles,
}: {
  futInicial: string
  elegibles: OpcionCategoria[]
}) {
  const router = useRouter()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AltaFutValues>({
    defaultValues: {
      fut: futInicial,
      dni: '',
      apellido: '',
      nombre: '',
      categorias: [],
    },
  })

  const onSubmit = handleSubmit(async (data) => {
    const result = await crearFut({
      fut: data.fut,
      dni: data.dni,
      apellido: data.apellido,
      nombre: data.nombre,
      categorias: data.categorias,
    })

    if (!result.ok) {
      toast.error(result.error)
      return
    }

    toast.success('Examen generado')
    router.push(`/examenes/${result.fut}`)
  })

  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} aria-label="Registrar FUT">
      <fieldset className="fieldset">
        <label className="fieldset-legend" htmlFor="alta-fut">
          FUT
        </label>
        <input
          id="alta-fut"
          className="input input-bordered w-full"
          inputMode="numeric"
          aria-invalid={errors.fut ? true : undefined}
          aria-describedby={errors.fut ? 'alta-fut-error' : undefined}
          {...register('fut', {
            required: 'Ingresá el FUT',
            validate: (value) =>
              FUT_PATTERN.test(normalizarFut(value)) || MENSAJE_FUT,
          })}
        />
        {errors.fut && (
          <p id="alta-fut-error" role="alert" className="text-error text-sm">
            {errors.fut.message}
          </p>
        )}
      </fieldset>

      <fieldset className="fieldset">
        <label className="fieldset-legend" htmlFor="alta-dni">
          DNI
        </label>
        <input
          id="alta-dni"
          className="input input-bordered w-full"
          inputMode="numeric"
          aria-invalid={errors.dni ? true : undefined}
          aria-describedby={errors.dni ? 'alta-dni-error' : undefined}
          {...register('dni', {
            required: 'Ingresá el DNI',
            validate: (value) => DNI_PATTERN.test(normalizarDni(value)) || 'El DNI debe tener 7 u 8 números',
          })}
        />
        {errors.dni ? (
          <p id="alta-dni-error" role="alert" className="text-error text-sm">
            {errors.dni.message}
          </p>
        ) : null}
      </fieldset>

      <fieldset className="fieldset">
        <label className="fieldset-legend" htmlFor="alta-apellido">
          Apellido
        </label>
        <input
          id="alta-apellido"
          className="input input-bordered w-full"
          aria-invalid={errors.apellido ? true : undefined}
          {...register('apellido', { required: 'Ingresá el apellido', minLength: { value: 2, message: 'Muy corto' } })}
        />
        {errors.apellido && (
          <p role="alert" className="text-error text-sm">
            {errors.apellido.message}
          </p>
        )}
      </fieldset>

      <fieldset className="fieldset">
        <label className="fieldset-legend" htmlFor="alta-nombre">
          Nombre
        </label>
        <input
          id="alta-nombre"
          className="input input-bordered w-full"
          aria-invalid={errors.nombre ? true : undefined}
          {...register('nombre', { required: 'Ingresá el nombre', minLength: { value: 2, message: 'Muy corto' } })}
        />
        {errors.nombre && (
          <p role="alert" className="text-error text-sm">
            {errors.nombre.message}
          </p>
        )}
      </fieldset>

      <fieldset className="fieldset">
        <legend className="fieldset-legend">Categorías a rendir</legend>
        <section className="flex flex-col gap-2" role="group" aria-label="Categorías a rendir">
          {elegibles.map((categoria) => (
            <label key={categoria.slug} className="flex items-center gap-3">
              <input
                type="checkbox"
                value={categoria.slug}
                className="checkbox"
                {...register('categorias', {
                  validate: (value) =>
                    (Array.isArray(value) && value.length > 0) || 'Elegí al menos una categoría',
                })}
              />
              {categoria.nombre}
            </label>
          ))}
        </section>
        {errors.categorias?.message && (
          <p role="alert" className="text-error text-sm">
            {errors.categorias.message}
          </p>
        )}
      </fieldset>

      <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
        {isSubmitting ? (
          <IconLoader2 size={18} className="animate-spin" aria-hidden="true" />
        ) : (
          <IconClipboardPlus size={18} aria-hidden="true" />
        )}
        Generar examen
      </button>
    </form>
  )
}
