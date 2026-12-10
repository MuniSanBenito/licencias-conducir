import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { listarCategoriasCon } from '@/exams/categorias-examen'
import { buscarFut, obtenerExamenUnificado } from '@/exams/consultas'
import { normalizarFut, puedeEditarCategorias, TIPO_EXAMEN_UNICO } from '@/exams/reglas'
import { basePayload } from '@/web/libs/payload/server'
import { CorregirExamenPage } from '@/web/ui/templates/corregir-examen-page'

type CorregirExamenUnicoProps = {
  params: Promise<{ fut: string }>
}

export const metadata: Metadata = {
  title: 'Corregir examen',
}

export default async function Page({ params }: CorregirExamenUnicoProps) {
  const { fut: futParam } = await params
  const codigo = normalizarFut(futParam)
  const examen = await obtenerExamenUnificado(codigo)

  if (!examen) {
    notFound()
  }

  const tramite = await buscarFut(codigo)
  const unico = tramite?.examenes.find((item) => item.tipo === TIPO_EXAMEN_UNICO)
  const categorias =
    tramite && unico && !puedeEditarCategorias(unico.estado) ? tramite.categorias : null

  const catalogo = await listarCategoriasCon(basePayload)

  return <CorregirExamenPage examen={examen} categorias={categorias} catalogo={catalogo} />
}
