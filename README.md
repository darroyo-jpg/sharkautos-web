# sharkautos-web

SharkAutos.cl servido con React + Vite, copia fiel del sitio publicado.

Cada página del sitio original (44 rutas, mismas URLs) se guarda como JSON en `src/pages-data/` con su `<head>` y `<body>` originales. `src/LegacyPage.tsx` los inserta en el documento y vuelve a ejecutar los `<script>` originales en su orden. El CSS y los scripts compartidos están en `public/`, igual que en el sitio publicado.

## Uso

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # genera dist/
```

## Actualizar desde el código publicado

```bash
node scripts/extract-pages.mjs <carpeta codigo-publicado/sharkautos.cl>
```

Regenera `src/pages-data/`. Para el CSS y los scripts (`estilo.*.css`, `iv/`, `resenas.js`, `portada-secciones.js`, `plantas-revision-tecnica/prt-extra.js`) copie los archivos nuevos a `public/`. Las imágenes están en `public/img/`.

## Notas

- Sin `React.StrictMode`: los scripts originales no son idempotentes.
- Los enlaces internos son `<a>` normales y recargan la página, igual que el sitio original.
- Los scripts llaman a Supabase y a Flow de producción, también en desarrollo local.
