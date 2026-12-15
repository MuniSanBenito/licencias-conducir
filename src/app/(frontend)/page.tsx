import type { Metadata } from 'next'
import { listarCategoriasCon } from '@/exams/categorias-examen'
import { categoriasElegibles } from '@/exams/reglas'
import { estadoTablet } from '@/exams/sesion-examen'
import { basePayload } from '@/web/libs/payload/server'
import { CodigoTabletForm } from '@/web/ui/organisms/codigo-tablet-form'
import { IdentificarPostulanteForm } from '@/web/ui/organisms/identificar-postulante-form'
import { PortalPostulante } from '@/web/ui/templates/portal-postulante'

export const metadata: Metadata = {
  title: 'Examen teórico',
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ enviado?: string }>
}) {
  const { enviado } = await searchParams
  const estado = await estadoTablet()
  const catalogo = estado.habilitada ? await listarCategoriasCon(basePayload) : []

  return (
    <PortalPostulante>
      {enviado === '1' ? (
        <p role="status" className="alert alert-success">
          Examen enviado. Esta tablet sigue habilitada para el siguiente.
        </p>
      ) : null}
      {estado.habilitada ? (
        <IdentificarPostulanteForm elegibles={categoriasElegibles(catalogo)} nombrePuesto={estado.nombre} />
      ) : (
        <CodigoTabletForm />
      )}
    </PortalPostulante>
  )
}
