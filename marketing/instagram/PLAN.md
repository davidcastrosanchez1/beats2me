# Beats2me · Plan de campañas en Instagram (dic 2026 – ene 2027)

Documento de trabajo, como lo entregaría una agencia: diagnóstico, qué conectar, estrategia, pauta (presupuesto y segmentación), copy, diseños, guiones de Reels, calendario, respuestas y métricas.
Diseños listos en `marketing/instagram/disenos/` (se regeneran con `node herramientas/disenos_instagram.js`).

---

## 1. Diagnóstico (17-12-2026)

| Dato | Estado |
|---|---|
| Instagram @beats2me | Cuenta profesional conectada. **125 seguidores.** |
| Meta Ads (cuenta 1017313691811228, "David Castro") | Conectada. **Sin gasto en los últimos 30 días.** Pixel, audiencias y aprendizaje empiezan de cero. |
| Google Ads y Google Business Profile | Conectados (fuera de este plan). |
| Sitio | `/artistas` (formulario de 5 pasos), `/portal`, WhatsApp +506 8712 3418. **No tiene Meta Pixel.** |
| Herramienta de conexión (Windsor.ai) | En **prueba**: solo lee 30 días de historial. Si quieres que Claude siga creando o editando anuncios por ti después de la prueba, hay que pagarla. Si no, todo se maneja gratis desde Meta Business Suite. |

**Conclusión:** con 125 seguidores y sin historial, el objetivo no es "vender ya" con mucho presupuesto. Hay que **generar conversaciones y leads baratos y crear audiencias** (gente que vio videos o interactuó) para luego hacerles retargeting. Presupuesto pequeño, muchas pruebas creativas y medirlo todo.

---

## 2. Qué conectar y configurar (checklist)

Gratis, en Meta Business Suite (business.facebook.com):

1. [ ] **Portafolio comercial (Business Manager)** con la Página de Facebook de Beats2me, la cuenta de Instagram @beats2me y la cuenta publicitaria. Comprobar que la cuenta publicitaria es la de Beats2me y no una personal. Anotar su **moneda y zona horaria**, porque no se pueden cambiar después.
2. [ ] **Método de pago** en la cuenta publicitaria (tarjeta).
3. [ ] **WhatsApp Business** con el +506 8712 3418 vinculado a la Página. Esto activa los anuncios de "Enviar mensaje por WhatsApp", que son el mejor formato para marcas en Costa Rica.
4. [ ] **Verificar el dominio** beats2me.com (Configuración del negocio → Seguridad de la marca → Dominios). Así los anuncios con enlace al sitio se ven oficiales.
5. [ ] **Meta Pixel**: crear un píxel en el Administrador de eventos y pasar el **ID del píxel** (es un número y no es secreto). Claude lo instala en `/`, `/es` y `/artistas` con eventos `Lead` (formulario enviado) y `Contact` (clic en WhatsApp). Sin el píxel, Meta no sabe quién convierte y no puede optimizar.
6. [ ] **Bio de Instagram** (ver sección 6) y enlace a `beats2me.com/artistas`, o a una página de enlaces del propio sitio.
7. [ ] **Respuestas guardadas** en la bandeja de Instagram y WhatsApp (sección 8).
8. [ ] Opcional: **Canva** gratis para editar los diseños y **Metricool** (plan gratuito, 1 marca) para programar publicaciones y ver estadísticas en un calendario.

---

## 3. Estrategia

**Posicionamiento:** estudio boutique en Costa Rica que compone y produce *con voces y músicos reales*, y deja aprobar cada versión desde el teléfono (Portal). Lema: *No producimos canciones. Creamos emociones.*

**Tres públicos, tres campañas:**

| | Público | Oferta (gancho) | Acción | Destino |
|---|---|---|---|---|
| **A · Artistas** | Cantantes, bandas y productores emergentes, 18–40 años, CR y LatAm hispana | **Sesión de escucha gratis**: llegamos con canciones o ideas para tu voz | Lead | Formulario instantáneo de Meta, o `/artistas` cuando haya píxel |
| **B · Marcas** | Dueños de negocios, cafés, restaurantes, tiendas, agencias y eventos, 25–55 años, Costa Rica | **Jingle o identidad sonora** con cotización por WhatsApp | Conversación | WhatsApp |
| **C · Navidad / música** | Público general hispano que escucha música navideña | Álbum **Luz de la navidad** en Spotify | Tráfico y audiencia | Spotify |

