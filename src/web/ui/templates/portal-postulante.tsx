import { Icon } from '@/payload/brand/icon'
import { IconLogin } from '@tabler/icons-react'
import Link from 'next/link'
import type { PropsWithChildren } from 'react'
import { twJoin } from 'tailwind-merge'

type PortalPostulanteProps = PropsWithChildren<{
  amplio?: boolean
}>

export function PortalPostulante({ children, amplio = false }: PortalPostulanteProps) {
  const ancho = amplio ? 'max-w-6xl' : 'max-w-3xl lg:max-w-4xl'

  return (
    <main className="bg-base-200 min-h-screen">
      <header className="bg-neutral text-neutral-content">
        <section className={twJoin('mx-auto flex w-full items-center justify-between gap-4 px-6 py-4 lg:px-8', ancho)}>
          <section className="flex items-center gap-3">
            <Icon size={40} alt="" />
            <p className="font-bold">Licencias San Benito</p>
          </section>
          {/* /escritorio rebota a /login si no hay sesión de evaluador (layout protegido). */}
          <Link className="btn btn-primary" href="/escritorio">
            <IconLogin size={20} aria-hidden="true" />
            Ingreso evaluador
          </Link>
        </section>
      </header>
      <section className={twJoin('mx-auto flex w-full flex-col gap-8 px-6 py-8 lg:px-8 lg:py-10', ancho)}>{children}</section>
    </main>
  )
}
