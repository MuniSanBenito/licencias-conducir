import {
  CATALOGO_INICIAL,
  etiquetaTipo,
  ordenarSlugs,
  TIPO_EXAMEN_UNICO,
  tiposExamenParaCategorias,
  type CategoriaCatalogo,
} from './reglas'
import type { EstadoExamen } from './tipos'

export const TAMANO_PAGINA_EXAMENES = 10

const VENTANA_PAGINAS = 7

export type PresentadoOrdenable = {
  id: string
  estado: EstadoExamen
  enviadoEn: string | null
  updatedAt: string
}

export function esExamenPresentado(estado: string) {
  return estado === 'enviado' || estado === 'corregido' || estado === 'rendido'
}

export function fechaPresentacion(examen: Pick<PresentadoOrdenable, 'enviadoEn' | 'updatedAt'>) {
  return examen.enviadoEn || examen.updatedAt
}

export function ordenarPresentados<T extends PresentadoOrdenable>(examenes: readonly T[]) {
  const presentados = examenes.filter(function soloPresentados(examen) {
    return esExamenPresentado(examen.estado)
  })

  return [...presentados].sort(function masNuevoPrimero(examenA, examenB) {
    return fechaPresentacion(examenB).localeCompare(fechaPresentacion(examenA))
  })
}

export function paginasVisibles(actual: number, total: number) {
  if (total <= 1) {
    return []
  }

  const inicioTentativo = Math.max(1, actual - Math.floor(VENTANA_PAGINAS / 2))
  const fin = Math.min(total, inicioTentativo + VENTANA_PAGINAS - 1)
  const inicio = Math.max(1, fin - VENTANA_PAGINAS + 1)
  const paginas: number[] = []

  for (let pagina = inicio; pagina <= fin; pagina += 1) {
    paginas.push(pagina)
  }

  return paginas
}

export function numeroPagina(value: string | undefined) {
  if (!value || !/^\d+$/.test(value)) {
    return 1
  }

  const numero = Number(value)

  if (numero < 1 || numero > 10000) {
    return 1
  }

  return numero
}

export function hrefPaginaEscritorio(pagina: number, fut: string) {
  const params = new URLSearchParams()

  if (fut) {
    params.set('fut', fut)
  }

  if (pagina > 1) {
    params.set('pagina', String(pagina))
  }

  const consulta = params.toString()

  return consulta ? `/escritorio?${consulta}` : '/escritorio'
}

export function hrefCorregirExamen(fut: string, tipo: string) {
  const codigo = encodeURIComponent(fut)

  if (tipo === TIPO_EXAMEN_UNICO) {
    return `/examenes/${codigo}/corregir`
  }

  return `/examenes/${codigo}/${tipo}/corregir`
}

export type ParteExamen = {
  id: string
  fut: string
  apellido: string
  nombre: string
  tipo: string
  categorias: string[]
  estado: EstadoExamen
  aprobado: boolean
  presentadoEn: string
}

export type ExamenAgrupado = {
  id: string
  fut: string
  apellido: string
  nombre: string
  categorias: string[]
  estado: EstadoExamen
  aprobado: boolean
  mixto: boolean
  presentadoEn: string
  href: string
}

export function etiquetasTipos(tipos: readonly string[], nombres?: Readonly<Record<string, string>>) {
  const etiquetas: string[] = []

  for (const tipo of tipos) {
    etiquetas.push(etiquetaTipo(tipo, nombres))
  }

  return etiquetas.join(', ')
}

export function seccionesPorCategoria<T extends { categoria: string | null }>(
  preguntas: readonly T[],
  catalogo: readonly Pick<CategoriaCatalogo, 'orden' | 'slug'>[] = CATALOGO_INICIAL,
) {
  const slugs: string[] = []

  for (const pregunta of preguntas) {
    if (pregunta.categoria) {
      slugs.push(pregunta.categoria)
    }
  }

  const secciones: { categoria: string | null; preguntas: T[] }[] = []

  for (const categoria of ordenarSlugs(slugs, catalogo)) {
    const delGrupo: T[] = []

    for (const pregunta of preguntas) {
      if (pregunta.categoria === categoria) {
        delGrupo.push(pregunta)
      }
    }

    if (delGrupo.length > 0) {
      secciones.push({ categoria, preguntas: delGrupo })
    }
  }

  const sinCategoria: T[] = []

  for (const pregunta of preguntas) {
    if (!pregunta.categoria) {
      sinCategoria.push(pregunta)
    }
  }

  if (sinCategoria.length > 0) {
    secciones.push({ categoria: null, preguntas: sinCategoria })
  }

  return secciones
}

