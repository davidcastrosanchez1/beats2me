# Migración de beats2me.com: Wix → Vercel

## 1. Conectar el repo a Vercel
1. Entra en https://vercel.com/new e importa `davidcastrosanchez1/beats2me`.
2. Framework Preset: **Other**. Build Command: vacío. Output Directory: vacío (raíz).
3. Deploy. Revisa la URL `*.vercel.app` antes de tocar el dominio.

## 2. Mover el dominio (sin perder SEO)
El dominio está **registrado en Wix**, pero sus **DNS están en Cloudflare**
(nameservers `adrian.ns.cloudflare.com` / `sid.ns.cloudflare.com`). Los DNS se cambian en Cloudflare.

1. En Vercel → Project → Settings → Domains añade `www.beats2me.com` y `beats2me.com`
   (el apex redirige a `www` con `vercel.json`; Google ya tiene indexado `www`).
2. En https://dash.cloudflare.com → beats2me.com → DNS → Records:
   - Borra los registros `A`/`AAAA`/`CNAME` actuales de `beats2me.com` y `www` (los que apuntan a Wix).
   - Añade `A  @  76.76.21.21` → Proxy status **DNS only** (nube gris).
   - Añade `CNAME  www  cname.vercel-dns.com` → **DNS only** (nube gris).
   - No toques registros `TXT`/`MX` de correo ni de verificación.
   (Si Vercel muestra otros valores, usa los de Vercel.)
3. Espera a que Vercel marque ambos dominios como "Valid Configuration" (minutos, a veces hasta 1-2 h).
4. Wix: el registro del dominio sigue en Wix; mantenlo con renovación automática o transfiérelo
   (Wix → Dominios → Avanzado → Transferir fuera de Wix) a Cloudflare Registrar.
5. No canceles el Premium de Wix hasta que `www.beats2me.com` muestre la versión de Vercel.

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
