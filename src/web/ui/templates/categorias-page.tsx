import type { CategoriaExamenVista } from '@/exams/categorias-examen'
import Link from 'next/link'
import { FormularioCategoria } from '../organisms/formulario-categoria'
import { TablaCategorias, type FilaCategoria } from '../organisms/tabla-categorias'

function filasDe(categorias: readonly CategoriaExamenVista[]) {
  const filas: FilaCategoria[] = []

  for (const categoria of categorias) {
    filas.push({
      id: categoria.id,
      nombre: categoria.nombre,
      cantidad: categoria.cantidad,
      alcance: categoria.siempre ? 'En todos' : 'Si se elige',
      orden: categoria.orden,
      estado: categoria.activa ? 'Activa' : 'Inactiva',
      claseEstado: categoria.activa ? 'badge-success' : 'badge-ghost',
      href: `/categorias/${categoria.id}`,
    })
  }

  return filas
}

export function CategoriasPage({ categorias }: { categorias: CategoriaExamenVista[] }) {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6" aria-labelledby="categorias-heading">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <section className="max-w-3xl">
          <h2 id="categorias-heading" className="text-xl font-bold">
            Categorías
          </h2>
          <p className="mt-2 text-sm leading-relaxed opacity-70">
            Cada categoría dice cuántas preguntas entran en el examen. Si hay más en el banco, se sortean. Las preguntas
            clave de esa categoría entran siempre.
          </p>
        </section>
        <Link className="btn btn-primary" href="/categorias/nueva">
          Nueva categoría
        </Link>
      </header>

      {categorias.length === 0 ? (
        <p>Todavía no hay categorías.</p>
      ) : (
        <article className="card card-border bg-base-100">
          <section className="card-body">
            <TablaCategorias filas={filasDe(categorias)} />
          </section>
        </article>
      )}
    </section>
  )
}

export function EditorCategoriaPage({ categoria }: { categoria?: CategoriaExamenVista }) {
  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-6" aria-labelledby="editor-categoria-heading">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="editor-categoria-heading" className="text-xl font-bold">
          {categoria ? 'Editar categoría' : 'Nueva categoría'}
        </h2>
        <Link className="btn btn-ghost" href="/categorias">
          Volver
        </Link>
      </header>
      <article className="card card-border bg-base-100">
        <section className="card-body">
          <FormularioCategoria key={categoria?.id ?? 'nueva'} categoria={categoria} />
        </section>
      </article>
    </section>
  )
}
