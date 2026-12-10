import { etiquetaTipo, nombresDeCategorias } from '@/exams/reglas'
import type { PreguntaBancoVista } from '@/exams/tipos'
import Link from 'next/link'
import { FormularioPregunta } from '../organisms/formulario-pregunta'
import { TablaPreguntas, type FilaPregunta } from '../organisms/tabla-preguntas'

function filasDe(preguntas: readonly PreguntaBancoVista[], nombres: Readonly<Record<string, string>>) {
  const filas: FilaPregunta[] = []

  for (const pregunta of preguntas) {
    let correctas = 0

    for (const opcion of pregunta.opciones) {
      if (opcion.esCorrecta) {
        correctas += 1
      }
    }

    filas.push({
      id: pregunta.id,
      enunciado: pregunta.enunciado,
      tipo: etiquetaTipo(pregunta.tipo, nombres),
      marca: pregunta.esClave ? 'Clave' : '',
      respuestas: correctas > 1 ? 'Varias' : 'Una',
      imagen: pregunta.imagenUrl ? 'Sí' : 'No',
      estado: pregunta.activa ? 'Activa' : 'Inactiva',
      claseEstado: pregunta.activa ? 'badge-success' : 'badge-ghost',
      href: `/preguntas/${pregunta.id}`,
    })
  }

  return filas
}

export function PreguntasPage({
  preguntas,
  categorias,
}: {
  preguntas: PreguntaBancoVista[]
  categorias: { slug: string; nombre: string }[]
}) {
  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6" aria-labelledby="preguntas-heading">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <section className="max-w-3xl">
          <h2 id="preguntas-heading" className="text-xl font-bold">
            Preguntas
          </h2>
          <p className="mt-2 text-sm leading-relaxed opacity-70">
            El banco alimenta los exámenes que se generen de ahora en más. Una pregunta clave no puede estar mal. Si
            marcás más de una correcta, quien rinde puede elegir varias. La imagen es opcional.
          </p>
        </section>
        <Link className="btn btn-primary" href="/preguntas/nueva">
          Nueva pregunta
        </Link>
      </header>

      {preguntas.length === 0 ? (
        <p>Todavía no hay preguntas en el banco.</p>
      ) : (
        <article className="card card-border bg-base-100">
          <section className="card-body">
            <TablaPreguntas filas={filasDe(preguntas, nombresDeCategorias(categorias))} />
          </section>
        </article>
      )}
    </section>
  )
}

export function EditorPreguntaPage({
  pregunta,
  categorias,
}: {
  pregunta?: PreguntaBancoVista
  categorias: { slug: string; nombre: string; activa: boolean }[]
}) {
  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-6" aria-labelledby="editor-pregunta-heading">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="editor-pregunta-heading" className="text-xl font-bold">
          {pregunta ? 'Editar pregunta' : 'Nueva pregunta'}
        </h2>
        <Link className="btn btn-ghost" href="/preguntas">
          Volver
        </Link>
      </header>
      <article className="card card-border bg-base-100">
        <section className="card-body">
          <FormularioPregunta key={pregunta?.id ?? 'nueva'} pregunta={pregunta} categorias={categorias} />
        </section>
      </article>
    </section>
  )
}
