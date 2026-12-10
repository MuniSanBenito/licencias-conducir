import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { hayExamenComplementario } from '@/exams/categoria-faltante'
import { listarCategoriasCon } from '@/exams/categorias-examen'
import { buscarFut, obtenerExamen } from '@/exams/consultas'
import { nombresDeCategorias, normalizarFut, TIPO_EXAMEN_UNICO } from '@/exams/reglas'
import { basePayload } from '@/web/libs/payload/server'
import { leerFutPostulante } from '@/exams/sesion-postulante'
import { ExamenesPostulantePage } from '@/web/ui/templates/examenes-postulante-page'
import { PortalPostulante } from '@/web/ui/templates/portal-postulante'
import { RendirExamenPage } from '@/web/ui/templates/rendir-examen-page'

type ExamenesPostulanteProps = {
  params: Promise<{ fut: string }>
}

export const metadata: Metadata = {
  title: 'Tu examen',
}

export default async function Page({ params }: ExamenesPostulanteProps) {
  const { fut: futParam } = await params
  const fut = normalizarFut(futParam)
  const sesion = await leerFutPostulante()

  if (sesion !== fut) {
    redirect('/')
  }

  const tramite = await buscarFut(fut)

  if (!tramite) {
    redirect('/')
  }

  const catalogo = await listarCategoriasCon(basePayload)
  const unico = tramite.examenes.find((examen) => examen.tipo === TIPO_EXAMEN_UNICO)

  if (!unico || hayExamenComplementario(tramite.examenes)) {
    return <ExamenesPostulantePage fut={tramite} catalogo={catalogo} />
  }

  const examen = await obtenerExamen(fut, TIPO_EXAMEN_UNICO)

  if (!examen) {
    return <ExamenesPostulantePage fut={tramite} catalogo={catalogo} />
  }

  return (
    <PortalPostulante amplio>
      <RendirExamenPage examen={examen} volverHref="/" nombres={nombresDeCategorias(catalogo)} />
    </PortalPostulante>
  )
}
