import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { listarCategoriasCon } from '@/exams/categorias-examen'
import { obtenerPreguntaBanco } from '@/exams/consultas'
import { basePayload } from '@/web/libs/payload/server'
import { EditorPreguntaPage } from '@/web/ui/templates/preguntas-page'

type EditarPreguntaProps = {
  params: Promise<{ id: string }>
}

export const metadata: Metadata = {
  title: 'Editar pregunta',
}

export default async function Page({ params }: EditarPreguntaProps) {
  const { id } = await params
  const pregunta = await obtenerPreguntaBanco(id)
  const categorias = await listarCategoriasCon(basePayload)

  if (!pregunta) {
    notFound()
  }

  return <EditorPreguntaPage pregunta={pregunta} categorias={categorias} />
}