La campaña C es corta (hasta el 25 de diciembre). Da streams y, sobre todo, **construye audiencia** de gente a la que le gusta la música de Beats2me, que luego sirve para retargeting en A y B.

**Embudo:**
1. **Descubrimiento:** Reels y anuncios de video (alcance barato).
2. **Consideración:** carrusel de proceso, Portal y testimonios.
3. **Conversión:** formulario o WhatsApp.
4. **Retargeting:** gente que vio el 50 % de un video, interactuó con @beats2me o visitó el sitio en los últimos 30–90 días.

---

## 4. Pauta (presupuesto, estructura y segmentación)

Las cifras están en USD. Si la cuenta está en colones, se pueden convertir a unos ₡500 por USD. Los costos objetivo son **referencias iniciales** y se ajustan con los datos de la primera semana.

### Presupuesto: ~USD 300 en 6 semanas (≈ USD 7–10 al día)

| Campaña | Fechas | Diario | Total aprox. |
|---|---|---|---|
| C · Navidad (Tráfico) | 18 – 25 dic | USD 5 | USD 40 |
| A · Artistas (Clientes potenciales) | 26 dic – 31 ene | USD 4 | USD 145 |
| B · Marcas (Mensajes WhatsApp) | 7 – 31 ene | USD 4 | USD 100 |
| Retargeting (Interacción → WhatsApp) | desde 15 ene | USD 1 | USD 17 |

**Regla:** no se toca un conjunto de anuncios en sus primeros 3–4 días (fase de aprendizaje). Luego se apagan los anuncios con un CTR menor a 0,8 % o con un costo por resultado 2 veces mayor que el del mejor anuncio, y a ese mejor se le sube el presupuesto un 20 %.

### Estructura en el Administrador de anuncios

**Campaña C — "B2M | Navidad | Tráfico Spotify"**
- Objetivo: Tráfico. Ubicaciones: Instagram (Feed, Stories, Reels) y Facebook Reels.
- Conjunto: Costa Rica + México, Colombia, Guatemala, Panamá, Rep. Dominicana y EE. UU. (hispanos). 18–55 años. Advantage+ audience con sugerencias: *Christmas music, Navidad, Spotify, música latina*.
- Anuncios: `D1-navidad-feed`, `D2-navidad-story` y un Reel de 15 s con el audio del álbum.
- Destino: https://open.spotify.com/album/6lCHTOlkbZyQ19RBvdiQqm
- Meta: costo por clic menor a USD 0,20.

**Campaña A — "B2M | Artistas | Leads"**
- Objetivo: Clientes potenciales, con formulario instantáneo y "Más volumen".
- Conjunto A1: Costa Rica, 18–40 años. Intereses: *canto, compositor, producción musical, grabación casera, Spotify for Artists, BandLab, karaoke, guitarra*.
- Conjunto A2: México, Colombia, Guatemala, Panamá, Rep. Dominicana y Ecuador, con la misma segmentación. Se separan para comparar el costo por país.
- Anuncios: `A1-artistas-feed`, `A2-artistas-story` y el Reel R1.
- **Formulario instantáneo** (tipo "Mayor intención"):
  1. Nombre completo
  2. WhatsApp
  3. Correo
  4. ¿Qué buscas? (Canción del catálogo / Escribir juntos / Canción llave en mano)
  5. Tu estilo musical (respuesta corta)
  6. Enlace a tu música (Instagram, Spotify, YouTube…)
  - Pantalla final: "¡Listo! Te escribimos por WhatsApp en menos de 24 h para agendar tu sesión de escucha."
- Meta: costo por lead menor a USD 4.

**Campaña B — "B2M | Marcas | WhatsApp"**
- Objetivo: Interacción → Mensajes → WhatsApp.
- Conjunto: Costa Rica, 25–55 años. Intereses: *pequeña empresa, emprendimiento, administradores de páginas, marketing, restaurantes, cafeterías, eventos, publicidad*.
- Anuncios: `B1-marcas-feed`, `B2-marcas-story`, el carrusel `C1…C5` y el Reel R3.
- Mensaje de bienvenida de WhatsApp: "¡Hola! Soy David de Beats2me 🎶 Cuéntame: ¿cómo se llama tu marca y para qué quieres la música (redes, radio, evento, tienda)?"
- Meta: costo por conversación menor a USD 3.

