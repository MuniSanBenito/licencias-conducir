# Turnero de Licencias de Conducir
## Municipalidad de San Benito

Proyecto enfocado en un **MVP de turnero** para el área de Licencias. El alcance actual prioriza agenda, asignación y seguimiento operativo de turnos.

## Alcance del Producto

- **Turnero**: agenda operativa de curso y psicofísico. El código sigue en el repo.
- **Exámenes teóricos**: el FUT es el identificador único del trámite y es solo un número. Las categorías a rendir (`general`, `motos`, `autos`, `otros`) son selección múltiple. El primer examen incluye las preguntas de cada categoría elegida; no hay ninguna categoría obligatoria ni automática. El personal genera un código de un solo uso para cada tablet. Al usarlo, esa tablet queda habilitada hasta que la deshabiliten. Ahí la persona carga FUT, DNI, nombre, apellido, domicilio y categorías y empieza el examen. Si el FUT ya existe, tiene que coincidir el DNI y las categorías de esa pantalla no lo cambian. El examen nace preparado y pasa a en curso al identificarse. Las preguntas obligatorias no se pueden dejar en blanco. El resto puede quedar en blanco, con aviso, y cuenta como no acertado. Las respuestas se guardan solas y se recuperan si la tablet se recarga. El instructor puede pausar y reanudar. Al enviar, la tablet sigue habilitada y deja de mostrar los datos de la persona. La entrega original y su nota quedan aparte de la corrección. El instructor puede corregir cualquier respuesta, también una clave, y queda registrado el valor anterior, el nuevo, el responsable y la fecha, sin pedir un motivo por cada cambio. El 90 % es orientativo: la decisión puede apartarse sin justificarla y las notas o comentarios al decidir son opcionales. En el panel de corrección, las preguntas incorrectas se resaltan en vivo según la respuesta marcada en pantalla. Al guardar la corrección, el sistema asigna un número teórico consecutivo global (el siguiente, sin repetir) que no cambia al re-corregir y se muestra en el panel y en el trámite para copiarlo en la planilla antes de firmar. Una clave incorrecta o en blanco impide aprobar hasta que se corrija. Cada FUT arranca con un solo examen. Si ese examen ya fue presentado y faltó una categoría, el evaluador suma un examen nuevo, solo con esa categoría, y el presentado no cambia. El papel sigue como respaldo hasta que el municipio compare, en un piloto, los tiempos de preparación y corrección, las diferencias de nota y si se pierde alguna respuesta.
- **Acceso**: hay dos cuentas distintas. El administrador entra a `/admin` (colección Dev). El evaluador entra a `/login` y usa el escritorio (colección Usuario). El primer administrador se crea al abrir `/admin` con la base vacía. Desde ahí, en Usuarios, se dan de alta los evaluadores. Un evaluador no entra al panel ni puede crear cuentas.

## Stack y Arquitectura

- **Framework**: Next.js 15
- **CMS**: Payload CMS 3.0
- **Lenguaje**: TypeScript
- **UI**: daisyUI + Tailwind CSS (solo para layout)
- **Base de datos**: MongoDB (`mongodb://` o `mongodb+srv://`).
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
   - `DATABASE_URI` (`mongodb://` o `mongodb+srv://`). Es la única variable que usa la app. Si Coolify la inyecta como `DATABASE_URL`, también se acepta, y tiene que estar disponible durante el build.
   - `PAYLOAD_SECRET`
   - `NEXT_PUBLIC_SERVER_URL`
3. Levantar entorno de desarrollo:
   ```bash
   bun dev
   ```
4. Abrir `/admin`. Si la base no tiene administradores, Payload pide crear el primero. Con esa cuenta, en Usuarios, crear el evaluador que va a entrar por `/login`.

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
