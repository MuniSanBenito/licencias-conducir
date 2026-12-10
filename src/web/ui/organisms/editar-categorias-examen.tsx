'use client'

import { actualizarCategoriasDelFut } from '@/exams/acciones'
import { etiquetasTipos } from '@/exams/presentados'
import {
  categoriasElegibles,
  categoriasParaRendir,
  etiquetasCategorias,
  nombresDeCategorias,
  tiposExamenParaCategorias,
  type CategoriaCatalogo,
} from '@/exams/reglas'
import { IconLoader2 } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

type CategoriasValues = {
  categorias: string[]
}

function vistaPrevia(valores: readonly string[], catalogo: readonly CategoriaCatalogo[]) {
  const validas = categoriasParaRendir(valores, categoriasElegibles(catalogo))

  if (validas.length === 0) {
    return 'Elegí al menos una categoría. General se suma solo.'
  }

  return `El examen va a tener: ${etiquetasTipos(tiposExamenParaCategorias(validas, catalogo), nombresDeCategorias(catalogo))}.`
}

export function EditarCategoriasExamen({
  fut,
  categorias,
  motivo,
  hayExamen,
  catalogo,
}: {
  fut: string
  categorias: string[]
  motivo: string | null
  hayExamen: boolean
  catalogo: CategoriaCatalogo[]
}) {
  if (motivo) {
    return (
      <article className="alert alert-info" role="status">
        <section className="flex flex-col gap-1">
          <h3 className="font-semibold">Categorías del examen</h3>
          <p>{motivo}</p>
          <p>Categorías de este examen: {etiquetasCategorias(categorias, nombresDeCategorias(catalogo))}.</p>
        </section>
      </article>
    )
  }

  return <FormularioCategorias fut={fut} categorias={categorias} hayExamen={hayExamen} catalogo={catalogo} />
}

function FormularioCategorias({
  fut,
  categorias,
  hayExamen,
  catalogo,
}: {
  fut: string
  categorias: string[]
  hayExamen: boolean
  catalogo: CategoriaCatalogo[]
}) {
  const router = useRouter()
  const [guardando, setGuardando] = useState(false)
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoriasValues>({
    defaultValues: { categorias },
  })
  const elegidas = useWatch({ control, name: 'categorias' })

  const onSubmit = handleSubmit(async (data) => {
    setGuardando(true)
    const result = await actualizarCategoriasDelFut({ fut, categorias: data.categorias })
    setGuardando(false)

    if (!result.ok) {
      toast.error(result.error)
      return
    }

    toast.success(result.aviso)
    router.refresh()
  })

  return (
    <article className="card card-border bg-base-100">
      <form className="card-body gap-4" onSubmit={onSubmit} aria-label="Categorías del examen">
        <header>
          <h3 className="text-lg font-bold">Categorías del examen</h3>
          <p className="mt-2">
            {hayExamen
              ? 'Marcá todo lo que tiene que rendir. General se incluye solo. Si la persona ya empezó y todavía no envió, al guardar tiene que recargar o volver a identificarse. Lo que no envió se pierde.'
              : 'Marcá todo lo que tiene que rendir. Al guardar se arma el examen, con esas preguntas y las generales.'}
          </p>
        </header>
        <fieldset className="fieldset">
          <legend className="fieldset-legend">Qué tiene que rendir</legend>
          <section className="flex flex-col gap-2" role="group" aria-label="Qué tiene que rendir">
            {categoriasElegibles(catalogo).map((categoria) => (
              <label key={categoria.slug} className="flex min-h-12 items-center gap-3">
                <input
                  type="checkbox"
                  value={categoria.slug}
                  className="checkbox"
                  {...register('categorias', {
                    validate: (value) => (Array.isArray(value) && value.length > 0) || 'Elegí al menos una categoría',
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
        <p aria-live="polite">{vistaPrevia(Array.isArray(elegidas) ? elegidas : [], catalogo)}</p>
        <button type="submit" className="btn btn-primary w-fit" disabled={guardando}>
          {guardando && <IconLoader2 size={18} className="animate-spin" aria-hidden="true" />}
          Guardar categorías
        </button>
      </form>
    </article>
  )
}
