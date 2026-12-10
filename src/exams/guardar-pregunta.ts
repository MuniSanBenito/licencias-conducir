'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { basePayload } from '@/web/libs/payload/server'
import { listarCategoriasCon } from './categorias-examen'
import { esSlugCategoria } from './reglas'
import { validarOpcionesBanco, type OpcionBancoInput } from './preguntas-banco'

const MIMES_IMAGEN = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_BYTES_IMAGEN = 2 * 1024 * 1024

type ResultadoGuardado = { ok: true } | { ok: false; error: string }

async function existeCategoria(slug: string) {
  const catalogo = await listarCategoriasCon(basePayload)

  for (const categoria of catalogo) {
    if (categoria.slug === slug) {
      return true
    }
  }

  return false
}

function leerOpciones(valor: FormDataEntryValue | null) {
  if (typeof valor !== 'string') {
    return null
  }

  try {
    const parsed: unknown = JSON.parse(valor)

    if (!Array.isArray(parsed)) {
      return null
    }

    const opciones: OpcionBancoInput[] = []

    for (const item of parsed) {
      if (!item || typeof item !== 'object') {
        return null
      }

      const texto = 'texto' in item && typeof item.texto === 'string' ? item.texto : ''
      const esCorrecta = 'esCorrecta' in item && item.esCorrecta === true
      opciones.push({ texto, esCorrecta })
    }

    return opciones
  } catch {
    return null
  }
}

export async function guardarPreguntaBanco(formData: FormData): Promise<ResultadoGuardado> {
  const headersStore = await headers()
  const auth = await basePayload.auth({ headers: headersStore })

  if (!auth.user) {
    return { ok: false, error: 'Tenés que iniciar sesión' }
  }

  const tipo = String(formData.get('tipo') ?? '')
  const enunciado = String(formData.get('enunciado') ?? '').trim()
  const id = String(formData.get('id') ?? '')
  const esClave = formData.get('esClave') === '1'
  const activa = formData.get('activa') !== '0'
  const opciones = leerOpciones(formData.get('opciones'))

  if (!esSlugCategoria(tipo) || !(await existeCategoria(tipo))) {
    return { ok: false, error: 'Elegí el tipo de pregunta' }
  }

  if (!enunciado) {
    return { ok: false, error: 'Escribí el enunciado' }
  }

  if (!opciones) {
    return { ok: false, error: 'Las opciones no se pudieron leer' }
  }

  const validadas = validarOpcionesBanco(opciones)

  if (!validadas.ok) {
    return validadas
  }

  const archivo = formData.get('imagen')
  let imagenId: string | undefined

  if (archivo instanceof File && archivo.size > 0) {
    if (!MIMES_IMAGEN.includes(archivo.type)) {
      return { ok: false, error: 'La imagen tiene que ser JPG, PNG, WEBP o GIF' }
    }

    if (archivo.size > MAX_BYTES_IMAGEN) {
      return { ok: false, error: 'La imagen no puede pesar más de 2 MB' }
    }

    const buffer = Buffer.from(await archivo.arrayBuffer())
    const creada = await basePayload.create({
      collection: 'imagen-pregunta',
      data: { alt: 'Imagen de la pregunta' },
      file: {
        data: buffer,
        mimetype: archivo.type,
        name: archivo.name || 'pregunta.png',
        size: archivo.size,
      },
      overrideAccess: false,
      user: auth.user,
    })
    imagenId = creada.id
  }

  const data = {
    tipo,
    enunciado,
    esClave,
    activa,
    opciones: validadas.opciones,
    ...(imagenId ? { imagen: imagenId } : {}),
  }

  try {
    if (id) {
      await basePayload.update({
        collection: 'pregunta',
        id,
        data,
        overrideAccess: false,
        user: auth.user,
      })
    } else {
      await basePayload.create({
        collection: 'pregunta',
        data,
        overrideAccess: false,
        user: auth.user,
      })
    }
  } catch (error) {
    console.error(error)
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'No se pudo guardar la pregunta',
    }
  }

  revalidatePath('/preguntas')

  if (id) {
    revalidatePath(`/preguntas/${id}`)
  }

  return { ok: true }
}
