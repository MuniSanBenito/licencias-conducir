import { mismosIndices } from './preguntas-banco'

export const CATEGORIAS_LICENCIA = ['motos', 'autos', 'otros'] as const

export type CategoriaLicencia = (typeof CATEGORIAS_LICENCIA)[number]

export const TIPOS_EXAMEN = ['general', 'motos', 'autos', 'otros'] as const

export type TipoExamen = (typeof TIPOS_EXAMEN)[number]

export const TIPO_EXAMEN_UNICO = 'unico' as const

export type TipoExamenGuardado = TipoExamen | typeof TIPO_EXAMEN_UNICO

export const PUNTAJE_MINIMO_APROBACION = 80

export const FASES_EXAMEN = ['preparado', 'habilitado', 'en_curso', 'pausado'] as const

export type FaseExamen = (typeof FASES_EXAMEN)[number]

export const ETIQUETA_FASE: Record<FaseExamen, string> = {
  preparado: 'Preparado',
  habilitado: 'Habilitado',
  en_curso: 'En curso',
  pausado: 'Pausado',
}

export const MENSAJE_DECISION_APARTADA = 'Si te apartás del 80 %, escribí el motivo de la decisión.'

export const MENSAJE_CATEGORIAS_EN_CURSO = 'El examen ya empezó. Las categorías no se pueden cambiar.'

export const MOTIVO_MINIMO = 8

export type RectificacionPlan = {
  preguntaId: string
  anteriores: number[]
  nuevas: number[]
  motivo: string
}

export const FUT_PATTERN = /^\d{1,15}$/

export const MENSAJE_FUT = 'El FUT es solo un número'

export const DNI_PATTERN = /^\d{7,8}$/

export const ETIQUETA_CATEGORIA: Record<CategoriaLicencia, string> = {
  motos: 'Motos',
  autos: 'Autos',
  otros: 'Otros',
}

export const ETIQUETA_TIPO_EXAMEN: Record<TipoExamen, string> = {
  general: 'General',
  motos: 'Motos',
  autos: 'Autos',
  otros: 'Otros',
}

export function opcionesCategoria() {
  const options: { label: string; value: CategoriaLicencia }[] = []

  for (const categoria of CATEGORIAS_LICENCIA) {
    options.push({ label: ETIQUETA_CATEGORIA[categoria], value: categoria })
  }

  return options
}

export function opcionesTipoExamen() {
  const options: { label: string; value: TipoExamen }[] = []

  for (const tipo of TIPOS_EXAMEN) {
    options.push({ label: ETIQUETA_TIPO_EXAMEN[tipo], value: tipo })
  }

  return options
}

export function esCategoriaLicencia(value: string): value is CategoriaLicencia {
  return CATEGORIAS_LICENCIA.some((categoria) => categoria === value)
}

export function esTipoExamen(value: string): value is TipoExamen {
  return TIPOS_EXAMEN.some((tipo) => tipo === value)
}

export type CategoriaCatalogo = {
  slug: string
  nombre: string
  cantidad: number
  siempre: boolean
  orden: number
  activa: boolean
}

export const CANTIDAD_PREGUNTAS_INICIAL = 100

export const CATALOGO_INICIAL: readonly CategoriaCatalogo[] = [
  { slug: 'general', nombre: 'General', cantidad: CANTIDAD_PREGUNTAS_INICIAL, siempre: true, orden: 0, activa: true },
  { slug: 'motos', nombre: 'Motos', cantidad: CANTIDAD_PREGUNTAS_INICIAL, siempre: false, orden: 1, activa: true },
  { slug: 'autos', nombre: 'Autos', cantidad: CANTIDAD_PREGUNTAS_INICIAL, siempre: false, orden: 2, activa: true },
  { slug: 'otros', nombre: 'Otros', cantidad: CANTIDAD_PREGUNTAS_INICIAL, siempre: false, orden: 3, activa: true },
]

const SLUG_CATEGORIA = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function esSlugCategoria(value: string) {
  return value !== TIPO_EXAMEN_UNICO && SLUG_CATEGORIA.test(value)
}

export function slugDeNombre(nombre: string) {
  const sinMarcas = nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '')

  return sinMarcas
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function esTipoExamenGuardado(value: string): value is TipoExamenGuardado {
  return value === TIPO_EXAMEN_UNICO || esSlugCategoria(value)
}

export function etiquetaTipo(slug: string, nombres?: Readonly<Record<string, string>>) {
  const propia = nombres?.[slug]

  if (propia) {
    return propia
  }

  if (esTipoExamen(slug)) {
    return ETIQUETA_TIPO_EXAMEN[slug]
  }

  if (esCategoriaLicencia(slug)) {
    return ETIQUETA_CATEGORIA[slug]
  }

  return slug
}

