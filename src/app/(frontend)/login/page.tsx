import { sesionActual } from '@/web/libs/payload/sesion'
import { LoginPage } from '@/web/ui/templates/login-page'
import type { Metadata } from 'next'
import { redirect, RedirectType } from 'next/navigation'

export const metadata: Metadata = {
  title: 'Iniciar sesión — Gestión de Licencias',
  description:
    'Accedé al sistema de gestión de licencias de conducir. Ingresá tus credenciales para continuar.',
}

export default async function Page() {
  const auth = await sesionActual()

  if (auth.user?.collection === 'dev') {
    redirect('/admin', RedirectType.replace)
  }

  if (auth.user?.collection === 'usuario') {
    redirect('/escritorio', RedirectType.replace)
  }

  return <LoginPage />
}
