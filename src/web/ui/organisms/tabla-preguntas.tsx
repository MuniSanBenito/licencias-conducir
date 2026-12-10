'use client'

import { flexRender } from '@tanstack/react-table'
import { getCoreRowModel, useLegacyTable, type LegacyColumnDef } from '@tanstack/react-table/legacy'
import Link from 'next/link'
import { twJoin } from 'tailwind-merge'

export type FilaPregunta = {
  id: string
  enunciado: string
  tipo: string
  marca: string
  respuestas: string
  imagen: string
  estado: string
  claseEstado: string
  href: string
}

const COLUMNAS: LegacyColumnDef<FilaPregunta>[] = [
  { accessorKey: 'enunciado', header: 'Enunciado' },
  { accessorKey: 'tipo', header: 'Tipo' },
  { accessorKey: 'marca', header: 'Clave' },
  { accessorKey: 'respuestas', header: 'Respuestas' },
  { accessorKey: 'imagen', header: 'Imagen' },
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

export function TablaPreguntas({ filas }: { filas: FilaPregunta[] }) {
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
