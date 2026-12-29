# Jellyfin Custom · Web

Frontend de `DoxCode/jellyfin-custom-web` basado en `jellyfin/jellyfin-web` (`v12.4`, paquete `12.4.0`). Ejecuta los comandos desde la raíz de este repositorio.

## Antes de editar

- Comprueba `git rev-parse --show-toplevel`, `git status -sb`, `git branch -vv` y `git remote -v`. Conserva los cambios existentes. `origin` es el fork y el remoto `upstream` es el oficial.
- Desarrolla en `custom` o en una rama de trabajo acordada. Reserva `master` para versiones aprobadas y la rama local `upstream` para tags oficiales exactos. Requiere autorización expresa para commits, pushes, eliminación de ramas, operaciones destructivas, publicaciones y despliegues.
- Si está disponible, consulta [la guía general](../AGENTS.md). Lee la guía del otro repositorio antes de intervenir en él. La API pertenece a Server y Docker a Packaging. Nunca edites la copia `packaging/jellyfin-web`.

## Dónde intervenir

- Sigue `CONTRIBUTING.md`. Webpack entra por `src/index.jsx`. Revisa `src/RootApp.tsx` para proveedores globales y `src/RootAppRouter.tsx` para el enrutamiento hash con React Router 6.30.4.
- En `src/apps/`, elige `legacy` para la interfaz clásica y TV, `modern` para la interfaz moderna, `dashboard` para administración y `wizard` para configuración inicial. Modern reutiliza vistas heredadas. Limita los componentes MUI 6.5.0 a Modern y Dashboard.
- Sitúa rutas en `routes/` y agrupa cada funcionalidad en `features/` dentro de su aplicación. Reserva `src/components/`, `src/hooks/` y `src/utils/` para código compartido. Crea páginas React sobre `src/components/Page.tsx`. Mantén las importaciones dinámicas principalmente a nivel de página.
- Conserva los estilos locales junto a su funcionalidad. Revisa `src/styles/` y `src/themes/` para CSS, SCSS y temas compartidos. Verifica la compatibilidad con los navegadores antiguos definidos en `browserslist` y con el foco y la navegación por mando en TV.
- Los reproductores se cargan como plugins en `src/plugins/`, entre ellos `htmlVideoPlayer` y `htmlAudioPlayer`. Respeta las sustituciones de clientes nativos y la integración con componentes heredados.

## Código y API

- Usa TypeScript 5.9.3 estricto para código nuevo y React 18.3.1 para vistas. Prefiere imports directos a globales heredados. Sigue `.editorconfig`, `eslint.config.mjs` y `.stylelintrc.json` (LF, cuatro espacios en código, comillas simples y punto y coma).
- Usa `@jellyfin/sdk` 1.0.2 para nuevas llamadas. Recupera la instancia con `useApi` y reutiliza los hooks de `src/hooks/api/` o los de la funcionalidad. Sigue `useUserViews.ts` para claves de consulta, parámetros, cancelación y disponibilidad de la API con TanStack Query 5.91.3. Mantén `jellyfin-apiclient` para compatibilidad heredada.
- Si cambia el contrato, contrasta tipos, permisos y errores con OpenAPI de Server. Si el SDK carece del contrato, coordina su adaptación antes de depender de él. Evita duplicar el cliente o editar el código generado del SDK.
- Añade textos fuente en `src/strings/en-us.json`. Mantén las claves existentes y gestiona las demás traducciones mediante Weblate.
- Evita refactorizaciones y cambios de formato ajenos a la tarea. Conserva licencias y atribuciones. No edites a mano `dist/`, `node_modules/`, `coverage/` ni `package-lock.json`. Actualiza el lockfile con npm cuando cambien dependencias.

## Desarrollo y validación

Usa Node.js 24 (`.nvmrc`), npm ≥ 11 y la configuración de `.npmrc`. Webpack 5.109.0 compila la aplicación. Vitest 3.2.7 usa `vite.config.ts` con jsdom para pruebas.

| Tarea | Comando |
|---|---|
| Instalar desde el lockfile como en CI | `npm ci --no-audit` |
| Servir en desarrollo | `npm start` o `npm run serve` |
| Compilar en `dist/` | `npm run build:development` o `npm run build:production` |
| Verificar tipos | `npm run build:check` |
| Compilar producción y comprobar compatibilidad JS | `npm run build:es-check` |
| Revisar código y estilos | `npm run lint` y `npm run stylelint` |
| Ejecutar pruebas una vez o en vigilancia | `npm test` o `npm run test:watch` |

Añade pruebas junto al código cuando sea viable. Ejecuta las comprobaciones relevantes y prueba las vistas afectadas contra un Server compatible. Para cambios de reproducción revisa inicio, búsqueda, pistas y subtítulos según proceda. Indica qué se verificó y qué quedó pendiente.
