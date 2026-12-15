import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { payloadCloudPlugin } from '@payloadcms/payload-cloud'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig, type Payload } from 'payload'
import { es } from 'payload/i18n/es'
import sharp from 'sharp'
import { fileURLToPath } from 'url'
import { DATABASE_URI, PAYLOAD_SECRET } from './config'
import { DISPLAY_DATE_FORMAT } from './constants/fechas'
import { asegurarCategoriasExamen } from './exams/categorias-examen'
import { asegurarDatosLocales } from './exams/datos-locales'
import { Archivo } from './payload/collections/archivo'
import { Ciudadano } from './payload/collections/ciudadano'
import { DiaInhabil } from './payload/collections/dia-inhabil'
import { Dev } from './payload/collections/dev'
import { CategoriaExamen } from './payload/collections/categoria-examen'
import { Examen } from './payload/collections/examen'
import { Puesto } from './payload/collections/puesto'
import { Fut } from './payload/collections/fut'
import { HorarioPsicofisicoExcepcion } from './payload/collections/horario-psicofisico-excepcion'
import { ImagenPregunta } from './payload/collections/imagen-pregunta'
import { Pregunta } from './payload/collections/pregunta'
import { TurnoCurso } from './payload/collections/turno-curso'
import { TurnoPsicofisico } from './payload/collections/turno-psicofisico'
import { Usuario } from './payload/collections/usuario'
import { MensajesWp } from './payload/globals/mensajes-wp'
import { createStoragePlugin } from './payload/plugins/storage'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const storagePlugin = createStoragePlugin()

function createDatabaseAdapter() {
  if (DATABASE_URI.startsWith('mongodb://') || DATABASE_URI.startsWith('mongodb+srv://')) {
    return mongooseAdapter({ url: DATABASE_URI })
  }

  if (DATABASE_URI.startsWith('file:')) {
    return sqliteAdapter({
      client: { url: DATABASE_URI },
      idType: 'uuid',
      push: process.env.NODE_ENV !== 'production',
    })
  }

  if (!DATABASE_URI) {
    throw new Error(
      'Falta DATABASE_URI o DATABASE_URL. En Coolify tiene que estar disponible durante el build.',
    )
  }

  throw new Error('DATABASE_URI tiene que ser mongodb://, mongodb+srv:// o file: para SQLite local')
}

export default buildConfig({
  admin: {
    user: Dev.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    avatar: 'default',
    theme: 'light',
    dateFormat: DISPLAY_DATE_FORMAT,
    meta: {
      titleSuffix: '| Licencias San Benito',
    },
    components: {
      graphics: {
        Logo: '/payload/brand/logo#Logo',
        Icon: '/payload/brand/icon#Icon',
      },
    },
  },
  collections: [
    Dev,
    Archivo,
    Usuario,
    Ciudadano,
    DiaInhabil,
    HorarioPsicofisicoExcepcion,
    TurnoCurso,
    TurnoPsicofisico,
    Fut,
    Pregunta,
    ImagenPregunta,
    CategoriaExamen,
    Examen,
    Puesto,
  ],
  globals: [MensajesWp],
  editor: lexicalEditor(),
  secret: PAYLOAD_SECRET,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: createDatabaseAdapter(),
  sharp,
  plugins: storagePlugin ? [payloadCloudPlugin(), storagePlugin] : [payloadCloudPlugin()],
  onInit: async function alIniciar(payload: Payload) {
    await asegurarCategoriasExamen(payload)
    await asegurarDatosLocales(payload)
  },
  i18n: {
    fallbackLanguage: 'es',
    supportedLanguages: {
      es,
    },
  },
  endpoints: [
    {
      method: 'get',
      path: '/psicofisico',
      handler: async (req) => {
        const mensajes = await req.payload.findGlobal({
          slug: 'mensajes-wp',
          req,
        })

        console.log('mensajes', mensajes)

        if (!mensajes.mensajes_psicofisico) {
          return Response.json(
            {
              error: 'No se encontraron mensajes para Psicofísico',
            },
            { status: 404 },
          )
        }

        const res = {
          mensajes: mensajes.mensajes_psicofisico.map((mensaje) => mensaje.mensaje),
        }
        console.log('response', res)

        return Response.json(res)
      },
    },
  ],
})