export function categoriasDelTramite(
  examenes: readonly { tipo: string }[],
  categorias: readonly string[],
  catalogo: readonly CategoriaCatalogo[] = CATALOGO_INICIAL,
) {
  for (const examen of examenes) {
    if (examen.tipo === TIPO_EXAMEN_UNICO) {
      if (categorias.length === 0) {
        return tiposSiempre(catalogo)
      }

      return tiposExamenParaCategorias(categorias, catalogo)
    }
  }

  const presentes: string[] = []

  for (const examen of examenes) {
    presentes.push(examen.tipo)
  }

  return ordenarSlugs(presentes, catalogo)
}

function tiposSiempre(catalogo: readonly CategoriaCatalogo[]) {
  const slugs: string[] = []

  for (const categoria of catalogo) {
    if (categoria.activa && categoria.siempre) {
      slugs.push(categoria.slug)
    }
  }

  const ordenados = ordenarSlugs(slugs, catalogo)

  if (ordenados.length === 0) {
    return ['general']
  }

  return ordenados
}

function resumirEstado(partes: readonly Pick<ParteExamen, 'estado' | 'aprobado'>[]) {
  let hayEnviado = false
  let decididos = 0
  let aprobados = 0

  for (const parte of partes) {
    if (parte.estado === 'pendiente') {
      continue
    }

    if (parte.estado === 'enviado') {
      hayEnviado = true
      continue
    }

    decididos += 1

    if (parte.aprobado) {
      aprobados += 1
    }
  }

  if (hayEnviado) {
    return { estado: 'enviado' as const, aprobado: false, mixto: false }
  }

  if (decididos > 0 && aprobados === decididos) {
    return { estado: 'corregido' as const, aprobado: true, mixto: false }
  }

  if (decididos > 0 && aprobados === 0) {
    return { estado: 'corregido' as const, aprobado: false, mixto: false }
  }

  return { estado: 'corregido' as const, aprobado: false, mixto: decididos > 0 }
}

function categoriasDelUnico(base: ParteExamen, lista: readonly ParteExamen[]) {
  const slugs: string[] = [...base.categorias]

  for (const parte of lista) {
    slugs.push(parte.tipo)
  }

  return ordenarSlugs(slugs)
}

function hrefDelGrupo(fut: string, lista: readonly ParteExamen[]) {
  let hayUnico = false
  let hayOtro = false

  for (const parte of lista) {
    if (parte.tipo === TIPO_EXAMEN_UNICO) {
      hayUnico = true
      continue
    }

    hayOtro = true
  }

  if (hayUnico && hayOtro) {
    return `/examenes/${encodeURIComponent(fut)}`
  }

  return hrefCorregirExamen(fut, TIPO_EXAMEN_UNICO)
}

export function agruparPorFut(partes: readonly ParteExamen[]) {
  const porFut = new Map<string, ParteExamen[]>()

  for (const parte of partes) {
    const lista = porFut.get(parte.fut) ?? []
    lista.push(parte)
    porFut.set(parte.fut, lista)
  }

  const grupos: ExamenAgrupado[] = []

  for (const [fut, lista] of porFut) {
    let base = lista[0]
    let categorias = lista[0].categorias

    for (const parte of lista) {
      if (parte.tipo === TIPO_EXAMEN_UNICO) {
        base = parte
        categorias = parte.categorias
      }
    }

    if (base.tipo === TIPO_EXAMEN_UNICO) {
      categorias = categoriasDelUnico(base, lista)
    } else {
      const slugs: string[] = []

      for (const parte of lista) {
        slugs.push(parte.tipo)
      }

      categorias = ordenarSlugs(slugs)
    }

    let presentadoEn = lista[0].presentadoEn

    for (const parte of lista) {
      if (parte.presentadoEn > presentadoEn) {
        presentadoEn = parte.presentadoEn
      }
    }

    const resumen = resumirEstado(lista)

    grupos.push({
      id: base.id,
      fut,
      apellido: base.apellido,
      nombre: base.nombre,
      categorias,
      estado: resumen.estado,
      aprobado: resumen.aprobado,
      mixto: resumen.mixto,
      presentadoEn,
      href: hrefDelGrupo(fut, lista),
    })
  }

  return grupos.sort(function masNuevoPrimero(grupoA, grupoB) {
    return grupoB.presentadoEn.localeCompare(grupoA.presentadoEn)
  })
}

export function formatearFechaPresentacion(iso: string) {
  const fecha = new Date(iso)

  if (Number.isNaN(fecha.getTime())) {
    return ''
  }

  return new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(fecha)
}
