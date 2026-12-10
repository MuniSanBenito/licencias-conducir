import type { Metadata } from 'next'
import { listarCategoriasCon } from '@/exams/categorias-examen'
import { basePayload } from '@/web/libs/payload/server'
import { CategoriasPage } from '@/web/ui/templates/categorias-page'

export const metadata: Metadata = {
  title: 'Categorías',
}

export default async function Page() {
  const categorias = await listarCategoriasCon(basePayload)

  return <CategoriasPage categorias={categorias} />
}
