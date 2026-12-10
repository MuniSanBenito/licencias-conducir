import type { Metadata } from 'next'
import { listarCategoriasCon } from '@/exams/categorias-examen'
import { basePayload } from '@/web/libs/payload/server'
import { EditorPreguntaPage } from '@/web/ui/templates/preguntas-page'

export const metadata: Metadata = {
  title: 'Nueva pregunta',
}

export default async function Page() {
  const categorias = await listarCategoriasCon(basePayload)

  return <EditorPreguntaPage categorias={categorias} />
}
