import { sesionActual } from '@/web/libs/payload/sesion'
import { Navbar } from '@/web/ui/molecules/navbar'
import { IconBuildingCommunity } from '@tabler/icons-react'
import { redirect, RedirectType } from 'next/navigation'
import type { PropsWithChildren } from 'react'

export default async function ProtectedLayout({ children }: PropsWithChildren) {
  const auth = await sesionActual()

  if (auth.user?.collection === 'dev') {
    redirect('/admin', RedirectType.replace)
  }

  if (auth.user?.collection !== 'usuario') {
    redirect('/login', RedirectType.replace)
  }

  return (
    <section className="drawer drawer-open">
      <a href="#main-content" className="btn btn-primary absolute -top-12 left-4 z-50 focus:top-4">
        Saltar al contenido principal
      </a>
      <input id="protected-drawer" type="checkbox" className="drawer-toggle" />

      <main id="main-content" className="drawer-content flex flex-col" tabIndex={-1}>
        <article className="flex-1 p-8">{children}</article>
      </main>

      <aside className="drawer-side">
        <label htmlFor="protected-drawer" aria-label="Cerrar sidebar" className="drawer-overlay" />
        <section className="menu bg-neutral text-neutral-content flex min-h-full w-60 flex-col p-0">
          <header className="border-b border-white/15 p-6 text-center">
            <IconBuildingCommunity size={32} className="mx-auto mb-1" />
            <p className="text-xs font-bold tracking-wider uppercase">Licencias</p>
            <p className="mt-1 text-[11px] opacity-80">San Benito · Entre Ríos</p>
          </header>

          <Navbar />
        </section>
      </aside>
    </section>
  )
}
