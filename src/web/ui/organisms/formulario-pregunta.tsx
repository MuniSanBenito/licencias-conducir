'use client'

import { guardarPreguntaBanco } from '@/exams/guardar-pregunta'
import type { PreguntaBancoVista } from '@/exams/tipos'
import { IconLoader2, IconPlus, IconTrash } from '@tabler/icons-react'
import { useRouter } from 'next/navigation'
import { useFieldArray, useForm } from 'react-hook-form'
import { toast } from 'sonner'

type OpcionTipo = { slug: string; nombre: string; activa: boolean }

type FormularioValues = {
  tipo: string
  enunciado: string
  esClave: boolean
  activa: boolean
  opciones: { texto: string; esCorrecta: boolean }[]
  imagen: FileList
}

function opcionesTipo(categorias: readonly OpcionTipo[], actual: string | undefined) {
  const opciones: OpcionTipo[] = []

  for (const categoria of categorias) {
    if (categoria.activa || categoria.slug === actual) {
      opciones.push(categoria)
    }
  }

  return opciones
}

export function FormularioPregunta({
  pregunta,
  categorias,
}: {
  pregunta?: PreguntaBancoVista
  categorias: OpcionTipo[]
}) {
  const router = useRouter()
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormularioValues>({
    defaultValues: {
      tipo: pregunta?.tipo ?? 'general',
      enunciado: pregunta?.enunciado ?? '',
      esClave: pregunta?.esClave ?? false,
      activa: pregunta?.activa ?? true,
      opciones: pregunta?.opciones.length
        ? pregunta.opciones
        : [
            { texto: '', esCorrecta: false },
            { texto: '', esCorrecta: false },
          ],
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'opciones' })

  const onSubmit = handleSubmit(async (data) => {
    const formData = new FormData()

    if (pregunta) {
      formData.set('id', pregunta.id)
    }

    formData.set('tipo', data.tipo)
    formData.set('enunciado', data.enunciado)
    formData.set('esClave', data.esClave ? '1' : '0')
    formData.set('activa', data.activa ? '1' : '0')
    formData.set(
      'opciones',
      JSON.stringify(
        data.opciones.map((opcion) => ({
          texto: opcion.texto,
          esCorrecta: opcion.esCorrecta === true,
        })),
      ),
    )

    const archivo = data.imagen?.item(0)

    if (archivo) {
      formData.set('imagen', archivo)
    }

    const result = await guardarPreguntaBanco(formData)

    if (!result.ok) {
      toast.error(result.error)
      return
    }

    toast.success(pregunta ? 'Pregunta actualizada' : 'Pregunta guardada')
    router.push('/preguntas')
    router.refresh()
  })

  return (
    <form className="flex flex-col gap-6" onSubmit={onSubmit} aria-label={pregunta ? 'Editar pregunta' : 'Nueva pregunta'}>
      <section className="grid gap-4 lg:grid-cols-2">
        <fieldset className="fieldset">
          <label className="fieldset-legend" htmlFor="pregunta-tipo">
            Tipo
          </label>
          <select id="pregunta-tipo" className="select select-bordered w-full" {...register('tipo', { required: true })}>
            {opcionesTipo(categorias, pregunta?.tipo).map((tipo) => (
              <option key={tipo.slug} value={tipo.slug}>
                {tipo.nombre}
              </option>
            ))}
          </select>
        </fieldset>

        <fieldset className="fieldset lg:col-span-2">
          <label className="fieldset-legend" htmlFor="pregunta-enunciado">
            Enunciado
          </label>
          <textarea
            id="pregunta-enunciado"
            className="textarea textarea-bordered min-h-24 w-full"
            {...register('enunciado', { required: 'Escribí el enunciado' })}
          />
          {errors.enunciado && (
            <p role="alert" className="text-error text-sm">
              {errors.enunciado.message}
            </p>
          )}
        </fieldset>
      </section>

      <fieldset className="fieldset">
        <legend className="fieldset-legend">Imagen</legend>
        <p className="text-sm leading-relaxed opacity-70">
          Opcional. Sirve para una señal u otra figura. Quien rinde la ve junto con las opciones.
        </p>
        {pregunta?.imagenUrl ? (
          <img
            src={pregunta.imagenUrl}
            alt="Imagen actual de la pregunta"
            className="max-h-48 w-auto rounded-box border border-base-300"
          />
        ) : null}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="file-input file-input-bordered w-full max-w-xl"
          aria-label="Imagen de la pregunta"
          {...register('imagen')}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <label className="flex items-start gap-3">
          <input type="checkbox" className="checkbox checkbox-neutral mt-1" {...register('esClave')} />
          <span>
            <strong>Pregunta clave.</strong> Si se responde mal, el examen no puede aprobarse.
          </span>
        </label>
        <label className="flex items-center gap-3">
          <input type="checkbox" className="checkbox checkbox-neutral" {...register('activa')} />
          Entra en los exámenes nuevos
        </label>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="text-lg font-semibold">Opciones</legend>
        <p className="text-sm leading-relaxed opacity-70">
          Marcá todas las correctas. Con una sola, quien rinde elige una opción. Con más de una, puede marcar varias.
        </p>
        {fields.map((field, indice) => (
          <section key={field.id} className="grid items-center gap-3 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
            <label className="flex items-center gap-3">
              <input type="checkbox" className="checkbox checkbox-neutral" {...register(`opciones.${indice}.esCorrecta`)} />
              Correcta
            </label>
            <input
              className="input input-bordered w-full"
              aria-label={`Opción ${indice + 1}`}
              {...register(`opciones.${indice}.texto`, { required: 'Escribí la opción' })}
            />
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => remove(indice)}
              disabled={fields.length <= 2}
            >
              <IconTrash size={18} aria-hidden="true" />
              Quitar
            </button>
            {errors.opciones?.[indice]?.texto && (
              <p role="alert" className="text-error text-sm lg:col-start-2">
                {errors.opciones[indice]?.texto?.message}
              </p>
            )}
          </section>
        ))}
        <button
          type="button"
          className="btn btn-outline w-fit"
          onClick={() => append({ texto: '', esCorrecta: false })}
        >
          <IconPlus size={18} aria-hidden="true" />
          Agregar opción
        </button>
      </fieldset>

      <button type="submit" className="btn btn-primary btn-lg w-fit" disabled={isSubmitting}>
        {isSubmitting && <IconLoader2 size={18} className="animate-spin" aria-hidden="true" />}
        Guardar pregunta
      </button>
    </form>
  )
}
