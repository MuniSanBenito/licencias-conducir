import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { listarCategoriasCon } from '@/exams/categorias-examen'
import { buscarFut } from '@/exams/consultas'
import { normalizarFut } from '@/exams/reglas'
import { basePayload } from '@/web/libs/payload/server'
import { DetalleFutPage } from '@/web/ui/templates/detalle-fut-page'

type DetalleExamenesProps = {
  params: Promise<{ fut: string }>
}

export async function generateMetadata({ params }: DetalleExamenesProps): Promise<Metadata> {
  const { fut } = await params

  return { title: `FUT ${normalizarFut(fut)}` }
}

export default async function Page({ params }: DetalleExamenesProps) {
  const { fut: futParam } = await params
  const fut = await buscarFut(normalizarFut(futParam))

  if (!fut) {
    notFound()
  }

  const catalogo = await listarCategoriasCon(basePayload)

  return <DetalleFutPage fut={fut} catalogo={catalogo} />
}