**Retargeting — "B2M | Retargeting"**
- Audiencias personalizadas: personas que vieron el 50 % de cualquier video (30 días), que interactuaron con @beats2me (90 días) y, con píxel, visitantes del sitio (30 días). Se excluye a quien ya dejó un lead.
- Anuncios: Portal (`C4`) y manifiesto (`E1`), más testimonios cuando los haya.
- Más adelante: audiencia similar (lookalike) al 1 % de los leads cuando haya más de 100.

---

## 5. Copy de anuncios

### A · Artistas
**Textos principales**
1. Tienes la voz. Nosotros, la canción. 🎙️ Reserva una sesión de escucha gratis: nos cuentas tu estilo y llegamos con canciones e ideas hechas para ti. Del catálogo, escrita contigo o llave en mano.
2. ¿Llevas meses buscando *esa* canción? En Beats2me componemos y producimos con músicos reales en Costa Rica. Escuchas cada versión desde tu teléfono y la apruebas cuando te eriza la piel.
3. Tu próximo lanzamiento no debería sonar como todos. Cuéntanos quién eres y te mostramos canciones originales pensadas para tu voz. Sesión de escucha sin costo.

**Títulos:** Sesión de escucha gratis · Tu próxima canción empieza aquí · Canciones hechas para tu voz
**Descripción:** Estudio boutique · Costa Rica · ES/EN
**Botón:** Registrarte / Más información

### B · Marcas
**Textos principales**
1. Tu marca tiene logo. ¿Tiene sonido? 🎧 Creamos jingles, canciones de campaña e identidades sonoras que la gente tararea. Escríbenos y te cotizamos hoy.
2. La gente olvida un anuncio, pero no una canción. Hacemos la música de tu marca con composición, voces reales y producción profesional. Apruebas cada versión desde tu celular.
3. ¿Abriste negocio, lanzas producto o tienes un evento? Un jingle hecho a tu medida hace que te reconozcan con los ojos cerrados. Hablemos por WhatsApp.

**Títulos:** Cotiza tu jingle por WhatsApp · Música que hace que te recuerden · Identidad sonora para tu marca
**Botón:** Enviar mensaje por WhatsApp

### C · Navidad
**Textos principales**
1. 🎄 *Luz de la navidad* ya está en Spotify. El álbum navideño de Beats2me para la cena del 24, el intercambio o el carro camino a la casa de la abuela.
2. Pon la aguja. ✨ Canciones navideñas originales, hechas en Costa Rica. Dale play y guárdalo en tu playlist de diciembre.

**Títulos:** Escúchalo en Spotify · Navidad hecha en Costa Rica
**Botón:** Escuchar ahora

---

## 6. Perfil y publicaciones orgánicas

**Bio de Instagram (150 caracteres):**
> No producimos canciones. Creamos emociones. 🎙️
> Composición · Producción · Jingles
> Costa Rica · ES/EN
> 👇 Reserva tu sesión de escucha

**Historias destacadas:** Artistas · Marcas · Portal · Música · Detrás de cámaras.

**Captions de las piezas:**

- **A1 Artistas:** Tienes la voz. Nosotros, la canción. 🎙️ Abrimos sesiones de escucha para cantantes y bandas: nos cuentas tu estilo y llegamos con ideas para ti. Reserva en el link de la bio. #cantantes #compositores #produccionmusical #musicacostarica #artistasemergentes #cancionoriginal
- **B1 Marcas:** ¿Tu marca suena? 🎧 Jingles, canciones de campaña e identidad sonora con voces reales. Escríbenos por WhatsApp (link en la bio). #jingles #identidadsonora #marketingcostarica #emprendedorescr #pymescr #branding
- **Carrusel C:** Así nace un jingle que no se olvida 👉 Desliza. Guárdalo para cuando tu marca necesite sonar. #jingle #procesocreativo #estudiodegrabacion #musicaparamarcas #costarica
- **D1 Navidad:** 🎄 *Luz de la navidad*, nuestro álbum navideño, ya suena en Spotify. ¿Cuál es tu canción favorita del disco? #musicanavideña #navidad2026 #musicacostarica #spotify
- **E1 Manifiesto:** No producimos canciones. Creamos emociones. ✨ #beats2me #estudiomusical #compositores

**Frecuencia:** 3 publicaciones en el feed por semana (1 Reel, 1 carrusel, 1 post), historias todos los días (encuesta, caja de preguntas, detrás de cámaras) y 2 Reels extra por semana si se puede.

---