export function etiquetaExamen(tipo: string, nombres?: Readonly<Record<string, string>>) {
  if (tipo === TIPO_EXAMEN_UNICO) {
    return 'Examen'
  }

  return etiquetaTipo(tipo, nombres)
}

export function categoriasValidas(valores: readonly string[]) {
  const categorias: string[] = []

  for (const categoria of CATEGORIAS_LICENCIA) {
    if (valores.includes(categoria)) {
      categorias.push(categoria)
    }
  }

  for (const valor of valores) {
    if (esSlugCategoria(valor) && !categorias.includes(valor)) {
      categorias.push(valor)
    }
  }

  return categorias
}

export function categoriasElegibles(
  categorias: readonly Pick<CategoriaCatalogo, 'slug' | 'nombre' | 'activa' | 'siempre'>[],
) {
  const lista: { slug: string; nombre: string }[] = []

  for (const categoria of categorias) {
    if (categoria.activa && !categoria.siempre) {
      lista.push({ slug: categoria.slug, nombre: categoria.nombre })
    }
  }

  return lista
}

export function categoriasParaRendir(valores: readonly string[], elegibles: readonly { slug: string }[]) {
  const permitidas = new Set<string>()

  for (const categoria of elegibles) {
    permitidas.add(categoria.slug)
  }

  const resultado: string[] = []

  for (const categoria of categoriasValidas(valores)) {
    if (permitidas.has(categoria)) {
      resultado.push(categoria)
    }
  }

  return resultado
}

export function nombresDeCategorias(categorias: readonly { slug: string; nombre: string }[]) {
  const nombres: Record<string, string> = {}

  for (const categoria of categorias) {
    nombres[categoria.slug] = categoria.nombre
  }

  return nombres
}

export function etiquetasCategorias(categorias: readonly string[], nombres?: Readonly<Record<string, string>>) {
  const etiquetas: string[] = []

  for (const categoria of categorias) {
    etiquetas.push(etiquetaTipo(categoria, nombres))
  }

  return etiquetas.join(', ')
}

function porOrdenCatalogo(
  izquierda: Pick<CategoriaCatalogo, 'orden' | 'slug'>,
  derecha: Pick<CategoriaCatalogo, 'orden' | 'slug'>,
) {
  if (izquierda.orden !== derecha.orden) {
    return izquierda.orden - derecha.orden
  }

  if (izquierda.slug < derecha.slug) {
    return -1
  }

  if (izquierda.slug > derecha.slug) {
    return 1
  }

  return 0
}

export function ordenarSlugs(
  slugs: readonly string[],
  catalogo: readonly Pick<CategoriaCatalogo, 'orden' | 'slug'>[] = CATALOGO_INICIAL,
) {
  const orden = new Map<string, number>()

  for (const categoria of catalogo) {
    orden.set(categoria.slug, categoria.orden)
  }

  const unicos: string[] = []

  for (const slug of slugs) {
    if (esSlugCategoria(slug) && !unicos.includes(slug)) {
      unicos.push(slug)
    }
  }

  unicos.sort(function porSlug(izquierda, derecha) {
    const ordenIzquierda = orden.get(izquierda)
    const ordenDerecha = orden.get(derecha)
    const pesoIzquierda = ordenIzquierda === undefined ? Number.MAX_SAFE_INTEGER : ordenIzquierda
    const pesoDerecha = ordenDerecha === undefined ? Number.MAX_SAFE_INTEGER : ordenDerecha

    if (pesoIzquierda !== pesoDerecha) {
      return pesoIzquierda - pesoDerecha
    }

    if (izquierda < derecha) {
      return -1
    }

    if (izquierda > derecha) {
      return 1
    }

    return 0
  })

  return unicos
}

export function tiposExamenParaCategorias(
  categorias: readonly string[],
  catalogo: readonly CategoriaCatalogo[] = CATALOGO_INICIAL,
) {
  const pedidas = new Set<string>()

  for (const categoria of categorias) {
    if (esSlugCategoria(categoria)) {
      pedidas.add(categoria)
    }
  }

  const activas = [...catalogo]
  activas.sort(porOrdenCatalogo)

  let hayElegida = false
  const tipos: string[] = []

  for (const categoria of activas) {
    if (!categoria.activa) {
      continue
    }

    if (!categoria.siempre && !pedidas.has(categoria.slug)) {
      continue
    }

    if (!categoria.siempre) {
      hayElegida = true
    }

    tipos.push(categoria.slug)
  }

  if (!hayElegida) {
    throw new Error('Elegí al menos una categoría')
  }

  return tipos
}

export function tiposExamenParaCategoria(categoria: string) {
  return tiposExamenParaCategorias([categoria])
}

export function normalizarFut(value: string): string {
  return value.trim().replace(/\s+/g, '')
}

export function normalizarDni(value: string): string {
  return value.replace(/\D/g, '')
}

