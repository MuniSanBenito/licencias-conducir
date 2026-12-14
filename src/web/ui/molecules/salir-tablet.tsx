'use client'

import { cerrarSesionTablet } from '@/exams/sesion-examen'
import { IconLogout } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function SalirTablet({ etiqueta = 'Dejar la tablet' }: { etiqueta?: string }) {
  const router = useRouter()
  const [saliendo, setSaliendo] = useState(false)

  const salir = async () => {
    setSaliendo(true)
    await cerrarSesionTablet()
    router.push('/')
    router.refresh()
  }

  return (
    <button type="button" className="btn btn-ghost" onClick={salir} disabled={saliendo}>
      <IconLogout size={18} aria-hidden="true" />
      {etiqueta}
    </button>
  )
}
