'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { basePayload } from '@/web/libs/payload/server'
import { listarCategoriasCon } from './categorias-examen'
import { esSlugCategoria, slugDeNombre } from './reglas'

type ResultadoGuardado = { ok: true } | { ok: false; error: string }

export async function guardarCategoriaExamen(formData: FormData): Promise<ResultadoGuardado> {
  const headersStore = await headers()
  const auth = await basePayload.auth({ headers: headersStore })

  if (!auth.user) {
    return { ok: false, error: 'Tenés que iniciar sesión' }
  }

  const id = String(formData.get('id') ?? '')
  const nombre = String(formData.get('nombre') ?? '').trim()
  const cantidad = Number(formData.get('cantidad'))
  const orden = Number(formData.get('orden'))
  const siempre = formData.get('siempre') === '1'
  const activa = formData.get('activa') === '1'

  if (!nombre) {
    return { ok: false, error: 'Escribí el nombre' }
  }

  if (!Number.isInteger(cantidad) || cantidad < 1) {
    return { ok: false, error: 'La cantidad tiene que ser un entero de 1 o más' }
  }

  if (!Number.isInteger(orden)) {
    return { ok: false, error: 'El orden tiene que ser un número entero' }
  }

  const data = {
    nombre,
    cantidad,
    orden,
    siempre,
    activa,
  }

  try {
    if (id) {
      await basePayload.update({
        collection: 'categoria-examen',
        id,
        data,
        overrideAccess: false,
        user: auth.user,
      })
    } else {
      const slug = slugDeNombre(nombre)

      if (!esSlugCategoria(slug)) {
        return { ok: false, error: 'El nombre no sirve como identificador' }
      }

      const catalogo = await listarCategoriasCon(basePayload)

      for (const categoria of catalogo) {
        if (categoria.slug === slug) {
          return { ok: false, error: 'Ya hay una categoría con ese nombre' }
        }
      }

      await basePayload.create({
        collection: 'categoria-examen',
        data: { ...data, slug },
        overrideAccess: false,
        user: auth.user,
      })
    }
  } catch (error) {
    console.error(error)
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'No se pudo guardar la categoría',
    }
  }

  revalidatePath('/categorias')
  revalidatePath('/preguntas')
  revalidatePath('/escritorio')

  if (id) {
    revalidatePath(`/categorias/${id}`)
  }

  return { ok: true }
}
