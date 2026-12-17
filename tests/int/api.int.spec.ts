import { asegurarCategoriasExamen } from '@/exams/categorias-examen'
import { CATALOGO_INICIAL } from '@/exams/reglas'
import config from '@/payload.config'
import {
  createLocalReq,
  getPayload,
  registerFirstUserOperation,
  type Payload,
  type TypedUser,
} from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

const EMAIL_ADMIN = 'admin@example.com'
const EMAIL_EVALUADOR = 'evaluador@example.com'
const CLAVE = 'clave-de-prueba'

let payload: Payload

async function usuarioDe(collection: 'dev' | 'usuario', email: string): Promise<TypedUser> {
  const encontrado = await payload.find({
    collection,
    where: { email: { equals: email } },
    limit: 1,
    overrideAccess: true,
  })
  const doc = encontrado.docs[0]

  if (!doc) {
    throw new Error(`Falta ${email} en ${collection}`)
  }

  return { ...doc, collection }
}

describe('acceso de cuentas', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  })

  it('lista usuarios cuando el acceso de sistema está habilitado', async () => {
    const users = await payload.find({
      collection: 'usuario',
      overrideAccess: true,
    })

    expect(users).toBeDefined()
  })

  it('no deja crear un administrador sin sesión', async () => {
    await expect(
      payload.create({
        collection: 'dev',
        data: { email: 'intruso@example.com', password: CLAVE },
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })

  it('crea el primer administrador en una base vacía', async () => {
    const req = await createLocalReq({}, payload)
    const resultado = await registerFirstUserOperation({
      collection: payload.collections.dev,
      data: { email: EMAIL_ADMIN, password: CLAVE },
      req,
    })

    expect(resultado.user?.email).toBe(EMAIL_ADMIN)
  })

  it('rechaza un segundo alta del primer administrador', async () => {
    const req = await createLocalReq({}, payload)

    await expect(
      registerFirstUserOperation({
        collection: payload.collections.dev,
        data: { email: 'segundo@example.com', password: CLAVE },
        req,
      }),
    ).rejects.toThrow()
  })

  it('el administrador crea un evaluador', async () => {
    const admin = await usuarioDe('dev', EMAIL_ADMIN)
    const creado = await payload.create({
      collection: 'usuario',
      data: { email: EMAIL_EVALUADOR, password: CLAVE },
      overrideAccess: false,
      user: admin,
    })

    expect(creado.email).toBe(EMAIL_EVALUADOR)
  })

  it('el evaluador no puede crear cuentas', async () => {
    const evaluador = await usuarioDe('usuario', EMAIL_EVALUADOR)

    await expect(
      payload.create({
        collection: 'usuario',
        data: { email: 'otro-evaluador@example.com', password: CLAVE },
        overrideAccess: false,
        user: evaluador,
      }),
    ).rejects.toThrow()

    await expect(
      payload.create({
        collection: 'dev',
        data: { email: 'otro-admin@example.com', password: CLAVE },
        overrideAccess: false,
        user: evaluador,
      }),
    ).rejects.toThrow()
  })

  it('el evaluador puede iniciar sesión', async () => {
    const sesion = await payload.login({
      collection: 'usuario',
      data: { email: EMAIL_EVALUADOR, password: CLAVE },
    })

    expect(sesion.user?.email).toBe(EMAIL_EVALUADOR)
  })
})

describe('siembra de categorías', () => {
  beforeAll(async () => {
    const payloadConfig = await config
    payload = await getPayload({ config: payloadConfig })
  })

  it('cuatro siembras en paralelo dejan una categoría por slug', async () => {
    await payload.delete({
      collection: 'categoria-examen',
      where: { slug: { exists: true } },
      overrideAccess: true,
    })

    await Promise.all([
      asegurarCategoriasExamen(payload),
      asegurarCategoriasExamen(payload),
      asegurarCategoriasExamen(payload),
      asegurarCategoriasExamen(payload),
    ])

    const resultado = await payload.find({
      collection: 'categoria-examen',
      limit: 50,
      overrideAccess: true,
    })

    for (const categoria of CATALOGO_INICIAL) {
      const coinciden = resultado.docs.filter(function misma(doc) {
        return doc.slug === categoria.slug
      })

      expect(coinciden).toHaveLength(1)
    }
  })

  it('una segunda siembra no agrega categorías', async () => {
    const antes = await payload.count({
      collection: 'categoria-examen',
      overrideAccess: true,
    })

    await asegurarCategoriasExamen(payload)

    const despues = await payload.count({
      collection: 'categoria-examen',
      overrideAccess: true,
    })

    expect(despues.totalDocs).toBe(antes.totalDocs)
  })
})
