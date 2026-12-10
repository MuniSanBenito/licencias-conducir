'use client'

import { guardarCategoriaExamen } from '@/exams/guardar-categoria'
import type { CategoriaExamenVista } from '@/exams/categorias-examen'
import { IconLoader2 } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

type FormularioValues = {
  nombre: string
  cantidad: number
  orden: number
  siempre: boolean
  activa: boolean
}

export function FormularioCategoria({ categoria }: { categoria?: CategoriaExamenVista }) {
  const router = useRouter()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormularioValues>({
    defaultValues: {
      nombre: categoria?.nombre ?? '',
      cantidad: categoria?.cantidad ?? 100,
      orden: categoria?.orden ?? 0,
      siempre: categoria?.siempre ?? false,
      activa: categoria?.activa ?? true,
    },
  })

  const onSubmit = handleSubmit(async (data) => {
    const formData = new FormData()

    if (categoria) {
      formData.set('id', categoria.id)
    }

    formData.set('nombre', data.nombre)
    formData.set('cantidad', String(data.cantidad))
    formData.set('orden', String(data.orden))
    formData.set('siempre', data.siempre ? '1' : '0')
    formData.set('activa', data.activa ? '1' : '0')

    const result = await guardarCategoriaExamen(formData)

    if (!result.ok) {
      toast.error(result.error)
      return
    }

    toast.success(categoria ? 'Categoría actualizada' : 'Categoría guardada')
    router.push('/categorias')
    router.refresh()
  })

  return (
    <form className="flex flex-col gap-6" onSubmit={onSubmit} aria-label={categoria ? 'Editar categoría' : 'Nueva categoría'}>
      <section className="grid gap-4 lg:grid-cols-2">
        <fieldset className="fieldset">
          <label className="fieldset-legend" htmlFor="categoria-nombre">
            Nombre
          </label>
          <input
            id="categoria-nombre"
            className="input input-bordered w-full"
            {...register('nombre', { required: 'Escribí el nombre' })}
          />
          {errors.nombre && (
            <p role="alert" className="text-error text-sm">
              {errors.nombre.message}
            </p>
          )}
        </fieldset>

        {categoria ? (
          <fieldset className="fieldset">
            <label className="fieldset-legend" htmlFor="categoria-slug">
              Identificador
            </label>
            <input id="categoria-slug" className="input input-bordered w-full" value={categoria.slug} readOnly />
          </fieldset>
        ) : null}

        <fieldset className="fieldset">
          <label className="fieldset-legend" htmlFor="categoria-cantidad">
            Preguntas en el examen
          </label>
          <input
            id="categoria-cantidad"
            type="number"
            min={1}
            step={1}
            className="input input-bordered w-full"
            {...register('cantidad', {
              required: 'Indicá la cantidad',
              valueAsNumber: true,
              min: { value: 1, message: 'Tiene que ser 1 o más' },
            })}
          />
          {errors.cantidad && (
            <p role="alert" className="text-error text-sm">
              {errors.cantidad.message}
            </p>
          )}
          <p className="text-sm leading-relaxed opacity-70">
            De las preguntas activas se sortean hasta este número. Las claves activas entran siempre. Si son más que
            esta cantidad, entran todas las claves. Si hay menos preguntas, entran todas.
          </p>
        </fieldset>

        <fieldset className="fieldset">
          <label className="fieldset-legend" htmlFor="categoria-orden">
            Orden
          </label>
          <input
            id="categoria-orden"
            type="number"
            step={1}
            className="input input-bordered w-full"
            {...register('orden', { required: 'Indicá el orden', valueAsNumber: true })}
          />
          {errors.orden && (
            <p role="alert" className="text-error text-sm">
              {errors.orden.message}
            </p>
          )}
        </fieldset>
      </section>

      <fieldset className="flex flex-col gap-3">
        <label className="flex items-start gap-3">
          <input type="checkbox" className="checkbox checkbox-neutral mt-1" {...register('siempre')} />
          <span>
            <strong>Entra en todos los exámenes.</strong> No se tilda en el trámite. General funciona así.
          </span>
        </label>
        <label className="flex items-center gap-3">
          <input type="checkbox" className="checkbox checkbox-neutral" {...register('activa')} />
          Se ofrece en el trámite y entra en exámenes nuevos
        </label>
      </fieldset>

      <button type="submit" className="btn btn-primary btn-lg w-fit" disabled={isSubmitting}>
        {isSubmitting && <IconLoader2 size={18} className="animate-spin" aria-hidden="true" />}
        Guardar categoría
      </button>
    </form>
  )
}
