# Publicar en Cloudflare Pages (`pages.dev`)

La tienda (`/`) y el panel (`/admin/`) salen del mismo repositorio. Los datos están en Firebase, así que el link puede cambiar sin perder nada.

## Configuración del proyecto
- **Repositorio:** `camimeuw/mimimuse`.
- **Rama de producción:** `main` (¡no `solo-panel` ni otra!). Si se publica otra rama, se ve una versión vieja del panel que no funciona. Se cambia en Cloudflare → el proyecto → **Settings → Build → Branch control → Production branch**. Ojo: cambiarla no vuelve a publicar solo; hace falta que llegue un cambio nuevo a `main` (o «Retry deployment» sobre un deploy de `main`).
- Las demás ramas se publican como vistas previas: `main.TU-PROYECTO.pages.dev` y una dirección con números por cada cambio. Si la rama de producción no es `main`, ahí aparece lo nuevo pero el link corto sigue con lo viejo.
- **Framework preset:** None.
- **Comando de compilación** (en una sola línea):
  ```
  mkdir dist && cp -r index.html favicon.ico robots.txt sitemap.xml google9464c076df56af23.html admin assets css data js _headers dist/
  ```
- **Directorio de salida:** `dist`.
- **Root directory:** vacío.

Cloudflare no acepta `/` ni `.` como directorio de salida; por eso el comando arma `dist` con solo lo necesario. Así **no se publican** `PRODUCT.md`, `docs`, `tests`, `firestore.rules` ni `referencia`.

## Cómo comprobar que quedó bien
- `https://TU-PROYECTO.pages.dev/data/config.js` tiene que traer `const FIREBASE = { projectId: 'mimimuse-eccab', … }` (si trae `const API = …netlify…`, se publicó una rama vieja).
- `https://TU-PROYECTO.pages.dev/admin/` muestra «Entrar» con los campos Email y Clave.
- `https://TU-PROYECTO.pages.dev/js/firebase.js` baja el archivo (no una página HTML).

## Si se agrega una carpeta nueva a la tienda
Hay que sumarla al comando: `cp -r index.html favicon.ico robots.txt sitemap.xml google9464c076df56af23.html admin assets css data js _headers CARPETA dist/`.

## Cambiar de link
No hay que tocar Firebase. La clienta entra de nuevo al panel nuevo con el mismo email y clave (la sesión se guarda por dirección). Opcional: agregar el dominio en Firebase → Authentication → Configuración → Dominios autorizados.

## Google (SEO)
- `google9464c076df56af23.html` es el archivo con el que Google Search Console comprueba que la página es tuya: no hay que borrarlo ni cambiarle el contenido.
- `robots.txt`, `sitemap.xml` y `favicon.ico` van en la raíz y **tienen que estar en el comando de compilación** (arriba). Si no, Cloudflare responde con la portada en esas direcciones.
- El link canónico, las etiquetas para compartir (Open Graph) y los datos estructurados de `index.html` usan `https://mimimuse.pages.dev/`. Si se compra un dominio propio, hay que cambiarlo en `index.html` (canonical, `og:url`, `og:image`, JSON-LD), `robots.txt` y `sitemap.xml`.
- La imagen para compartir es `assets/og-mimimuse.jpg` (1200 × 630).
