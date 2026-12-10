import { hrefPaginaEscritorio, paginasVisibles } from '@/exams/presentados'
import Link from 'next/link'
import { twJoin } from 'tailwind-merge'

export function PaginadorExamenes({
  pagina,
  totalPaginas,
  fut,
}: {
  pagina: number
  totalPaginas: number
  fut: string
}) {
  const paginas = paginasVisibles(pagina, totalPaginas)

  if (paginas.length === 0) {
    return null
  }

  return (
    <nav className="flex flex-wrap items-center gap-3" aria-label="Páginas de exámenes presentados">
      {pagina > 1 ? (
        <Link className="btn" href={hrefPaginaEscritorio(pagina - 1, fut)}>
          Anterior
        </Link>
      ) : (
        <span className="btn btn-disabled" aria-disabled="true">
          Anterior
        </span>
      )}
      <section className="tabs tabs-box" aria-label="Número de página">
        {paginas.map((numero) => (
          <Link
            key={numero}
            className={twJoin('tab', numero === pagina && 'tab-active')}
            href={hrefPaginaEscritorio(numero, fut)}
            aria-current={numero === pagina ? 'page' : undefined}
          >
            {numero}
          </Link>
        ))}
      </section>
      {pagina < totalPaginas ? (
        <Link className="btn" href={hrefPaginaEscritorio(pagina + 1, fut)}>
          Siguiente
        </Link>
      ) : (
        <span className="btn btn-disabled" aria-disabled="true">
          Siguiente
        </span>
      )}
    </nav>
  )
}
