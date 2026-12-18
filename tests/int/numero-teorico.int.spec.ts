import { siguienteNumeroTeorico } from '@/exams/numero-teorico'
import { describe, expect, it } from 'vitest'

describe('número teórico del examen', () => {
  it('da números consecutivos sin repetir, también en simultáneo', async () => {
    const primero = await siguienteNumeroTeorico()
    const siguientes = await Promise.all([
      siguienteNumeroTeorico(),
      siguienteNumeroTeorico(),
      siguienteNumeroTeorico(),
      siguienteNumeroTeorico(),
    ])

    expect(new Set([primero, ...siguientes]).size).toBe(5)
    expect([...siguientes].sort(function porNumero(a, b) { return a - b })).toEqual([
      primero + 1,
      primero + 2,
      primero + 3,
      primero + 4,
    ])
  })
})
