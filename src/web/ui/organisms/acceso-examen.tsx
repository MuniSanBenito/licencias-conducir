'use client'

import { definirAccesoExamen } from '@/exams/acciones'
import { textoPuedeRendir } from '@/exams/reglas'
import type { EstadoExamen } from '@/exams/tipos'
import { IconLoader2, IconLock, IconLockOpen } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { twJoin } from 'tailwind-merge'

export function AccesoExamen({
  fut,
  abierto,
  estado,
}: {
  fut: string
  abierto: boolean
  estado: EstadoExamen
}) {
  const router = useRouter()
  const [guardando, setGuardando] = useState(false)

  const cambiar = async () => {
    setGuardando(true)
    const result = await definirAccesoExamen(fut, !abierto)
    setGuardando(false)

    if (!result.ok) {
      toast.error(result.error)
      return
    }

    toast.success(result.aviso)
    router.refresh()
  }

  return (
    <article className="card card-border bg-base-100">
      <section className="card-body gap-4">
        <header className="flex flex-row items-center justify-between gap-4">
          <h3 className="text-lg font-bold">¿Puede rendir ahora?</h3>
          <p className={twJoin('badge', abierto ? 'badge-success' : 'badge-warning')} role="status">
            {abierto ? 'Abierto' : 'Cerrado'}
          </p>
        </header>
        <p>{textoPuedeRendir(abierto, estado)}</p>
        <button type="button" className="btn btn-outline w-fit" onClick={cambiar} disabled={guardando}>
          {guardando && <IconLoader2 size={18} className="animate-spin" aria-hidden="true" />}
          {abierto ? <IconLock size={18} aria-hidden="true" /> : <IconLockOpen size={18} aria-hidden="true" />}
          {abierto ? 'Cerrar examen' : 'Abrir examen'}
        </button>
      </section>
    </article>
  )
}
