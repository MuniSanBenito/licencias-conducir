'use client'

import { flexRender } from '@tanstack/react-table'
import { getCoreRowModel, useLegacyTable, type LegacyColumnDef } from '@tanstack/react-table/legacy'
import Link from 'next/link'
import { twJoin } from 'tailwind-merge'

export type FilaCategoria = {
  id: string
  nombre: string
  cantidad: number
  alcance: string
  orden: number
  estado: string
  claseEstado: string
  href: string
}

const COLUMNAS: LegacyColumnDef<FilaCategoria>[] = [
  { accessorKey: 'nombre', header: 'Nombre' },
  { accessorKey: 'cantidad', header: 'Preguntas' },
  { accessorKey: 'alcance', header: 'En el examen' },
  { accessorKey: 'orden', header: 'Orden' },
  {
    accessorKey: 'estado',
    header: 'Estado',
    cell: function Estado(info) {
      const fila = info.row.original

      return <span className={twJoin('badge', fila.claseEstado)}>{fila.estado}</span>
    },
  },
  {
    id: 'editar',
    header: 'Acción',
    cell: function Editar(info) {
      return (
        <Link className="btn btn-outline btn-sm" href={info.row.original.href}>
          Editar
        </Link>
      )
    },
  },
]

export function TablaCategorias({ filas }: { filas: FilaCategoria[] }) {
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
