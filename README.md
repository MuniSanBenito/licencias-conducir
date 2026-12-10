# Turnero de Licencias de Conducir
## Municipalidad de San Benito

Proyecto enfocado en un **MVP de turnero** para el área de Licencias. El alcance actual prioriza agenda, asignación y seguimiento operativo de turnos.

## Alcance del Producto

- **Turnero**: agenda operativa de curso y psicofísico. El código sigue en el repo.
- **Exámenes teóricos**: el FUT es el identificador único del trámite y es solo un número. Las categorías a rendir (`motos`, `autos`, `otros`) son selección múltiple. El primer examen incluye las preguntas generales y las de cada categoría elegida. Quien rinde entra sin cuenta con FUT, DNI, nombre y apellido. Si el FUT no existe, lo crea y empieza. El personal logueado busca el FUT o recorre los exámenes presentados, del más nuevo al más viejo y de a una página. Cada FUT arranca con un solo examen y las categorías se ven adentro. Si ese examen ya fue presentado y faltó una categoría, el evaluador suma un examen nuevo, solo con esa categoría, y el presentado no cambia. Corrige las respuestas y define si está aprobado o desaprobado.
- **Local**: para pruebas, `DATABASE_URI=file:./data/local.db` usa SQLite. No hace falta Mongo ni storage remoto. El usuario local sale de `LOCAL_USER_EMAIL` y `LOCAL_USER_PASSWORD` en `.env`.

## Stack y Arquitectura

- **Framework**: Next.js 15
- **CMS**: Payload CMS 3.0
- **Lenguaje**: TypeScript
- **UI**: daisyUI + Tailwind CSS (solo para layout)
- **Base de datos**: MongoDB en el entorno municipal. SQLite (`file:`) para pruebas locales.
- **Runtime**: Bun

```text
src/
├── app/             # Rutas y layouts (App Router)
├── payload/         # Configuración de Payload y colecciones
├── web/             # Capa de interfaz y componentes
│   └── ui/          # Atomic Design
└── constants/       # Constantes y configuraciones estáticas
```

## Inicio Rápido

1. Instalar dependencias:
   ```bash
   bun install
   ```
2. Configurar `.env` con:
   - `DATABASE_URI` (`file:./data/local.db` en local, o `mongodb://` / `mongodb+srv://`)
   - `PAYLOAD_SECRET`
   - `NEXT_PUBLIC_SERVER_URL`
   - `LOCAL_USER_EMAIL` y `LOCAL_USER_PASSWORD` (solo la base `file:`, para entrar al escritorio y al admin)
3. Levantar entorno de desarrollo:
   ```bash
   bun dev
   ```

## Convenciones y Reglas

Las reglas técnicas y de contribución obligatorias están en [AGENTS.md](AGENTS.md).

## Seguridad de la Información

Este repositorio es público y pertenece a la Municipalidad de San Benito, Entre Ríos.  
Queda estrictamente prohibido publicar información sensible en código, commits, issues o documentación.

- No subir credenciales, secretos, tokens, contraseñas o claves privadas.
- No incluir datos personales sensibles de ciudadanos o personal municipal.
- No exponer archivos `.env` ni configuraciones con valores reales.
- Usar siempre valores de ejemplo, datos ficticios o mecanismos de variables de entorno.

---
© 2026 Municipalidad de San Benito
