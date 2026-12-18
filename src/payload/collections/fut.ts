import type { CollectionAfterChangeHook, CollectionConfig, PayloadRequest } from 'payload'
import { listarCategoriasCon } from '@/exams/categorias-examen'
import { generarExamenesParaFut } from '@/exams/generar-examenes'
import {
  categoriasElegibles,
  categoriasValidas,
  DNI_PATTERN,
  FUT_PATTERN,
  MENSAJE_FUT,
  normalizarDni,
  normalizarFut,
  opcionesCategoria,
} from '@/exams/reglas'
import { soloAutenticados } from '../access'

function normalizarFutAntesDeValidar({ value }: { value?: unknown }) {
  if (typeof value !== 'string') {
    return value
  }

  return normalizarFut(value)
}

function validarFormatoFut(value: unknown) {
  if (typeof value !== 'string' || !FUT_PATTERN.test(value)) {
    return MENSAJE_FUT
  }

  return true
}

async function validarCategorias(value: unknown, { req }: { req: PayloadRequest }) {
  const textos: string[] = []

  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === 'string') {
        textos.push(item)
      }
    }
  }

  const validas = categoriasValidas(textos)

  if (validas.length === 0) {
    return 'Elegí al menos una categoría'
  }

  const catalogo = await listarCategoriasCon(req.payload, req)
  const permitidas = new Set<string>()

  for (const categoria of categoriasElegibles(catalogo)) {
    permitidas.add(categoria.slug)
  }

  for (const categoria of validas) {
    if (!permitidas.has(categoria)) {
      return 'Elegí una categoría del examen'
    }
  }

  return true
}

const generarExamenesAlCrearFut: CollectionAfterChangeHook = async function ({ doc, operation, req }) {
  if (operation !== 'create') {
    return doc
  }

  const categorias = categoriasValidas(Array.isArray(doc.categorias) ? doc.categorias.map(String) : [])

  if (categorias.length === 0) {
    throw new Error('Elegí al menos una categoría')
  }

  await generarExamenesParaFut({
    payload: req.payload,
    req,
    futId: String(doc.id),
    futCodigo: String(doc.fut),
    categorias,
  })

  return doc
}

export const Fut: CollectionConfig = {
  slug: 'fut',
  labels: {
    singular: 'FUT',
    plural: 'FUT',
  },
  admin: {
    useAsTitle: 'fut',
    group: 'Exámenes',
    description: 'Formulario único. Identifica el trámite y define qué exámenes se generan.',
    defaultColumns: ['fut', 'dni', 'apellido', 'nombre', 'domicilio', 'categorias'],
  },
  access: {
    read: soloAutenticados,
    create: soloAutenticados,
    update: soloAutenticados,
    delete: soloAutenticados,
  },
  timestamps: true,
  fields: [
    {
      name: 'fut',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: 'FUT',
      hooks: {
        beforeValidate: [normalizarFutAntesDeValidar],
      },
      validate: validarFormatoFut,
    },
    {
      name: 'dni',
      type: 'text',
      label: 'DNI',
      index: true,
      hooks: {
        beforeValidate: [
          function normalizarDniAntesDeValidar({ value }: { value?: unknown }) {
            if (typeof value !== 'string' || value.trim() === '') {
              return value
            }

            return normalizarDni(value)
          },
        ],
      },
      validate: function validarDni(value: unknown) {
        if (value === undefined || value === null || value === '') {
          return true
        }

        if (typeof value === 'string' && DNI_PATTERN.test(value)) {
          return true
        }

        return 'El DNI debe tener 7 u 8 números'
      },
    },
    {
      type: 'row',
      fields: [
        { name: 'apellido', type: 'text', required: true },
        { name: 'nombre', type: 'text', required: true },
      ],
    },
    {
      // Se carga en la tablet al identificarse. No es obligatorio en el
      // esquema porque el alta desde escritorio no lo pide y los FUT
      // anteriores a este campo no tienen domicilio guardado.
      name: 'domicilio',
      type: 'text',
      label: 'Domicilio',
    },
    {
      name: 'categorias',
      type: 'select',
      hasMany: true,
      required: true,
      label: 'Categorías a rendir',
      options: opcionesCategoria(),
      validate: validarCategorias,
    },
  ],
  hooks: {
    afterChange: [generarExamenesAlCrearFut],
  },
}
