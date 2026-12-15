'use client'

import { crearPuestoConCodigo, deshabilitarPuesto, type PuestoSala } from '@/exams/sesion-examen'
import { IconDeviceTablet } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

type Valores = {
  nombre: string
}

export function PuestosSala({ puestos }: { puestos: PuestoSala[] }) {
  const router = useRouter()
  const [clave, setClave] = useState<{ nombre: string; clave: string } | null>(null)
  const [ocupado, setOcupado] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Valores>({ defaultValues: { nombre: '' } })

  const crear = handleSubmit(async (data) => {
    const result = await crearPuestoConCodigo(data.nombre)

    if (!result.ok) {
      toast.error(result.error)
      return
    }

    setClave({ nombre: result.nombre, clave: result.clave })
    reset()
    router.refresh()
  })

  const deshabilitar = async (id: string) => {
    setOcupado(id)
    const result = await deshabilitarPuesto(id)
    setOcupado(null)

    if (!result.ok) {
      toast.error(result.error)
      return
    }

    toast.success(result.aviso)
    router.refresh()
  }

  return (
    <section className="flex flex-col gap-4" aria-labelledby="puestos-heading">
      <header>
        <h3 id="puestos-heading" className="text-lg font-semibold">
          Tablets de la sala
        </h3>
        <p className="text-sm opacity-70">El código se dice una sola vez. Después la tablet queda habilitada hasta que la deshabilites.</p>
      </header>
      <article className="card card-border bg-base-100">
        <form className="card-body gap-3" onSubmit={crear} aria-label="Nuevo puesto">
          <label className="fieldset-legend" htmlFor="nombre-puesto">
            Nombre del puesto
          </label>
          <input
            id="nombre-puesto"
            className="input input-bordered w-full max-w-sm"
            aria-invalid={errors.nombre ? true : undefined}
            {...register('nombre', { required: 'Poné un nombre para el puesto', minLength: { value: 2, message: 'Poné un nombre para el puesto' } })}
          />
          {errors.nombre ? (
            <p role="alert" className="text-error text-sm">
              {errors.nombre.message}
            </p>
          ) : null}
          <button type="submit" className="btn btn-primary w-fit" disabled={isSubmitting}>
            Generar código
          </button>
          {clave ? (
            <p role="status" className="alert alert-info">
              Decile este código a {clave.nombre}: <strong>{clave.clave}</strong>. No se vuelve a mostrar.
            </p>
          ) : null}
        </form>
      </article>
      {puestos.length === 0 ? (
        <p>Todavía no hay puestos.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {puestos.map((puesto) => (
            <li key={puesto.id}>
              <article className="card card-border bg-base-100">
                <section className="card-body flex-row flex-wrap items-center justify-between gap-3">
                  <p className="flex items-center gap-2 font-semibold">
                    <IconDeviceTablet size={18} aria-hidden="true" />
                    {puesto.nombre}
                    <span className={puesto.habilitado ? 'badge badge-success' : 'badge badge-ghost'}>
                      {puesto.habilitado ? 'Habilitada' : puesto.codigoPendiente ? 'Código pendiente' : 'Deshabilitada'}
                    </span>
                  </p>
                  {puesto.habilitado || puesto.codigoPendiente ? (
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => deshabilitar(puesto.id)}
                      disabled={ocupado === puesto.id}
                    >
                      {puesto.habilitado ? 'Deshabilitar' : 'Anular código'}
                    </button>
                  ) : null}
                </section>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
