'use client'

import { flexRender } from '@tanstack/react-table'
import { getCoreRowModel, useLegacyTable, type LegacyColumnDef } from '@tanstack/react-table/legacy'
import Link from 'next/link'
import { twJoin } from 'tailwind-merge'

export type FilaTablaExamen = {
  id: string
  fut: string
  apellido: string
  nombre: string
  categorias: string
  estado: string
  claseEstado: string
  presentado: string
  href: string
}

const COLUMNAS: LegacyColumnDef<FilaTablaExamen>[] = [
  { accessorKey: 'fut', header: 'FUT' },
  { accessorKey: 'apellido', header: 'Apellido' },
  { accessorKey: 'nombre', header: 'Nombre' },
  { accessorKey: 'categorias', header: 'Categorías' },
  {
    accessorKey: 'estado',
    header: 'Estado',
    cell: function Estado(info) {
      const fila = info.row.original

      return <span className={twJoin('badge', fila.claseEstado)}>{fila.estado}</span>
    },
  },
  { accessorKey: 'presentado', header: 'Presentado' },
  {
    id: 'corregir',
    header: 'Acción',
    cell: function Corregir(info) {
      const fila = info.row.original

      return (
        <section className="flex items-center gap-2">
          <Link className="btn btn-primary btn-sm" href={fila.href}>
            Corregir
          </Link>
          <Link className="btn btn-outline btn-sm" href={`/examenes/${encodeURIComponent(fila.fut)}`}>
            Ver trámite
          </Link>
        </section>
      )
    },
  },
]

export function TablaExamenesPresentados({ filas }: { filas: FilaTablaExamen[] }) {
  const tabla = useLegacyTable({
    data: filas,
    columns: COLUMNAS,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <section className="overflow-x-auto">
      <table className="table">
        <thead>
          {tabla.getHeaderGroups().map((grupo) => (
            <tr key={grupo.id}>
              {grupo.headers.map((header) => (
                <th key={header.id} scope="col">
                  {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {tabla.getRowModel().rows.map((fila) => (
            <tr key={fila.original.id}>
              {fila.getVisibleCells().map((celda) => (
                <td key={celda.id}>{flexRender(celda.column.columnDef.cell, celda.getContext())}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
