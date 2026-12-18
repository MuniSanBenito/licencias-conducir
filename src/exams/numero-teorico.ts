import { basePayload } from '@/web/libs/payload/server'

const SLUG_CONTADOR = 'contador'

const CLAVE_CONTADOR = 'numero-teorico'

const MAX_INTENTOS = 3

function esErrorDeClave(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 11000
  )
}

// El incremento es atómico en MongoDB ($inc con upsert): dos correcciones en
// simultáneo nunca reciben el mismo número ni se pisan el contador. El único
// reintento es la creación inicial, cuando dos procesos pueden intentar
// insertar el documento del contador al mismo tiempo.
export async function siguienteNumeroTeorico() {
  for (let intento = 0; intento < MAX_INTENTOS; intento += 1) {
    try {
      const modelo = basePayload.db.collections[SLUG_CONTADOR]
      const doc = await modelo.findOneAndUpdate(
        { clave: CLAVE_CONTADOR },
        { $inc: { valor: 1 } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      )

      if (doc && typeof doc.valor === 'number') {
        return doc.valor
      }
    } catch (error) {
      if (!esErrorDeClave(error) || intento === MAX_INTENTOS - 1) {
        throw error
      }
    }
  }

  throw new Error('No se pudo asignar el número de examen')
}
