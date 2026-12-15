import type { ExamenPresentado, SesionExamen } from '@/exams/tipos'
import { etiquetasTipos, formatearFechaPresentacion } from '@/exams/presentados'
import { ETIQUETA_FASE } from '@/exams/reglas'
import { twJoin } from 'tailwind-merge'
import type { PuestoSala } from '@/exams/sesion-examen'
import { AltaFutForm } from '../organisms/alta-fut-form'
import { BuscarFutForm } from '../organisms/buscar-fut-form'
import { PuestosSala } from '../organisms/puestos-sala'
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
  sesiones,
  puestos,
}: {
  futBuscado: string
  presentados: ExamenPresentado[]
  pagina: number
  totalPaginas: number
  elegibles: { slug: string; nombre: string }[]
  nombres: Readonly<Record<string, string>>
  sesiones: SesionExamen[]
  puestos: PuestoSala[]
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
          Generá un código para cada tablet. La persona carga el FUT y empieza el examen. Corregir abre el examen presentado y, si faltó una categoría, se agrega ahí.
        </p>
      </header>

      <PuestosSala puestos={puestos} />

      <section className={twJoin(futBuscado ? 'grid items-start gap-8 xl:grid-cols-2' : 'max-w-xl')}>
        <article className="card card-border bg-base-100">
          <section className="card-body">
            <h3 className="text-lg font-semibold">Buscar FUT</h3>
            <BuscarFutForm futInicial={futBuscado} />
          </section>
        </article>

        {futBuscado && (
          <article className="card card-border bg-base-100">
            <section className="card-body">
              <h3 className="text-lg font-semibold">No existe {futBuscado}</h3>
              <p className="text-sm opacity-70">
                Cargá el DNI, el nombre y las categorías. La persona lo empieza al identificarse en una tablet habilitada.
              </p>
              <AltaFutForm futInicial={futBuscado} elegibles={elegibles} />
            </section>
          </article>
        )}
      </section>

      <section className="flex flex-col gap-4" aria-labelledby="sala-heading">
        <header>
          <h3 id="sala-heading" className="text-lg font-semibold">
            Exámenes en la sala
          </h3>
          <p className="text-sm opacity-70">Preparados, habilitados, en curso y pausados.</p>
        </header>
        {sesiones.length === 0 ? (
          <p>No hay exámenes pendientes.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {sesiones.map((sesion) => (
              <li key={sesion.id}>
                <article className="card card-border bg-base-100">
                  <section className="card-body flex-row flex-wrap items-center justify-between gap-3">
                    <section>
                      <p className="font-semibold">
                        FUT {sesion.fut} · {sesion.apellido}, {sesion.nombre}
                      </p>
                      <p className="text-sm">
                        {ETIQUETA_FASE[sesion.fase]}
                        {sesion.puesto ? ` · ${sesion.puesto}` : ''} · {sesion.respondidas} de {sesion.total}
                        {sesion.dni ? ` · DNI ${sesion.dni}` : ''}
                      </p>
                    </section>
                    <a className="btn btn-outline" href={`/examenes/${encodeURIComponent(sesion.fut)}`}>
                      Abrir examen
                    </a>
                  </section>
                </article>
              </li>
            ))}
          </ul>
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
