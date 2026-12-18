'use client'

import { identificarPostulante } from '@/exams/acciones'
import { DNI_PATTERN, FUT_PATTERN, MENSAJE_FUT, normalizarDni, normalizarFut } from '@/exams/reglas'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

type Categoria = {
  slug: string
  nombre: string
}

type Valores = {
  fut: string
  dni: string
  apellido: string
  nombre: string
  domicilio: string
  categorias: string[]
}

export function IdentificarPostulanteForm({
  elegibles,
  nombrePuesto,
}: {
  elegibles: Categoria[]
  nombrePuesto: string
}) {
  const router = useRouter()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Valores>({
    defaultValues: { fut: '', dni: '', apellido: '', nombre: '', domicilio: '', categorias: [] },
  })

  const enviar = handleSubmit(async (data) => {
    const result = await identificarPostulante({
      fut: data.fut,
      dni: data.dni,
      apellido: data.apellido,
      nombre: data.nombre,
      domicilio: data.domicilio,
      categorias: Array.isArray(data.categorias) ? data.categorias : [],
    })

    if (!result.ok) {
      toast.error(result.error)
      return
    }

    router.push(`/rendir/${encodeURIComponent(result.fut)}`)
  })

  return (
    <article className="card card-border bg-base-100">
      <form className="card-body gap-4" onSubmit={enviar} aria-label="Datos para rendir">
        <header>
          <h2 className="text-xl font-bold">Empezar el examen</h2>
          <p className="mt-2 text-sm leading-relaxed opacity-70">
            Tablet habilitada: {nombrePuesto}. Si el FUT es nuevo, elegí al menos una categoría. El examen incluye las
            preguntas de las categorías elegidas. Si el FUT ya existe, tiene que coincidir el DNI. Las categorías de
            esta pantalla no lo cambian.
          </p>
        </header>
        <label className="fieldset-legend" htmlFor="fut">
          FUT
        </label>
        <input
          id="fut"
          className="input input-bordered w-full max-w-xs"
          inputMode="numeric"
          aria-invalid={errors.fut ? true : undefined}
          {...register('fut', {
            required: MENSAJE_FUT,
            validate: (value) => FUT_PATTERN.test(normalizarFut(value)) || MENSAJE_FUT,
          })}
        />
        {errors.fut ? (
          <p role="alert" className="text-error text-sm">
            {errors.fut.message}
          </p>
        ) : null}
        <label className="fieldset-legend" htmlFor="dni">
          DNI
        </label>
        <input
          id="dni"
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
        <label className="fieldset-legend" htmlFor="apellido">
          Apellido
        </label>
        <input
          id="apellido"
          className="input input-bordered w-full"
          autoComplete="family-name"
          aria-invalid={errors.apellido ? true : undefined}
          {...register('apellido', { required: 'Ingresá el apellido', minLength: { value: 2, message: 'Ingresá el apellido' } })}
        />
        {errors.apellido ? (
          <p role="alert" className="text-error text-sm">
            {errors.apellido.message}
          </p>
        ) : null}
        <label className="fieldset-legend" htmlFor="nombre">
          Nombre
        </label>
        <input
          id="nombre"
          className="input input-bordered w-full"
          autoComplete="given-name"
          aria-invalid={errors.nombre ? true : undefined}
          {...register('nombre', { required: 'Ingresá el nombre', minLength: { value: 2, message: 'Ingresá el nombre' } })}
        />
        {errors.nombre ? (
          <p role="alert" className="text-error text-sm">
            {errors.nombre.message}
          </p>
        ) : null}
        <label className="fieldset-legend" htmlFor="domicilio">
          Domicilio
        </label>
        <input
          id="domicilio"
          className="input input-bordered w-full"
          autoComplete="street-address"
          aria-invalid={errors.domicilio ? true : undefined}
          {...register('domicilio', {
            required: 'Ingresá el domicilio',
            minLength: { value: 2, message: 'Ingresá el domicilio' },
          })}
        />
        {errors.domicilio ? (
          <p role="alert" className="text-error text-sm">
            {errors.domicilio.message}
          </p>
        ) : null}
        <fieldset className="fieldset">
          <legend className="fieldset-legend">Categorías</legend>
          {elegibles.map((categoria) => (
            <label key={categoria.slug} className="flex min-h-11 items-center gap-3">
              <input type="checkbox" className="checkbox" value={categoria.slug} {...register('categorias')} />
              {categoria.nombre}
            </label>
          ))}
        </fieldset>
        <button type="submit" className="btn btn-primary w-fit" disabled={isSubmitting}>
          Continuar
        </button>
      </form>
    </article>
  )
}
