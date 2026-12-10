import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { listarCategoriasCon } from '@/exams/categorias-examen'
import { obtenerExamen } from '@/exams/consultas'
import { esSlugCategoria, etiquetaTipo, nombresDeCategorias, normalizarFut } from '@/exams/reglas'
import { basePayload } from '@/web/libs/payload/server'
import { leerFutPostulante } from '@/exams/sesion-postulante'
import { PortalPostulante } from '@/web/ui/templates/portal-postulante'
import { RendirExamenPage } from '@/web/ui/templates/rendir-examen-page'

type RendirPublicoProps = {
  params: Promise<{ fut: string; tipo: string }>
}

export async function generateMetadata({ params }: RendirPublicoProps): Promise<Metadata> {
  const { tipo } = await params

  if (!esSlugCategoria(tipo)) {
    return { title: 'Examen' }
  }

  const catalogo = await listarCategoriasCon(basePayload)

  return { title: `Examen ${etiquetaTipo(tipo, nombresDeCategorias(catalogo))}` }
}

export default async function Page({ params }: RendirPublicoProps) {
  const { fut: futParam, tipo } = await params
  const fut = normalizarFut(futParam)
  const sesion = await leerFutPostulante()

  if (!esSlugCategoria(tipo)) {
    redirect('/')
  }

  if (sesion !== fut) {
    redirect('/')
  }

  const catalogo = await listarCategoriasCon(basePayload)
  const examen = await obtenerExamen(fut, tipo)

  if (!examen) {
    notFound()
  }

  return (
    <PortalPostulante amplio>
      <RendirExamenPage
        examen={examen}
        volverHref={`/rendir/${encodeURIComponent(examen.fut)}`}
        recargarHref={`/rendir/${encodeURIComponent(examen.fut)}/${examen.tipo}`}
        nombres={nombresDeCategorias(catalogo)}
      />
    </PortalPostulante>
  )
}
