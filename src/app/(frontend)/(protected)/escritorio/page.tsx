import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { listarCategoriasCon } from '@/exams/categorias-examen'
import { buscarFut, listarExamenesPresentados, listarSesionesDeExamen } from '@/exams/consultas'
import { hrefPaginaEscritorio, numeroPagina } from '@/exams/presentados'
import { categoriasElegibles, nombresDeCategorias, normalizarFut } from '@/exams/reglas'
import { listarPuestosSala } from '@/exams/sesion-examen'
import { basePayload } from '@/web/libs/payload/server'
import { ExamenesHome } from '@/web/ui/templates/examenes-home'

export const metadata: Metadata = {
  title: 'Exámenes',
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ fut?: string; pagina?: string }>
}) {
  const { fut: futParam, pagina: paginaParam } = await searchParams
  const futBuscado = futParam ? normalizarFut(futParam) : ''

  if (futBuscado) {
    const fut = await buscarFut(futBuscado)

    if (fut) {
      redirect(`/examenes/${fut.fut}`)
    }
  }

  const pagina = numeroPagina(paginaParam)
  const listado = await listarExamenesPresentados(pagina)

  if (listado.totalPaginas > 0 && pagina > listado.totalPaginas) {
    redirect(hrefPaginaEscritorio(listado.totalPaginas, futBuscado))
  }

  const catalogo = await listarCategoriasCon(basePayload)

  return (
    <ExamenesHome
      futBuscado={futBuscado}
      presentados={listado.filas}
      pagina={listado.pagina}
      totalPaginas={listado.totalPaginas}
      elegibles={categoriasElegibles(catalogo)}
      nombres={nombresDeCategorias(catalogo)}
      sesiones={await listarSesionesDeExamen()}
      puestos={await listarPuestosSala()}
    />
  )
}
