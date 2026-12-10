import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { aCategoriaExamen } from '@/exams/categorias-examen'
import { basePayload } from '@/web/libs/payload/server'
import { EditorCategoriaPage } from '@/web/ui/templates/categorias-page'

type EditarCategoriaProps = {
  params: Promise<{ id: string }>
}

export const metadata: Metadata = {
  title: 'Editar categoría',
}

export default async function Page({ params }: EditarCategoriaProps) {
  const { id } = await params

  try {
    const doc = await basePayload.findByID({
      collection: 'categoria-examen',
      id,
      depth: 0,
      overrideAccess: true,
    })
    const categoria = aCategoriaExamen(doc)

    if (!categoria) {
      notFound()
    }

    return <EditorCategoriaPage categoria={categoria} />
  } catch {
    notFound()
  }
}
