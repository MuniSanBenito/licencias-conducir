import {
  CATALOGO_INICIAL,
  categoriasElegibles,
  etiquetaExamen,
  nombresDeCategorias,
  TIPO_EXAMEN_UNICO,
  type CategoriaCatalogo,
} from '@/exams/reglas'
import type { ExamenCorreccion } from '@/exams/tipos'
import Link from 'next/link'
import { AgregarCategoriaFaltante } from '../organisms/agregar-categoria-faltante'
import { CorregirExamenForm } from '../organisms/corregir-examen-form'
import { VistaExamenEvaluador } from '../organisms/vista-examen-evaluador'

export function CorregirExamenPage({
  examen,
  categorias = null,
  catalogo = CATALOGO_INICIAL,
}: {
  examen: ExamenCorreccion
  categorias?: string[] | null
  catalogo?: readonly CategoriaCatalogo[]
}) {
  const nombres = nombresDeCategorias(catalogo)
  const pendiente = examen.estado === 'pendiente'
  const decision = examen.estado === 'corregido' || examen.estado === 'rendido' ? examen.aprobado : null

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6" aria-labelledby="corregir-heading">
      <header className="flex items-end justify-between gap-4">
        <section className="flex flex-col gap-2">
          <p className="badge badge-neutral badge-outline w-fit">FUT {examen.fut}</p>
          <h2 id="corregir-heading" className="text-2xl font-bold">
            {pendiente ? etiquetaExamen(examen.tipo, nombres) : `Corregir ${etiquetaExamen(examen.tipo, nombres)}`}
          </h2>
        </section>
        <Link className="btn btn-ghost" href={`/examenes/${encodeURIComponent(examen.fut)}`}>
          Volver
        </Link>
      </header>

      {pendiente ? (
        <>
          <article className="alert alert-info" role="status">
            <p>
              El postulante todavía no envió este examen. Podés ver las preguntas y la clave. La corrección se habilita
              cuando lo envíe.
            </p>
          </article>
          <VistaExamenEvaluador preguntas={examen.preguntas} nombres={nombres} />
        </>
      ) : (
        <>
          {examen.tipo === TIPO_EXAMEN_UNICO && categorias ? (
            <AgregarCategoriaFaltante
              fut={examen.fut}
              categorias={categorias}
              elegibles={categoriasElegibles(catalogo)}
            />
          ) : null}
          <p className="text-sm opacity-70">
            La entrega queda aparte de la corrección. Podés cambiar cualquier respuesta, también una clave, y el sistema
            recalcula la nota. Las notas o comentarios al decidir son opcionales.
          </p>
          <CorregirExamenForm
            fut={examen.fut}
            numeroTeorico={examen.numeroTeorico}
            preguntas={examen.preguntas}
            decision={examen.mixto ? null : decision}
            entregaConservada={examen.entregaConservada}
            puntajeInicial={examen.puntajeInicial}
            motivoDecision={examen.motivoDecision}
            rectificaciones={examen.rectificaciones}
            nombres={nombres}
          />
        </>
      )}
    </section>
  )
}
