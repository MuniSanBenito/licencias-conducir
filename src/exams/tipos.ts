export type EstadoExamen = 'pendiente' | 'enviado' | 'corregido' | 'rendido'

export type ExamenVista = {
  id: string
  tipo: string
  estado: EstadoExamen
  numeroTeorico: number | null
  puntaje: number | null
  aprobado: boolean
  abierto: boolean
  fase: 'preparado' | 'habilitado' | 'en_curso' | 'pausado'
  puesto: string | null
  respondidas: number
  total: number
  actividadEn: string | null
}

export type FutVista = {
  id: string
  fut: string
  nombre: string
  apellido: string
  dni: string | null
  categorias: string[]
  examenes: ExamenVista[]
}

export type PreguntaVisible = {
  id: string
  enunciado: string
  opciones: string[]
  categoria: string | null
  varias: boolean
  imagenUrl: string | null
  obligatoria: boolean
  seleccion: string
}

export type PreguntaCorreccion = PreguntaVisible & {
  indiceCorrecta: number
  indicesCorrectas: number[]
  respuesta: number | null
  respuestasElegidas: number[]
  respuestasOriginales: number[] | null
  clave: boolean
}

export type RectificacionVista = {
  preguntaId: string
  anteriores: number[]
  nuevas: number[]
  motivo: string
  responsableNombre: string
  fecha: string
}

export type ExamenVisible = {
  id: string
  fut: string
  tipo: string
  estado: EstadoExamen
  numeroTeorico: number | null
  puntaje: number | null
  aprobado: boolean
  abierto: boolean
  fase: 'preparado' | 'habilitado' | 'en_curso' | 'pausado'
  preguntas: PreguntaVisible[]
}

export type ExamenCorreccion = Omit<ExamenVisible, 'preguntas'> & {
  preguntas: PreguntaCorreccion[]
  mixto: boolean
  entregaConservada: boolean
  puntajeInicial: number | null
  motivoDecision: string | null
  rectificaciones: RectificacionVista[]
}

export type SesionExamen = {
  id: string
  fut: string
  apellido: string
  nombre: string
  dni: string | null
  fase: 'preparado' | 'habilitado' | 'en_curso' | 'pausado'
  puesto: string | null
  respondidas: number
  total: number
  actividadEn: string | null
}

export type PreguntaBancoVista = {
  id: string
  tipo: string
  enunciado: string
  esClave: boolean
  activa: boolean
  imagenUrl: string | null
  opciones: { texto: string; esCorrecta: boolean }[]
}

export type ExamenPresentado = {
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

export type PaginaExamenesPresentados = {
  filas: ExamenPresentado[]
  pagina: number
  totalPaginas: number
  total: number
}
