import { etiquetasCategorias, nombresDeCategorias, type CategoriaCatalogo } from '@/exams/reglas'
import type { FutVista } from '@/exams/tipos'
import { SalirTablet } from '../molecules/salir-tablet'
import { ListaExamenesPostulante } from '../organisms/lista-examenes-postulante'
import { PortalPostulante } from './portal-postulante'

export function ExamenesPostulantePage({
  fut,
  catalogo,
}: {
  fut: FutVista
  catalogo?: CategoriaCatalogo[]
}) {
  const nombres = catalogo ? nombresDeCategorias(catalogo) : undefined
  return (
    <PortalPostulante>
      <header className="flex items-end justify-between gap-4">
        <section>
          <p className="text-sm opacity-70">FUT</p>
          <h1 className="text-2xl font-bold">{fut.fut}</h1>
          <p>
            {fut.apellido}, {fut.nombre} · {etiquetasCategorias(fut.categorias, nombres)}
          </p>
        </section>
        <SalirTablet etiqueta="Salir" />
      </header>
      <ListaExamenesPostulante
        fut={fut.fut}
        examenes={fut.examenes}
        categorias={fut.categorias}
        catalogo={catalogo}
        nombres={nombres}
      />
    </PortalPostulante>
  )
}
