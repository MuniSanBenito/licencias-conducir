import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { listarCategoriasCon } from '@/exams/categorias-examen'
import { obtenerExamen } from '@/exams/consultas'
import { esSlugCategoria, etiquetaTipo, nombresDeCategorias, normalizarFut } from '@/exams/reglas'
import { basePayload } from '@/web/libs/payload/server'
import { RendirExamenPage } from '@/web/ui/templates/rendir-examen-page'

type RendirExamenProps = {
  params: Promise<{ fut: string; tipo: string }>
}

export async function generateMetadata({ params }: RendirExamenProps): Promise<Metadata> {
  const { tipo } = await params

  if (!esSlugCategoria(tipo)) {
    return { title: 'Examen' }
  }

  const catalogo = await listarCategoriasCon(basePayload)

  return { title: `Examen ${etiquetaTipo(tipo, nombresDeCategorias(catalogo))}` }
}

export default async function Page({ params }: RendirExamenProps) {
  const { fut: futParam, tipo } = await params

  if (!esSlugCategoria(tipo)) {
    notFound()
  }

  const catalogo = await listarCategoriasCon(basePayload)
  const examen = await obtenerExamen(normalizarFut(futParam), tipo)

  if (!examen) {
    notFound()
  }

  return (
    <RendirExamenPage
      examen={examen}
      volverHref={`/examenes/${encodeURIComponent(examen.fut)}`}
      recargarHref={`/examenes/${encodeURIComponent(examen.fut)}/${examen.tipo}`}
      nombres={nombresDeCategorias(catalogo)}
    />
  )
}
