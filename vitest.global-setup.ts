import { MongoMemoryReplSet } from 'mongodb-memory-server'
import { unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const RUTA_URI = join(tmpdir(), 'licencias-conducir-mongo-uri')

let servidor: MongoMemoryReplSet | undefined

export async function setup() {
  const uri = process.env.DATABASE_URI_TEST || (await uriEnMemoria())
  writeFileSync(RUTA_URI, uri)
}

async function uriEnMemoria() {
  servidor = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
  })

  return servidor.getUri()
}

export async function teardown() {
  if (servidor) {
    await servidor.stop()
  }

  try {
    unlinkSync(RUTA_URI)
  } catch {
    // The file is only a handoff to the test workers.
  }
}
