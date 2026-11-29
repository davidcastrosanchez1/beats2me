---
name: investigacion-musical
description: Investigación de mercado musical para Beats2me. Úsalo cuando el usuario pida investigar o actualizar qué herramientas de IA musical son las mejores, qué canciones están pegando en Spotify/TikTok/YouTube y por qué, cambios en políticas de plataformas o distribuidoras sobre IA, derechos y regalías, o nuevas líneas de ingreso y precios de mercado. También para "actualiza la investigación", "¿qué ha cambiado en Suno?", "¿qué está sonando en el mercado latino?".
---

# Investigación musical Beats2me

Objetivo: mantener a Beats2me al día para **crear mejores canciones y ganar dinero con ellas**. Cada investigación termina en recomendaciones accionables, no solo en datos.

## Antes de investigar

1. Lee el informe más reciente en `reports/` y las notas en `research_notes/`. Investiga **solo lo que cambió o falta**; no repitas lo que ya está bien documentado salvo que tenga más de ~3 meses (este mercado cambia cada semana).
2. Si la pregunta es amplia, usa el skill `anthropic-skills:deep-research` (si está disponible) pasándole los frentes relevantes de la lista de abajo. Si es concreta, investiga directamente con búsqueda web.

## Frentes de investigación

| Frente | Preguntas clave | Fuentes prioritarias |
|---|---|---|
| **Herramientas IA** | Modelos y planes de Suno (y competidores: Udio, ElevenLabs Music, AIVA, Mureka…), precios, **derechos comerciales por plan**, límites de descarga, qué cuenta como "remix" sin uso comercial, stems/mezcla/máster | Páginas oficiales de precios y términos (con fecha de vigencia), blog de Suno, Music Business Worldwide, Digital Music News |
| **Éxitos y estrategias** | Qué canciones lideran Spotify Global / Latam / España / US Latin, cómo llegaron (TikTok, snippets, playlists, Discovery Mode, colaboraciones, sped-up), estructura (intro, tiempo al gancho, duración, BPM) | Kworb, Spotify Charts, Spotify Newsroom, Billboard, Chartmetric, TikTok Newsroom |
| **Casos IA** | Artistas/canciones IA que firmaron, entraron en listas o fueron retirados, y por qué | MBW, Billboard, Rolling Stone |
| **Políticas** | Spotify (spam, suplantación, créditos IA, umbral 1.000 streams, AI Persona), YouTube (etiquetado IA, contenido no auténtico), Deezer, Apple, TikTok; distribuidoras (DistroKid, TuneCore, CD Baby, ONErpm, Amuse…) | Centros de ayuda oficiales, newsrooms |
| **Derechos** | Autoría humana (US Copyright Office, SGAE, ASCAP/BMI), demandas contra Suno/Udio y acuerdos con discográficas | copyright.gov, SGAE, Reuters, Billboard |
| **Negocio y precios** | Precios de producción de maquetas, pitching, beats, sync, feedback, jingles; mercado España/Latam vs EE. UU. | Marketplaces (SoundBetter, AirGigs, Fiverr, BeatStars), TAXI, blogs de industria |

## Reglas

- **Fecha y fuente en cada dato.** Marca [oficial] vs [secundaria]. Si dos fuentes discrepan, muestra ambas.
- **Nunca afirmes derechos o políticas de memoria:** compruébalo en la página oficial vigente.
- No recomiendes tácticas que violen políticas: compra de streams, granjas de reproducción, suplantar voces, subidas masivas de "slop".

## Entrega

- Notas en `research_notes/<título>/`, informe en `reports/<título>.md` (español).
- El informe cierra siempre con: **Qué cambió desde la última vez**, **Impacto en las líneas de ingreso de Beats2me**, y **Próximas 3 acciones**.
- Si el hallazgo afecta a las reglas del auditor (p. ej. cambian los términos de Suno), actualiza la sección "Revisión de derechos e IA" de `.claude/skills/auditor-canciones/SKILL.md`.
