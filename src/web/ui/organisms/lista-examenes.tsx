import { ordenarExamenesPorTipo } from '@/exams/categoria-faltante'
import { esExamenPresentado, etiquetasTipos, hrefCorregirExamen, categoriasDelTramite } from '@/exams/presentados'
import { etiquetaExamen, TIPO_EXAMEN_UNICO, type CategoriaCatalogo } from '@/exams/reglas'
import type { ExamenVista } from '@/exams/tipos'
import Link from 'next/link'
import { twJoin } from 'tailwind-merge'

export function textoEstado(examen: Pick<ExamenVista, 'estado' | 'aprobado'>) {
  if (examen.estado === 'pendiente') {
    return 'Pendiente'
  }

  if (examen.estado === 'enviado') {
    return 'Enviado'
  }

  return examen.aprobado ? 'Aprobado' : 'Desaprobado'
}

export function claseEstado(examen: Pick<ExamenVista, 'estado' | 'aprobado'>) {
  if (examen.estado === 'pendiente') {
    return 'badge-warning'
  }

  if (examen.estado === 'enviado') {
    return 'badge-info'
  }

  return examen.aprobado ? 'badge-success' : 'badge-error'
}

function textoAccion(examen: ExamenVista, nombres?: Readonly<Record<string, string>>) {
  const presentado = esExamenPresentado(examen.estado)

  if (examen.tipo === TIPO_EXAMEN_UNICO) {
    return presentado ? 'Corregir' : 'Ver examen'
  }

  const etiqueta = etiquetaExamen(examen.tipo, nombres)

  return presentado ? `Corregir ${etiqueta}` : `Ver ${etiqueta}`
}

export function ListaExamenes({
  fut,
  examenes,
  categorias,
  catalogo,
  nombres,
}: {
  fut: string
  examenes: ExamenVista[]
  categorias: Parameters<typeof categoriasDelTramite>[1]
  catalogo?: CategoriaCatalogo[]
  nombres?: Readonly<Record<string, string>>
}) {
  if (examenes.length === 0) {
    return <p>Este FUT todavía no tiene exámenes generados.</p>
  }

  const ordenados = ordenarExamenesPorTipo(examenes)
  const adentro = catalogo
    ? categoriasDelTramite(examenes, categorias, catalogo)
    : categoriasDelTramite(examenes, categorias)
  const unSoloExamen = ordenados.length === 1

  return (
    <section className="flex flex-col gap-4" aria-label="Exámenes del trámite">
      {ordenados.map((examen) => {
        const presentado = esExamenPresentado(examen.estado)
        const cerrado = !examen.abierto && !presentado

        return (
          <article key={examen.id} className="card card-border bg-base-100">
            <section className="card-body flex-row items-center justify-between gap-4">
              <header>
                <h3 className="text-lg font-bold">{etiquetaExamen(examen.tipo, nombres)}</h3>
                {unSoloExamen ? <p className="mt-2">Categorías: {etiquetasTipos(adentro, nombres)}</p> : null}
              </header>
              <section className="flex items-center gap-3">
                {examen.numeroTeorico !== null ? (
                  <p className="badge badge-neutral">N° {examen.numeroTeorico}</p>
                ) : null}
                <p className={twJoin('badge', cerrado ? 'badge-ghost' : claseEstado(examen))}>
                  {cerrado ? 'Cerrado' : textoEstado(examen)}
                </p>
                <Link
                  className={twJoin('btn', presentado ? 'btn-primary' : 'btn-outline')}
                  href={hrefCorregirExamen(fut, examen.tipo)}
                >
                  {textoAccion(examen, nombres)}
                </Link>
              </section>
            </section>
          </article>
        )
      })}
    </section>
  )
}
