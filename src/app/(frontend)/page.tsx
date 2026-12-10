import type { Metadata } from 'next'
import { listarCategoriasCon } from '@/exams/categorias-examen'
import { categoriasElegibles } from '@/exams/reglas'
import { basePayload } from '@/web/libs/payload/server'
import { IdentificarPostulantePage } from '@/web/ui/templates/identificar-postulante-page'

export const metadata: Metadata = {
  title: 'Examen teórico',
}

export default async function Page() {
  const catalogo = await listarCategoriasCon(basePayload)

  return <IdentificarPostulantePage elegibles={categoriasElegibles(catalogo)} />
}
