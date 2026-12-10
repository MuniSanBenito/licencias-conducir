import type { Metadata } from 'next'
import { listarCategoriasCon } from '@/exams/categorias-examen'
import { listarPreguntasBanco } from '@/exams/consultas'
import { basePayload } from '@/web/libs/payload/server'
import { PreguntasPage } from '@/web/ui/templates/preguntas-page'

export const metadata: Metadata = {
  title: 'Preguntas',
}

export default async function Page() {
  const preguntas = await listarPreguntasBanco()
  const categorias = await listarCategoriasCon(basePayload)

  return <PreguntasPage preguntas={preguntas} categorias={categorias} />
}
