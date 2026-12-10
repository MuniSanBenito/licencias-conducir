import { seccionesPorCategoria } from '@/exams/presentados'
import { etiquetaTipo } from '@/exams/reglas'
import type { PreguntaCorreccion } from '@/exams/tipos'
import { twJoin } from 'tailwind-merge'

function letraOpcion(indice: number) {
  return String.fromCharCode(65 + indice)
}

export function VistaExamenEvaluador({
  preguntas,
  nombres,
}: {
  preguntas: PreguntaCorreccion[]
  nombres?: Readonly<Record<string, string>>
}) {
  return (
    <section className="flex flex-col gap-10" aria-label="Preguntas del examen">
      {seccionesPorCategoria(preguntas).map((seccion) => (
        <section
          key={seccion.categoria ?? 'resto'}
          className="flex flex-col gap-4"
          aria-labelledby={seccion.categoria ? `correccion-categoria-${seccion.categoria}` : undefined}
        >
          {seccion.categoria ? (
            <header className="flex items-end justify-between gap-4 border-b border-base-300 pb-3">
              <h3 id={`correccion-categoria-${seccion.categoria}`} className="text-xl font-bold">
                {etiquetaTipo(seccion.categoria, nombres)}
              </h3>
              <p className="badge badge-neutral">{seccion.preguntas.length} preguntas</p>
            </header>
          ) : null}
          {seccion.preguntas.map((pregunta) => {
            const numero = preguntas.indexOf(pregunta) + 1

            return (
              <article key={pregunta.id} className="card card-border bg-base-100">
                <section className="card-body gap-4">
                  <h4 className="flex items-start gap-4 text-lg font-semibold leading-relaxed">
                    <span className="badge badge-neutral badge-lg mt-0.5 shrink-0" aria-hidden="true">
                      {numero}
                    </span>
                    {pregunta.enunciado}
                    {pregunta.clave ? <strong className="badge badge-outline">Clave</strong> : null}
                  </h4>
                  {pregunta.imagenUrl ? (
                    <img
                      src={pregunta.imagenUrl}
                      alt="Imagen de la pregunta"
                      className="max-h-64 w-auto rounded-box border border-base-300"
                    />
                  ) : null}
                  <ol className="flex flex-col gap-3">
                    {pregunta.opciones.map((opcion, opcionIndice) => {
                      const correcta = pregunta.indicesCorrectas.includes(opcionIndice)

                      return (
                        <li
                          key={`${pregunta.id}-${opcionIndice}`}
                          className={twJoin(
                            'flex min-h-14 items-center gap-4 rounded-box border px-4 py-3',
                            correcta ? 'border-neutral bg-base-200' : 'border-base-300',
                          )}
                        >
                          <span className="badge badge-ghost font-mono" aria-hidden="true">
                            {letraOpcion(opcionIndice)}
                          </span>
                          <span className="leading-snug">{opcion}</span>
                          {correcta ? <strong className="badge badge-neutral badge-outline">Correcta</strong> : null}
                        </li>
                      )
                    })}
                  </ol>
                </section>
              </article>
            )
          })}
        </section>
      ))}
    </section>
  )
}
