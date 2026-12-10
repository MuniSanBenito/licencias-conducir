import { etiquetaExamen, MENSAJE_EXAMEN_CERRADO, puedeRendirExamen } from '@/exams/reglas'
import type { ExamenVisible } from '@/exams/tipos'
import Link from 'next/link'
import { twJoin } from 'tailwind-merge'
import { RendirExamenForm } from '../organisms/rendir-examen-form'

function ExamenCerrado({ recargarHref }: { recargarHref: string }) {
  return (
    <article className="card card-border bg-base-100">
      <section className="card-body gap-4">
        <p className="badge badge-warning w-fit">Cerrado</p>
        <h3 className="text-xl font-bold">Ahora no se puede rendir</h3>
        <p className="max-w-2xl leading-relaxed">{MENSAJE_EXAMEN_CERRADO}</p>
        <a className="btn btn-outline w-fit" href={recargarHref}>
          Recargar
        </a>
      </section>
    </article>
  )
}

function ResultadoEnvio({ examen }: { examen: ExamenVisible }) {
  if (examen.estado === 'enviado') {
    return (
      <article className="card card-border bg-base-100">
        <section className="card-body gap-3">
          <p className="badge badge-info w-fit">Enviado</p>
          <h3 className="text-xl font-bold">El examen ya está en corrección</h3>
          <p className="max-w-2xl leading-relaxed">
            El evaluador revisa las respuestas y define si está aprobado.
          </p>
        </section>
      </article>
    )
  }

  const aprobado = examen.aprobado

  return (
    <article className="card card-border bg-base-100">
      <section className="card-body gap-3">
        <p className={twJoin('badge w-fit', aprobado ? 'badge-success' : 'badge-error')}>
          {aprobado ? 'Aprobado' : 'Desaprobado'}
        </p>
        <h3 className="text-xl font-bold">{aprobado ? 'Aprobaste el examen.' : 'No aprobaste el examen.'}</h3>
      </section>
    </article>
  )
}

export function RendirExamenPage({
  examen,
  volverHref,
  recargarHref,
  nombres,
}: {
  examen: ExamenVisible
  volverHref: string
  recargarHref?: string
  nombres?: Readonly<Record<string, string>>
}) {
  return (
    <section className="flex flex-col gap-8" aria-labelledby="rendir-heading">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <section className="flex max-w-3xl flex-col gap-3">
          <p className="badge badge-neutral badge-outline w-fit">FUT {examen.fut}</p>
          <h2 id="rendir-heading" className="text-3xl font-bold">
            {etiquetaExamen(examen.tipo, nombres)}
          </h2>
          {puedeRendirExamen(examen.estado, examen.abierto) ? (
            <p className="text-base leading-relaxed">
              Marcá una sola opción por pregunta. Si dice que marques todas, puede haber más de una correcta. Si
              alguna queda sin responder, vas a ver cuáles faltan antes de poder enviarlo.
            </p>
          ) : null}
        </section>
        <Link className="btn btn-ghost" href={volverHref}>
          Volver
        </Link>
      </header>

      {puedeRendirExamen(examen.estado, examen.abierto) ? (
        <RendirExamenForm
          fut={examen.fut}
          tipo={examen.tipo}
          examenId={examen.id}
          preguntas={examen.preguntas}
          nombres={nombres}
        />
      ) : examen.estado === 'pendiente' ? (
        <ExamenCerrado recargarHref={recargarHref ?? `/rendir/${encodeURIComponent(examen.fut)}`} />
      ) : (
        <ResultadoEnvio examen={examen} />
      )}
    </section>
  )
}
