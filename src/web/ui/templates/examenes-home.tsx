import type { ExamenPresentado } from '@/exams/tipos'
import { etiquetasTipos, formatearFechaPresentacion } from '@/exams/presentados'
import { twJoin } from 'tailwind-merge'
import { AltaFutForm } from '../organisms/alta-fut-form'
import { BuscarFutForm } from '../organisms/buscar-fut-form'
import { claseEstado, textoEstado } from '../organisms/lista-examenes'
import { TablaExamenesPresentados } from '../organisms/tabla-examenes-presentados'
import { PaginadorExamenes } from '../molecules/paginador-examenes'

export function ExamenesHome({
  futBuscado,
  presentados,
  pagina,
  totalPaginas,
  elegibles,
  nombres,
}: {
  futBuscado: string
  presentados: ExamenPresentado[]
  pagina: number
  totalPaginas: number
  elegibles: { slug: string; nombre: string }[]
  nombres: Readonly<Record<string, string>>
}) {
  const filas = presentados.map((examen) => ({
    id: examen.id,
    fut: examen.fut,
    apellido: examen.apellido,
    nombre: examen.nombre,
    categorias: etiquetasTipos(examen.categorias, nombres),
    estado: examen.mixto ? 'Corregido' : textoEstado(examen),
    claseEstado: examen.mixto ? 'badge-ghost' : claseEstado(examen),
    presentado: formatearFechaPresentacion(examen.presentadoEn),
    href: examen.href,
  }))

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-8" aria-labelledby="examenes-heading">
      <header>
        <h2 id="examenes-heading" className="text-xl font-bold">
          Exámenes teóricos
        </h2>
        <p className="mt-2 text-sm opacity-70">
          El FUT es el identificador del trámite. Corregir abre el examen presentado y, si faltó una categoría, se agrega ahí. Ver trámite muestra los exámenes de ese FUT.
        </p>
      </header>

      <section className={twJoin(futBuscado ? 'grid items-start gap-8 xl:grid-cols-2' : 'max-w-xl')}>
        <article className="card card-border bg-base-100">
          <section className="card-body">
            <h3 className="text-lg font-semibold">Buscar trámite</h3>
            <BuscarFutForm futInicial={futBuscado} />
          </section>
        </article>

        {futBuscado && (
          <article className="card card-border bg-base-100">
            <section className="card-body">
              <h3 className="text-lg font-semibold">No existe {futBuscado}</h3>
              <p className="text-sm opacity-70">
                Cargá los datos y las categorías. Se genera un solo examen. De cada categoría entran la cantidad configurada, y las preguntas clave entran siempre.
              </p>
              <AltaFutForm futInicial={futBuscado} elegibles={elegibles} />
            </section>
          </article>
        )}
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="presentados-heading">
        <header>
          <h3 id="presentados-heading" className="text-lg font-semibold">
            Exámenes presentados
          </h3>
          <p className="text-sm opacity-70">Del más nuevo al más viejo. Cada pestaña trae una página.</p>
        </header>
        {filas.length === 0 ? (
          <p>Todavía no hay exámenes presentados.</p>
        ) : (
          <article className="card card-border bg-base-100">
            <section className="card-body">
              <TablaExamenesPresentados filas={filas} />
            </section>
          </article>
        )}
        <PaginadorExamenes pagina={pagina} totalPaginas={totalPaginas} fut={futBuscado} />
      </section>
    </section>
  )
}