## 7. Guiones de Reels (grabar con el celular en vertical, 9:16)

Los Reels son lo que más alcance da con una cuenta pequeña, y ningún diseño estático lo reemplaza. Hay que grabarlos.

**R1 · "De tarareo a canción" (Artistas, 20–30 s)**
- 0–2 s: texto en pantalla "Me mandaron esto por WhatsApp…" y suena una nota de voz tarareada.
- 2–15 s: corte al estudio, con acordes, beat y voz.
- 15–25 s: la versión final con el texto "…y terminó así".
- Cierre: "¿Tienes una idea? Reserva tu sesión de escucha."

**R2 · "Una canción en 3 capas" (alcance)**
- Se suman capas: primero solo la guitarra o el piano, después la batería, luego el bajo y al final la voz.
- Texto: "Espera a que entre la voz 🔊".

**R3 · "¿Cómo suena tu marca?" (Marcas)**
- Texto: "Le hice un jingle a una cafetería ficticia en 10 segundos."
- Escribir el nombre, cantar el gancho y mostrar el Portal en el teléfono.
- Cierre: "¿El de tu marca? Escríbenos."

**R4 · "Portal en 15 segundos" (confianza)**
- Grabación de pantalla del Portal: dar play, comentar en el 0:14 y tocar "Aprobar".
- Texto: "Así apruebas tu canción. Sin correos perdidos."

**R5 · Navidad**
- Clip de 15 s de *Luz de la navidad* con luces navideñas y el vinilo girando.
- Texto: "La canción de tu cena del 24."
- Sticker de enlace a Spotify en la historia.

**Consejos:** gancho visual en el primer segundo, subtítulos siempre, audio original de Beats2me (es tu catálogo, úsalo) y portada del Reel con la tipografía de la marca.

---

## 8. Respuestas (WhatsApp, DM y comentarios)

- **Lead de artista:** "¡Hola, {nombre}! Soy David de Beats2me 🎙️ Vi que buscas {opción}. Me encantaría escuchar tu música: ¿me pasas un enlace? Y para la sesión de escucha (30 min por videollamada), ¿te queda mejor esta semana o la próxima?"
- **Marca:** "¡Gracias por escribir! Para cotizarte necesito 3 cosas: 1) nombre y a qué se dedica la marca, 2) dónde va a sonar (redes, radio, evento, tienda) y 3) para cuándo lo necesitas. Con eso te mando opciones hoy mismo."
- **Precio sin contexto:** "Depende de la duración, de si lleva voz y de dónde se va a usar. Cuéntame un poco del proyecto y te doy un número cerrado, sin sorpresas."
- **Comentario positivo:** responde siempre en menos de 1 h y con una pregunta, porque eso aumenta el alcance.

Objetivo de servicio: responder en menos de 1 h en horario laboral. Meta muestra la velocidad de respuesta y premia a quien responde rápido.

---

## 9. Calendario (6 semanas)

| Semana | Orgánico | Pauta |
|---|---|---|
| 17–21 dic | E1 manifiesto, D1 Navidad, R5 | Lanzar C (Navidad) |
| 22–28 dic | R2, historias navideñas, A1 | C hasta el 25; el 26 se lanza A (Artistas) |
| 29 dic – 4 ene | R1, carrusel C, "Mi canción del año" en historias | A |
| 5–11 ene | B1, R3, encuesta "¿Tu marca tiene sonido?" | A + lanzar B (Marcas) el 7 |
| 12–18 ene | R4 Portal, testimonio, A2 | A + B + Retargeting; primer recorte de anuncios |
| 19–31 ene | 2 Reels/sem + repetir lo que mejor funcionó | Escalar al ganador un +20 %; informe de cierre |

---

## 10. Métricas y reporte

| KPI | Objetivo inicial |
|---|---|
| CTR (enlace) | mayor a 1 % |
| Costo por clic a Spotify | menor a USD 0,20 |
| Costo por lead de artista | menor a USD 4 |
| Costo por conversación de WhatsApp (marca) | menor a USD 3 |
| Lead → sesión agendada | más del 30 % |
| Seguidores | de 125 a 300 a fin de enero |

Hay que anotar cada lead en `/admin` (pestaña Artistas) y marcar su estado: así se sabe qué campaña trae **clientes** y no solo clics. Revisión semanal (15 min): gasto, resultados, costo por resultado, mejores y peores anuncios, y la decisión de apagar o escalar cada uno.
