'use client'

import { agregarCategoriasFaltantes } from '@/exams/acciones'
import { categoriasDisponiblesParaAgregar } from '@/exams/categoria-faltante'
import { etiquetasCategorias, nombresDeCategorias } from '@/exams/reglas'
import { IconLoader2 } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

type OpcionCategoria = { slug: string; nombre: string }

type CategoriasValues = {
  categorias: string[]
}

function categoriasMarcadas(valor: string[] | string | undefined) {
  if (Array.isArray(valor)) {
    return valor
  }

  if (typeof valor === 'string' && valor.length > 0) {
    return [valor]
  }

  return []
}

function vistaPrevia(valores: readonly string[], disponibles: readonly OpcionCategoria[]) {
  const elegidas: string[] = []

  for (const categoria of disponibles) {
    if (valores.includes(categoria.slug)) {
      elegidas.push(categoria.slug)
    }
  }

  if (elegidas.length === 0) {
    return 'Elegí la categoría que faltó rendir.'
  }

  return `Se va a agregar: ${etiquetasCategorias(elegidas, nombresDeCategorias(disponibles))}. El examen ya calificado no cambia.`
}

export function AgregarCategoriaFaltante({
  fut,
  categorias,
  elegibles,
}: {
  fut: string
  categorias: string[]
  elegibles: OpcionCategoria[]
}) {
  const disponibles = categoriasDisponiblesParaAgregar(categorias, elegibles)

  if (disponibles.length === 0) {
    return null
  }

  return <FormularioCategoriaFaltante fut={fut} disponibles={disponibles} />
}

function FormularioCategoriaFaltante({
  fut,
  disponibles,
}: {
  fut: string
  disponibles: OpcionCategoria[]
}) {
  const router = useRouter()
  const [guardando, setGuardando] = useState(false)
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoriasValues>({
    defaultValues: { categorias: [] },
  })
  const elegidas = useWatch({ control, name: 'categorias' })

  const onSubmit = handleSubmit(async (data) => {
    const categorias = categoriasMarcadas(data.categorias)
    setGuardando(true)
    const result = await agregarCategoriasFaltantes({ fut, categorias })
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
      <form className="card-body gap-4" onSubmit={onSubmit} aria-label="Agregar categoría faltante">
        <header>
          <h3 className="text-lg font-bold">Falta una categoría</h3>
          <p className="mt-2">
            El examen ya calificado no cambia. Se arma uno nuevo, solo con esa categoría, y la persona lo empieza al identificarse en una tablet habilitada.
          </p>
        </header>
        <fieldset className="fieldset">
          <legend className="fieldset-legend">Qué falta rendir</legend>
          <section className="flex flex-col gap-2" role="group" aria-label="Qué falta rendir">
            {disponibles.map((categoria) => (
              <label key={categoria.slug} className="flex min-h-12 items-center gap-3">
                <input
                  type="checkbox"
                  value={categoria.slug}
                  className="checkbox"
                  {...register('categorias', {
                    validate: (value) => categoriasMarcadas(value).length > 0 || 'Elegí al menos una categoría',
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
        <p aria-live="polite">{vistaPrevia(categoriasMarcadas(elegidas), disponibles)}</p>
        <button type="submit" className="btn btn-primary w-fit" disabled={guardando}>
          {guardando && <IconLoader2 size={18} className="animate-spin" aria-hidden="true" />}
          Agregar examen
        </button>
      </form>
    </article>
  )
}
