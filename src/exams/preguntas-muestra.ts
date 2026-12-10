import type { TipoExamen } from './reglas'

export type OpcionMuestra = {
  texto: string
  esCorrecta: boolean
}

export type PreguntaMuestra = {
  tipo: TipoExamen
  enunciado: string
  opciones: OpcionMuestra[]
}

// Fictional local fixtures so the exam desk can be tried without the municipal bank.
export const PREGUNTAS_MUESTRA: PreguntaMuestra[] = [
  {
    tipo: 'general',
    enunciado: 'Ante un semáforo en rojo, el conductor debe:',
    opciones: [
      { texto: 'Detenerse antes de la línea', esCorrecta: true },
      { texto: 'Avanzar si no vienen peatones', esCorrecta: false },
      { texto: 'Tocar bocina y seguir', esCorrecta: false },
    ],
  },
  {
    tipo: 'general',
    enunciado: 'El cinturón de seguridad corresponde usarlo:',
    opciones: [
      { texto: 'Solo en ruta', esCorrecta: false },
      { texto: 'A todos los ocupantes del vehículo', esCorrecta: true },
      { texto: 'Solo a quien conduce', esCorrecta: false },
    ],
  },
  {
    tipo: 'general',
    enunciado: 'En una esquina sin señalización, tiene prioridad:',
    opciones: [
      { texto: 'El vehículo más grande', esCorrecta: false },
      { texto: 'Quien llega último', esCorrecta: false },
      { texto: 'Quien se aproxima por la derecha', esCorrecta: true },
    ],
  },
  {
    tipo: 'motos',
    enunciado: 'Para circular en moto, el casco debe estar:',
    opciones: [
      { texto: 'Abrochado y en condiciones', esCorrecta: true },
      { texto: 'Colgado del brazo', esCorrecta: false },
      { texto: 'Guardado bajo el asiento', esCorrecta: false },
    ],
  },
  {
    tipo: 'motos',
    enunciado: 'Circular entre dos filas de autos detenidos:',
    opciones: [
      { texto: 'Está permitido a cualquier velocidad', esCorrecta: false },
      { texto: 'No corresponde como forma habitual de avance', esCorrecta: true },
      { texto: 'Es obligatorio en avenidas', esCorrecta: false },
    ],
  },
  {
    tipo: 'motos',
    enunciado: 'De noche, la moto debe circular con:',
    opciones: [
      { texto: 'Luces apagadas para no encandilar', esCorrecta: false },
      { texto: 'Solo la luz de freno', esCorrecta: false },
      { texto: 'Las luces de posición y la delantera encendidas', esCorrecta: true },
    ],
  },
  {
    tipo: 'autos',
    enunciado: 'La distancia de seguimiento con el vehículo de adelante debe:',
    opciones: [
      { texto: 'Alcanzar para frenar sin chocar', esCorrecta: true },
      { texto: 'Ser de un metro en ruta', esCorrecta: false },
      { texto: 'Reducirse al máximo para que nadie se meta', esCorrecta: false },
    ],
  },
  {
    tipo: 'autos',
    enunciado: 'Antes de cambiar de carril, el conductor debe:',
    opciones: [
      { texto: 'Señalizar y mirar los espejos y el punto ciego', esCorrecta: true },
      { texto: 'Acelerar sin mirar', esCorrecta: false },
      { texto: 'Frenar en el medio del carril', esCorrecta: false },
    ],
  },
  {
    tipo: 'autos',
    enunciado: 'Estacionar en una esquina corresponde:',
    opciones: [
      { texto: 'Sobre el cruce peatonal si es un minuto', esCorrecta: false },
      { texto: 'Fuera de la esquina y de la senda peatonal', esCorrecta: true },
      { texto: 'En doble fila si quedan las balizas', esCorrecta: false },
    ],
  },
  {
    tipo: 'otros',
    enunciado: 'Un vehículo de transporte de pasajeros no debe:',
    opciones: [
      { texto: 'Respetar las paradas', esCorrecta: false },
      { texto: 'Llevar pasajeros por encima de la capacidad', esCorrecta: true },
      { texto: 'Detenerse con las puertas cerradas', esCorrecta: false },
    ],
  },
  {
    tipo: 'otros',
    enunciado: 'La carga de un vehículo tiene que ir:',
    opciones: [
      { texto: 'Sujeta y sin tapar luces ni patente', esCorrecta: true },
      { texto: 'Apoyada en la puerta, aunque sobresalga', esCorrecta: false },
      { texto: 'Suelta si el viaje es corto', esCorrecta: false },
    ],
  },
  {
    tipo: 'otros',
    enunciado: 'Quien conduce un vehículo de gran porte debe:',
    opciones: [
      { texto: 'Ignorar los tiempos de descanso', esCorrecta: false },
      { texto: 'Ceder el paso solo en ruta', esCorrecta: false },
      { texto: 'Tener presente el mayor espacio de frenado', esCorrecta: true },
    ],
  },
]
