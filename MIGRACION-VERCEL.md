# Migración de beats2me.com: Wix → Vercel

## 1. Conectar el repo a Vercel
1. Entra en https://vercel.com/new e importa `davidcastrosanchez1/beats2me`.
2. Framework Preset: **Other**. Build Command: vacío. Output Directory: vacío (raíz).
3. Deploy. Revisa la URL `*.vercel.app` antes de tocar el dominio.

## 2. Mover el dominio (sin perder SEO)
1. En Vercel → Project → Settings → Domains añade `www.beats2me.com` y `beats2me.com`
   (el apex redirige a `www` con `vercel.json`; Google ya tiene indexado `www`).
2. En el panel donde está registrado el dominio (Wix u otro) cambia los DNS:
   - `A  @    76.76.21.21`
   - `CNAME www  cname.vercel-dns.com`
   (o usa los valores exactos que te muestre Vercel).
3. Si el dominio está registrado **en Wix**: Wix → Dominios → Avanzado → editar registros DNS.
   Opcional: transferirlo luego a otro registrador (Cloudflare, Namecheap, Vercel).
4. No canceles el Premium de Wix hasta que el sitio en Vercel responda en `www.beats2me.com`.

## 3. Después del cambio
- Google Search Console: verifica el dominio y envía `https://www.beats2me.com/sitemap.xml`.
- Bing Webmaster Tools: importa desde Search Console (Bing alimenta a ChatGPT Search y Copilot).
- Prueba datos estructurados: https://search.google.com/test/rich-results
- Comparte la URL en WhatsApp/LinkedIn para comprobar la imagen OG.

## Qué se pierde de Wix (revisar)
- **Wix Forms**: el formulario ahora abre el correo (mailto). Si quieres recibir envíos sin que el visitante use su app de correo, se puede añadir Formspree o una función de Vercel + Resend.
- **Wix Invoices / Payments**: no se migran; usa otra herramienta (Stripe, PayPal, Wave…).
- **Versión /en**: redirige a `/`. Si quieres una página en inglés completa, se crea `/en` con hreflang.

## Qué incluye para SEO y GEO
- `<title>`, meta description, canonical, hreflang, Open Graph y Twitter Card con imagen propia.
- JSON-LD: WebSite, Organization/ProfessionalService (servicios), MusicGroup con canciones, FAQPage.
- Sección FAQ visible (las IA citan respuestas claras pregunta→respuesta).
- `robots.txt` abierto a Google, Bing y bots de IA (ChatGPT, Perplexity, Claude, Gemini, Apple).
  El robots de Wix **bloqueaba** GPTBot, ClaudeBot y Google-Extended, lo que te quitaba visibilidad en IA.
- `llms.txt`: resumen del negocio para modelos de lenguaje.
- `sitemap.xml`, página 404, cabeceras de seguridad, caché de assets.
- Logo servido desde el propio sitio (antes dependía del CDN de Wix).
