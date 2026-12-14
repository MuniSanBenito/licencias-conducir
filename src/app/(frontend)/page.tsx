import type { Metadata } from 'next'
import { estadoTablet } from '@/exams/sesion-examen'
import { EsperaTablet } from '@/web/ui/organisms/espera-tablet'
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

  return (
    <PortalPostulante>
      <EsperaTablet
        nombreInicial={estado.puesto ? estado.nombre : null}
        examenInicial={estado.puesto ? estado.examen : null}
        enviado={enviado === '1'}
      />
    </PortalPostulante>
  )
}
