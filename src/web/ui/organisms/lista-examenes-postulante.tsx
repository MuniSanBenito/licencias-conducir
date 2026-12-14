import {
  categoriasQueFaltanRendir,
  hayExamenComplementario,
  ordenarExamenesPorTipo,
  textoFaltaRendir,
} from '@/exams/categoria-faltante'
import { categoriasDelTramite, etiquetasTipos } from '@/exams/presentados'
import {
  etiquetaExamen,
  MENSAJE_EXAMEN_CERRADO,
  TIPO_EXAMEN_UNICO,
  type CategoriaCatalogo,
} from '@/exams/reglas'
import type { ExamenVista } from '@/exams/tipos'
import Link from 'next/link'
import { twJoin } from 'tailwind-merge'

function textoResultado(examen: ExamenVista, nombres?: Readonly<Record<string, string>>) {
  const etiqueta = etiquetaExamen(examen.tipo, nombres)

  if (examen.estado === 'enviado') {
    return `${etiqueta} enviado. El evaluador corrige las respuestas y define si está aprobado.`
  }

  return examen.aprobado ? `${etiqueta}: Aprobado.` : `${etiqueta}: Desaprobado.`
}

function textoEntrada(examen: ExamenVista, nombres?: Readonly<Record<string, string>>) {
  const etiqueta = etiquetaExamen(examen.tipo, nombres)

  if (examen.estado !== 'pendiente' || examen.fase === 'preparado' || examen.fase === 'pausado') {
    return null
  }

  if (examen.fase === 'habilitado') {
    return `Comenzar ${etiqueta}`
  }

  if (examen.fase === 'en_curso' || examen.abierto) {
    return `Rendir ${etiqueta}`
  }

  return null
}

function claseResultado(examen: ExamenVista) {
  if (examen.estado === 'enviado') {
    return 'alert-info'
  }

  return examen.aprobado ? 'alert-success' : 'alert-error'
}

export function ListaExamenesPostulante({
  fut,
  examenes,
  categorias,
  catalogo,
  nombres,
}: {
  fut: string
  examenes: ExamenVista[]
  categorias: string[]
  catalogo?: CategoriaCatalogo[]
  nombres?: Readonly<Record<string, string>>
}) {
  if (examenes.length === 0) {
    return <p>Este FUT todavía no tiene exámenes para rendir.</p>
  }

  const ordenados = ordenarExamenesPorTipo(examenes)
  const adentro = catalogo
    ? categoriasDelTramite(examenes, categorias, catalogo)
    : categoriasDelTramite(examenes, categorias)
  const presentados = ordenados.filter((examen) => examen.estado !== 'pendiente')
  const pendientes = ordenados.filter((examen) => textoEntrada(examen, nombres))
  const cerrados = ordenados.filter((examen) => examen.estado === 'pendiente' && !textoEntrada(examen, nombres))
  const faltantes = hayExamenComplementario(examenes) ? categoriasQueFaltanRendir(examenes) : []

  return (
    <article className="card card-border bg-base-100">
      <section className="card-body gap-4">
        <header>
          <h2 className="text-lg font-bold">Examen</h2>
          <p className="mt-2">Categorías: {etiquetasTipos(adentro, nombres)}</p>
        </header>
        {presentados.map((examen) => (
          <article key={examen.id} className={twJoin('alert', claseResultado(examen))} role="status">
            <p>{textoResultado(examen, nombres)}</p>
          </article>
        ))}
        {faltantes.length > 0 ? (
          <article className="alert alert-warning" role="status">
            <p>{textoFaltaRendir(faltantes, nombres)}</p>
          </article>
        ) : null}
        {cerrados.length > 0 && pendientes.length === 0 ? (
          <article className="alert alert-warning" role="status">
            <p>{MENSAJE_EXAMEN_CERRADO}</p>
          </article>
        ) : null}
        {pendientes.map((examen) => (
          <Link
            key={examen.id}
            className="btn btn-primary w-fit"
            href={
              examen.tipo === TIPO_EXAMEN_UNICO
                ? `/rendir/${encodeURIComponent(fut)}`
                : `/rendir/${encodeURIComponent(fut)}/${examen.tipo}`
            }
          >
            {textoEntrada(examen, nombres)}
          </Link>
        ))}
      </section>
    </article>
  )
}