export function normalizarNombre(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('es')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function coincidenDatosPostulante(
  guardado: { nombre: string; apellido: string; dni?: string | null },
  ingresado: { nombre: string; apellido: string; dni: string },
) {
  // Con DNI guardado, solo el DNI tiene que coincidir: el nombre y el apellido
  // pueden variar por tildes o errores de carga y no deben bloquear el ingreso.
  if (guardado.dni) {
    return guardado.dni === ingresado.dni
  }

  // Sin DNI guardado no hay un dato fuerte para cotejar, así que se mantiene
  // nombre y apellido como respaldo hasta que la tablet complete el DNI.
  const mismoNombre = normalizarNombre(guardado.nombre) === normalizarNombre(ingresado.nombre)
  const mismoApellido = normalizarNombre(guardado.apellido) === normalizarNombre(ingresado.apellido)

  return mismoNombre && mismoApellido
}

export function calcularResultado(respuestas: number[], correctas: number[]) {
  if (respuestas.length !== correctas.length) {
    throw new Error('La cantidad de respuestas no coincide con el examen')
  }

  if (respuestas.length === 0) {
    throw new Error('El examen no tiene preguntas')
  }

  let aciertos = 0

  for (let indice = 0; indice < correctas.length; indice += 1) {
    const respuesta = respuestas[indice]

    if (!Number.isInteger(respuesta)) {
      throw new Error('Hay una respuesta inválida')
    }

    if (respuesta === correctas[indice]) {
      aciertos += 1
    }
  }

  const puntaje = Math.round((aciertos / correctas.length) * 100)

  return {
    aciertos,
    puntaje,
    aprobado: puntaje >= PUNTAJE_MINIMO_APROBACION,
  }
}

export type EntregaExamen = {
  estado: 'enviado'
  respuestas: number[]
}

export type CorreccionExamen = {
  estado: 'corregido'
  respuestas: number[]
  puntaje: number
  aprobado: boolean
}

function respuestasEnteras(respuestas: number[]) {
  for (const respuesta of respuestas) {
    if (!Number.isInteger(respuesta) || respuesta < 0) {
      throw new Error('Hay una respuesta inválida')
    }
  }
}

export function armarEntrega(respuestas: number[], cantidadPreguntas: number): EntregaExamen {
  if (respuestas.length !== cantidadPreguntas) {
    throw new Error('La cantidad de respuestas no coincide con el examen')
  }

  if (cantidadPreguntas === 0) {
    throw new Error('El examen no tiene preguntas')
  }

  respuestasEnteras(respuestas)

  return {
    estado: 'enviado',
    respuestas,
  }
}

export function armarCorreccion(
  respuestas: number[],
  correctas: number[],
  aprobado: boolean,
): CorreccionExamen {
  const resultado = calcularResultado(respuestas, correctas)

  return {
    estado: 'corregido',
    respuestas,
    puntaje: resultado.puntaje,
    aprobado,
  }
}

export function estadoExamen(value: string): 'pendiente' | 'enviado' | 'corregido' | 'rendido' {
  if (value === 'enviado' || value === 'corregido' || value === 'rendido') {
    return value
  }

  return 'pendiente'
}

export const MENSAJE_EXAMEN_CERRADO =
  'El evaluador cerró el examen. Cuando lo abra, recargá la página o volvé a identificarte con tu FUT.'

export const MENSAJE_CATEGORIAS_BLOQUEADAS =
  'Este examen ya fue enviado. Las categorías no se pueden cambiar.'

export const MENSAJE_SIN_EXAMEN_UNICO =
  'Este trámite no tiene el examen único. Las categorías no se pueden cambiar desde acá.'

export const MENSAJE_EXAMEN_INCOMPLETO =
  'El examen tiene una pregunta incompleta. No se cambiaron las categorías.'

export const AVISO_CATEGORIAS_IGUALES = 'Esas ya son las categorías del examen.'

export const AVISO_CATEGORIAS_GUARDADAS =
  'Categorías guardadas. Si la persona ya tenía el examen en pantalla, tiene que recargar o volver a identificarse.'

export const AVISO_CATEGORIAS_NUEVAS =
  'Categorías guardadas. El examen ya está armado. La persona entra con su FUT, DNI y nombre.'

export function examenEstaAbierto(abierto: boolean | null | undefined) {
  return abierto !== false
}

export function esFaseExamen(value: string | null | undefined): value is FaseExamen {
  return FASES_EXAMEN.some((fase) => fase === value)
}

export function faseExamen(
  fase: string | null | undefined,
  abierto: boolean | null | undefined,
  estado: string,
): FaseExamen {
  if (esFaseExamen(fase)) {
    return fase
  }

  if (estadoExamen(estado) !== 'pendiente') {
    return 'preparado'
  }

  return examenEstaAbierto(abierto) ? 'en_curso' : 'preparado'
}

export function puedeRendirExamen(
  estado: string,
  abierto: boolean | null | undefined,
  fase?: string | null,
) {
  if (estadoExamen(estado) !== 'pendiente') {
    return false
  }

  if (fase === 'preparado' || fase === 'habilitado' || fase === 'pausado') {
    return false
  }

  if (fase === 'en_curso') {
    return true
  }

  return examenEstaAbierto(abierto)
}

export function puedeEditarCategorias(estado: string, fase?: string | null) {
  if (estadoExamen(estado) !== 'pendiente') {
    return false
  }

  return fase !== 'en_curso' && fase !== 'pausado'
}

export function identidadParcial(persona: { nombre: string; apellido: string; dni?: string | null }) {
  const nombre = persona.nombre.trim().split(' ')[0] ?? ''
  const inicial = persona.apellido.trim().charAt(0).toLocaleUpperCase('es-AR')
  const dni = (persona.dni ?? '').replace(/\D/g, '')
  const cola = dni.length >= 3 ? ` · DNI ···${dni.slice(-3)}` : ''

  return `${nombre} ${inicial}.${cola}`
}

export function numerosObligatoriosSinRespuesta(
  claves: readonly boolean[],
  elegidas: readonly (readonly number[])[],
) {
  const numeros: number[] = []

  for (let indice = 0; indice < claves.length; indice += 1) {
    if (claves[indice] && (elegidas[indice]?.length ?? 0) === 0) {
      numeros.push(indice + 1)
    }
  }

  return numeros
}

export function mensajeObligatorias(numeros: readonly number[]) {
  if (numeros.length === 0) {
    return null
  }

  return `Faltan preguntas obligatorias: ${numeros.join(', ')}. Respondelas para enviar el examen.`
}

export function recomendadoPorNota(puntaje: number) {
  return puntaje >= PUNTAJE_MINIMO_APROBACION
}

export function motivoSiSeAparta(puntaje: number, aprobado: boolean, motivo: string) {
  const texto = motivo.trim()

  if (aprobado === recomendadoPorNota(puntaje)) {
    return texto
  }

  if (texto.length < MOTIVO_MINIMO) {
    throw new Error(MENSAJE_DECISION_APARTADA)
  }

  return texto
}

export function copiaDeEntrega(elegidas: readonly (readonly number[])[]) {
  const copia: number[][] = []

  for (const indices of elegidas) {
    copia.push([...indices])
  }

  return copia
}

export function armarRectificaciones(
  preguntas: readonly { id: string; numero: number }[],
  anteriores: readonly (readonly number[])[],
  nuevas: readonly (readonly number[])[],
  motivos: Readonly<Record<string, string>>,
): RectificacionPlan[] {
  if (preguntas.length !== anteriores.length || preguntas.length !== nuevas.length) {
    throw new Error('La cantidad de respuestas no coincide con el examen')
  }

  const cambios: RectificacionPlan[] = []

  for (let indice = 0; indice < preguntas.length; indice += 1) {
    const pregunta = preguntas[indice]

    if (mismosIndices(anteriores[indice] ?? [], nuevas[indice] ?? [])) {
      continue
    }

    const motivo = (motivos[pregunta.id] ?? '').trim()

    if (motivo.length < MOTIVO_MINIMO) {
      throw new Error(`Escribí por qué corregís la pregunta ${pregunta.numero}`)
    }

    cambios.push({
      preguntaId: pregunta.id,
      anteriores: [...(anteriores[indice] ?? [])],
      nuevas: [...(nuevas[indice] ?? [])],
      motivo,
    })
  }

  return cambios
}

export function avisoAlCambiarAcceso(abierto: boolean, estado: string) {
  if (!abierto) {
    return 'Examen cerrado. La persona no puede responder hasta que lo abras.'
  }

  if (estadoExamen(estado) === 'pendiente') {
    return 'Examen abierto. La persona entra de nuevo con su FUT, DNI y nombre, o recarga la página.'
  }

  return 'Examen abierto. Ya fue enviado, así que no lo puede rendir de nuevo.'
}

export function textoPuedeRendir(abierto: boolean, estado: string) {
  const pendiente = estadoExamen(estado) === 'pendiente'

  if (!abierto && pendiente) {
    return 'Está cerrado. La persona no puede responder hasta que lo abras. Cerrar no corrige ni borra respuestas.'
  }

  if (!abierto) {
    return 'Está cerrado y ya fue enviado. Abrirlo no borra la corrección ni le deja rendirlo de nuevo.'
  }

  if (!pendiente) {
    return 'Está abierto, pero ya fue enviado. La persona ve el resultado y no lo puede rendir de nuevo.'
  }

  return 'Está abierto. La persona entra con su FUT, DNI y nombre. Si cambiás las categorías, tiene que recargar o volver a identificarse.'
}
