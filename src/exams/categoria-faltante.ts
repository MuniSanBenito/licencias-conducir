import {
  categoriasValidas,
  CATEGORIAS_LICENCIA,
  ETIQUETA_CATEGORIA,
  esSlugCategoria,
  estadoExamen,
  etiquetasCategorias,
  examenEstaAbierto,
  ordenarSlugs,
  TIPO_EXAMEN_UNICO,
} from './reglas'

export const MENSAJE_CATEGORIA_FALTANTE_PENDIENTE =
  'Este examen todavía no fue enviado. Las categorías se cambian en el examen pendiente.'

export const MENSAJE_SIN_CATEGORIA_NUEVA = 'Elegí una categoría que este examen todavía no tiene.'

export const MENSAJE_CATEGORIA_YA_TIENE_EXAMEN = 'Esa categoría ya tiene un examen.'

export const AVISO_CATEGORIA_FALTANTE =
  'Examen agregado. El que ya fue calificado no cambia. La persona lo ve al entrar con su FUT.'

export type ExamenFaltante = {
  tipo: string
  titulo: string
}

export type PlanCategoriaFaltante =
  | { ok: false; error: string }
  | { ok: true; categorias: string[]; examenes: ExamenFaltante[] }

type PlanCategoriasFaltantesInput = {
  estadoUnico: string
  categoriasActuales: readonly string[]
  categoriasPedidas: readonly string[]
  tiposExistentes: readonly string[]
  futCodigo: string
  elegibles?: readonly { slug: string; nombre: string }[]
}

export function puedeAgregarCategoriaFaltante(estado: string) {
  const actual = estadoExamen(estado)

  return actual === 'enviado' || actual === 'corregido' || actual === 'rendido'
}

export function planificarCategoriasFaltantes(input: PlanCategoriasFaltantesInput): PlanCategoriaFaltante {
  if (!puedeAgregarCategoriaFaltante(input.estadoUnico)) {
    return { ok: false, error: MENSAJE_CATEGORIA_FALTANTE_PENDIENTE }
  }

  const pedidas = categoriasValidas(input.categoriasPedidas)
  const actuales = categoriasValidas(input.categoriasActuales)
  const nuevas: { slug: string; nombre: string }[] = []

  for (const categoria of elegiblesDelPlan(input.elegibles)) {
    if (!pedidas.includes(categoria.slug) || actuales.includes(categoria.slug)) {
      continue
    }

    nuevas.push(categoria)
  }

  if (pedidas.length === 0) {
    return { ok: false, error: 'Elegí al menos una categoría' }
  }

  if (nuevas.length === 0) {
    return { ok: false, error: MENSAJE_SIN_CATEGORIA_NUEVA }
  }

  for (const categoria of nuevas) {
    if (input.tiposExistentes.includes(categoria.slug)) {
      return { ok: false, error: MENSAJE_CATEGORIA_YA_TIENE_EXAMEN }
    }
  }

  const examenes: ExamenFaltante[] = []
  const slugsNuevos: string[] = []

  for (const categoria of nuevas) {
    slugsNuevos.push(categoria.slug)
    examenes.push({
      tipo: categoria.slug,
      titulo: `Examen ${categoria.nombre} · ${input.futCodigo}`,
    })
  }

  return {
    ok: true,
    categorias: categoriasValidas([...actuales, ...slugsNuevos]),
    examenes,
  }
}

function elegiblesDelPlan(elegibles: readonly { slug: string; nombre: string }[] | undefined) {
  if (elegibles && elegibles.length > 0) {
    return elegibles
  }

  const lista: { slug: string; nombre: string }[] = []

  for (const categoria of CATEGORIAS_LICENCIA) {
    lista.push({ slug: categoria, nombre: ETIQUETA_CATEGORIA[categoria] })
  }

  return lista
}

export function categoriasDisponiblesParaAgregar(
  actuales: readonly string[],
  elegibles: readonly { slug: string; nombre: string }[] = elegiblesDelPlan(undefined),
) {
  const validas = categoriasValidas(actuales)
  const disponibles: { slug: string; nombre: string }[] = []

  for (const categoria of elegibles) {
    if (!validas.includes(categoria.slug)) {
      disponibles.push(categoria)
    }
  }

  return disponibles
}

export function hayExamenComplementario(examenes: readonly { tipo: string }[]) {
  let hayUnico = false
  let hayOtro = false

  for (const examen of examenes) {
    if (examen.tipo === TIPO_EXAMEN_UNICO) {
      hayUnico = true
      continue
    }

    hayOtro = true
  }

  return hayUnico && hayOtro
}

export function textoFaltaRendir(categorias: readonly string[], nombres?: Readonly<Record<string, string>>) {
  return `Te falta rendir ${etiquetasCategorias(categorias, nombres)}.`
}

export function categoriasQueFaltanRendir(
  examenes: readonly { tipo: string; estado: string; abierto?: boolean | null }[],
) {
  const faltan: string[] = []
  const tipos: string[] = [...CATEGORIAS_LICENCIA]

  for (const examen of examenes) {
    if (!tipos.includes(examen.tipo) && esSlugCategoria(examen.tipo)) {
      tipos.push(examen.tipo)
    }
  }

  for (const categoria of tipos) {
    for (const examen of examenes) {
      if (examen.tipo !== categoria) {
        continue
      }

      if (estadoExamen(examen.estado) !== 'pendiente' || !examenEstaAbierto(examen.abierto)) {
        continue
      }

      faltan.push(categoria)
      break
    }
  }

  return faltan
}

export function ordenarExamenesPorTipo<T extends { tipo: string }>(examenes: readonly T[]) {
  const slugs: string[] = []

  for (const examen of examenes) {
    slugs.push(examen.tipo)
  }

  const orden = [TIPO_EXAMEN_UNICO, ...ordenarSlugs(slugs)]
  const ordenados: T[] = []

  for (const tipo of orden) {
    for (const examen of examenes) {
      if (examen.tipo === tipo) {
        ordenados.push(examen)
      }
    }
  }

  for (const examen of examenes) {
    if (!ordenados.includes(examen)) {
      ordenados.push(examen)
    }
  }

  return ordenados
}
