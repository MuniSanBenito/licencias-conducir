import type { Metadata } from 'next'
import { EditorCategoriaPage } from '@/web/ui/templates/categorias-page'

export const metadata: Metadata = {
  title: 'Nueva categoría',
}

export default function Page() {
  return <EditorCategoriaPage />
}
