import { IdentificarPostulanteForm } from '../organisms/identificar-postulante-form'
import { PortalPostulante } from './portal-postulante'

export function IdentificarPostulantePage({ elegibles }: { elegibles: { slug: string; nombre: string }[] }) {
  return (
    <PortalPostulante>
      <header>
        <h1 className="text-2xl font-bold">Examen teórico</h1>
        <p className="mt-2 text-sm opacity-70">
          Ingresá el número de FUT, el DNI, el apellido y el nombre. Si el FUT no existe, se crea el examen en el momento.
        </p>
      </header>
      <article className="card card-border bg-base-100">
        <section className="card-body">
          <IdentificarPostulanteForm elegibles={elegibles} />
        </section>
      </article>
    </PortalPostulante>
  )
}
