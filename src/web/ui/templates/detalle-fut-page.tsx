import Link from 'next/link'
import { AccesoExamen } from '../organisms/acceso-examen'
import { AgregarCategoriaFaltante } from '../organisms/agregar-categoria-faltante'
import { EditarCategoriasExamen } from '../organisms/editar-categorias-examen'
import { ListaExamenes } from '../organisms/lista-examenes'
import {
  MENSAJE_CATEGORIAS_BLOQUEADAS,
  MENSAJE_SIN_EXAMEN_UNICO,
  puedeEditarCategorias,
  TIPO_EXAMEN_UNICO,
  categoriasElegibles,
  etiquetasCategorias,
  nombresDeCategorias,
  type CategoriaCatalogo,
} from '@/exams/reglas'
import type { ExamenVista, FutVista } from '@/exams/tipos'

function examenUnico(examenes: readonly ExamenVista[]) {
  for (const examen of examenes) {
    if (examen.tipo === TIPO_EXAMEN_UNICO) {
      return examen
    }
  }

  return null
}

function motivoCategorias(fut: FutVista) {
  const unico = examenUnico(fut.examenes)

  if (!unico) {
    if (fut.examenes.length > 0) {
      return MENSAJE_SIN_EXAMEN_UNICO
    }

    return null
  }

  if (!puedeEditarCategorias(unico.estado)) {
    return MENSAJE_CATEGORIAS_BLOQUEADAS
  }

  return null
}

export function DetalleFutPage({ fut, catalogo }: { fut: FutVista; catalogo: CategoriaCatalogo[] }) {
  const unico = examenUnico(fut.examenes)
  const motivo = motivoCategorias(fut)
  const nombres = nombresDeCategorias(catalogo)
  const elegibles = categoriasElegibles(catalogo)

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6" aria-labelledby="detalle-fut-heading">
      <header className="flex items-end justify-between gap-4">
        <section>
          <p className="text-sm opacity-70">FUT</p>
          <h2 id="detalle-fut-heading" className="text-2xl font-bold">
            {fut.fut}
          </h2>
          <p>
            {fut.apellido}, {fut.nombre} · {etiquetasCategorias(fut.categorias, nombres)}
          </p>
        </section>
        <Link className="btn btn-ghost" href="/escritorio">
          Otro FUT
        </Link>
      </header>

      {unico ? (
        <AccesoExamen
          key={`${unico.abierto}-${unico.estado}`}
          fut={fut.fut}
          abierto={unico.abierto}
          estado={unico.estado}
        />
      ) : null}

      <EditarCategoriasExamen
        key={fut.categorias.join('-')}
        fut={fut.fut}
        categorias={fut.categorias}
        motivo={motivo}
        hayExamen={fut.examenes.length > 0}
        catalogo={catalogo}
      />

      {unico && !puedeEditarCategorias(unico.estado) ? (
        <AgregarCategoriaFaltante
          key={fut.categorias.join('-')}
          fut={fut.fut}
          categorias={fut.categorias}
          elegibles={elegibles}
        />
      ) : null}

      <ListaExamenes
        fut={fut.fut}
        examenes={fut.examenes}
        categorias={fut.categorias}
        catalogo={catalogo}
        nombres={nombres}
      />
    </section>
  )
}
