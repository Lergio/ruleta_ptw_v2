# 🎡 ¿Qué anime empiezo?

Ruleta que elige por vos qué anime empezar (o retomar), armada con tu lista de **MyAnimeList** (Plan to Watch + On Hold). Además, una vista para recorrer lo que estás viendo y lo que ya completaste, con dónde verlo.

👉 **Demo:** https://lergio.github.io/ruleta_ptw_v2/

## Funcionalidades

### Ruleta

- Carga tu lista escribiendo tu usuario de MyAnimeList (sin login).
- Ruleta animada que sortea un anime y muestra portada, tipo, géneros, episodios, duración por capítulo, año, y precuela/secuela si existen.
- **Dónde verlo:** botones "Ver en…" con las plataformas de streaming del anime sorteado (datos de AniList). En el celular, el enlace puede abrir directamente la app de la plataforma.
- **Respetar el orden de las temporadas:** si el anime sorteado tiene una precuela que también está pendiente en tu lista (plan to watch o en espera), se descarta y se sortea otro. Se puede desactivar con el interruptor de los filtros.
- Los animes "en espera" indican cuánto viste y desde qué episodio retomar.
- Los que todavía no se emitieron cuentan en el total pero no participan del sorteo.
- Filtros por estado (todos / plan to watch / en espera) y por tipo (TV, Movie, OVA…).
- "Borrar y girar de nuevo" descarta el resultado y vuelve a sortear; historial de tiradas.

### Mi lista

Un selector arriba cambia entre la ruleta y tu lista, que oculta todo lo de la ruleta.

- Pestañas **Viendo**, **Completados**, **En espera**, **Abandonados** y **Plan to watch**, que se descargan recién al abrirlas (botón "Actualizar" para volver a pedirlas).
- Cada tarjeta muestra portada, título (con link a MyAnimeList), géneros, tipo, año de estreno, puntuación, fecha de inicio y de fin (la de fin, solo en completados o si existe), y los links de streaming. En viendo, en espera y abandonados también indica cuántos episodios viste.
- Paginación (24 por página), buscador por título (sin distinguir tildes ni mayúsculas) y orden por más recientes, puntuación, título o año.
- Al cargar otro usuario, la vista vuelve a empezar desde la primera página.

### General

- Tema oscuro por defecto, con un botón (luna/sol) arriba a la derecha para cambiar a claro; tu elección se recuerda en el navegador.
- Diseño responsivo.

## Stack

React + Vite + Tailwind CSS v4, publicado en GitHub Pages con GitHub Actions.

## Estructura

```
.github/workflows/deploy.yml   compila y publica en Pages
proxy-cloudflare/worker.js     proxy hacia la API de MyAnimeList
src/components/                interfaz (Wheel, ResultCard, Filters, ListView…)
src/hooks/                     lógica con estado (useWatchlist, useRoulette, useMyList…)
src/lib/                       JS puro (clientes de MAL y AniList, dibujo de la ruleta…)
```

## Cómo funciona

MyAnimeList no permite llamar a su API desde el navegador (no envía cabeceras CORS), así que esas peticiones pasan por un **Cloudflare Worker** propio que agrega el Client ID, guardado como variable secreta del worker. AniList, en cambio, se consulta directo desde el navegador y solo para los links de streaming:

```
navegador → Cloudflare Worker → API de MyAnimeList   (listas, fichas, precuelas y secuelas)
navegador → API de AniList                           (solo links de streaming)
```

- El worker solo acepta pedidos GET desde el dominio de la app, a las rutas `/users/{usuario}/animelist` (estados `plan_to_watch`, `on_hold`, `watching`, `completed` y `dropped`) y `/anime/{id}`.
- A AniList se le consulta por el ID de MyAnimeList de cada anime, así que no hace falta buscar por título. En la vista de lista, los links de toda una página se piden en un solo pedido.
- Las precuelas de un anime se consultan al sortearlo y quedan en memoria mientras la app siga abierta.

## Configuración propia

1. Creá una app en [myanimelist.net/apiconfig](https://myanimelist.net/apiconfig) y anotá el Client ID.
2. Creá un Worker en Cloudflare con el contenido de `proxy-cloudflare/worker.js`, ajustá `ALLOWED_ORIGIN` a tu dominio y agregá la variable secreta `MAL_CLIENT_ID`.
3. Poné la URL del worker en `src/lib/constants.js` (`PROXY_URL`) y la ruta del repo en `vite.config.js` (`base`).
4. En *Settings → Pages* elegí **Source: GitHub Actions**. Cada push a `main` publica la app.

Para desarrollar en local: `npm install` y `npm run dev` (requiere agregar `http://localhost:5173` a los orígenes permitidos del worker).

## Privacidad

No hay servidor propio con datos: tu lista se pide en el momento a MyAnimeList (vía el proxy) y solo se guarda en tu navegador tu nombre de usuario. A AniList solo le llega el ID de MyAnimeList de los animes que se muestran, nunca tu usuario, y los links de streaming quedan guardados en la sesión del navegador hasta que cierres la pestaña.

## Datos

Las listas y fichas provienen de [MyAnimeList](https://myanimelist.net) y los links de streaming de [AniList](https://anilist.co). Los links los mantiene la comunidad de AniList, así que algunos animes pueden tener pocos o ninguno, y la disponibilidad real depende de tu región.
