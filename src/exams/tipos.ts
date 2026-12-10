export type EstadoExamen = 'pendiente' | 'enviado' | 'corregido' | 'rendido'

export type ExamenVista = {
  id: string
  tipo: string
  estado: EstadoExamen
  puntaje: number | null
  aprobado: boolean
  abierto: boolean
}

export type FutVista = {
  id: string
  fut: string
  nombre: string
  apellido: string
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
}

export type PreguntaCorreccion = PreguntaVisible & {
  indiceCorrecta: number
  indicesCorrectas: number[]
  respuesta: number | null
  respuestasElegidas: number[]
  clave: boolean
}

export type ExamenVisible = {
  id: string
  fut: string
  tipo: string
  estado: EstadoExamen
  puntaje: number | null
  aprobado: boolean
  abierto: boolean
  preguntas: PreguntaVisible[]
}

export type ExamenCorreccion = Omit<ExamenVisible, 'preguntas'> & {
  preguntas: PreguntaCorreccion[]
  mixto: boolean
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
