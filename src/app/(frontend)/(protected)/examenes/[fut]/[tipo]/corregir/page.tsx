import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { listarCategoriasCon } from '@/exams/categorias-examen'
import { obtenerExamenParaCorregir } from '@/exams/consultas'
import { esSlugCategoria, etiquetaTipo, nombresDeCategorias, normalizarFut } from '@/exams/reglas'
import { basePayload } from '@/web/libs/payload/server'
import { CorregirExamenPage } from '@/web/ui/templates/corregir-examen-page'

type CorregirExamenProps = {
  params: Promise<{ fut: string; tipo: string }>
}

export async function generateMetadata({ params }: CorregirExamenProps): Promise<Metadata> {
  const { tipo } = await params

  if (!esSlugCategoria(tipo)) {
    return { title: 'Corregir examen' }
  }

  const catalogo = await listarCategoriasCon(basePayload)

  return { title: `Corregir ${etiquetaTipo(tipo, nombresDeCategorias(catalogo))}` }
}

export default async function Page({ params }: CorregirExamenProps) {
  const { fut: futParam, tipo } = await params

  if (!esSlugCategoria(tipo)) {
    notFound()
  }

  const catalogo = await listarCategoriasCon(basePayload)
  const examen = await obtenerExamenParaCorregir(normalizarFut(futParam), tipo)

  if (!examen) {
    notFound()
  }

  return <CorregirExamenPage examen={examen} catalogo={catalogo} />
}
