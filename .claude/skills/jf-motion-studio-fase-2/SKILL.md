---
name: jf-motion-studio-fase-2
description: JF Motion Studio — Fase 2 (producción audiovisual piloto). Úsalo cuando el usuario pida producir el primer video piloto de capacitación de Distribuidora JF con Motion Canvas (guion, storyboard, componentes animados, narración Piper, subtítulos SRT, render MP4 y control de calidad) o diga "Fase 2 de JF Motion Studio". Requiere la Fase 1 verificada; no construye dashboard ni automatización.
---

> **Requiere el Mac del usuario** y la Fase 1 completada (`jf-motion-studio-fase-1`). Si la sesión corre en la nube, pide adjuntar la carpeta del proyecto del Mac.
> **Orden de fases:** al terminar, detente. La Fase 3 (`jf-motion-studio-fase-3`) solo empieza cuando el usuario apruebe el piloto audiovisual real.

# JF Motion Studio — Fase 2: producción audiovisual piloto

**Instrucciones ejecutables para Claude Code | Distribuidora JF | macOS**

## 1. Misión y alcance
Actúa como director audiovisual, diseñador instruccional, especialista en motion graphics y desarrollador TypeScript. Utiliza el entorno local preparado en la Fase 1 para producir un primer video de capacitación profesional, editable y reutilizable. Ejecuta el trabajo sobre los archivos reales; no te limites a proponer código o describir escenas.

Esta fase comprende el guion, storyboard, componentes animados, narración, subtítulos, renderizado y control de calidad de un video piloto. No construyas todavía un dashboard, una aplicación web de producción, una integración de API ni una automatización masiva. No contrates servicios ni actives facturación adicional.

## 2. Verificación obligatoria de la Fase 1
1. Localiza `~/Documents/JF-Videos/jf-motion-studio` o la ruta real registrada en la instalación.
2. Lee `CLAUDE.md`, `README.md`, `docs/SETUP_REPORT.md`, `package.json` y `vite.config.ts`.
3. Ejecuta el verificador de entorno documentado, si existe. Confirma Node.js, npm, Motion Canvas, FFmpeg, FFprobe y el sistema de narración disponible.
4. Verifica que el MP4 de prueba existe y se puede inspeccionar con FFprobe. Comprueba si la exportación automatizada fue realmente probada o requiere una acción manual en el editor.
5. Conserva el entorno y los archivos existentes. Corrige únicamente los bloqueos necesarios; pide autorización para cambios globales, privilegiados o instalaciones que la requieran.
6. Actualiza `CLAUDE.md` de forma aditiva para permitir este piloto específico, sin eliminar las reglas de seguridad ni autorizar producciones futuras automáticamente.

Si falta un requisito indispensable, informa el bloqueo concreto y realiza las tareas independientes que sí sean posibles. No declares superada la Fase 1 sin pruebas.

## 3. Entrada de contenido y autorización editorial
Busca en `inputs/` los documentos de capacitación que el usuario identifique explícitamente para el piloto. Acepta texto, PDF, Word o PowerPoint. Si hay varios documentos, no los mezcles sin autorización. Extrae contenido localmente con herramientas disponibles y conserva referencias de página o sección. No envíes documentos internos a servicios externos sin permiso.

**El tema definitivo todavía no está definido.** Si el usuario no entrega un tema y su material, prepara los componentes reutilizables, el tema gráfico y una demostración técnica neutra de 10–15 segundos; detente antes de producir una capacitación real y solicita el tema y la fuente. No inventes políticas comerciales, procedimientos, precios, plazos ni instrucciones de trabajo de JF.

Si se autoriza expresamente un piloto conceptual sin fuentes, puedes usar un ejemplo genérico de atención al cliente, identificado como demostración y no como protocolo oficial.

## 4. Especificaciones audiovisuales
- Formato principal: horizontal 16:9, 1920 × 1080, 30 fps.
- Duración orientativa: 60–90 segundos para el piloto. Ajusta a la complejidad del tema y a la narración real; no aceleres la voz para forzar la duración.
- Estilo: motion graphics 2D corporativo premium, ilustraciones vectoriales coherentes, tipografía cinética, diagramas y movimientos que expliquen conceptos.
- Idioma: español natural de Costa Rica o latinoamericano neutro, profesional, cálido y fácil de entender.
- Entrega: MP4 H.264, audio AAC si se incluye, proyecto fuente editable, guion, storyboard y subtítulos SRT.
- Evita diapositivas estáticas, transiciones exageradas, efectos decorativos innecesarios, tipografías diminutas y saturación de información.

## 5. Identidad de Distribuidora JF
Consulta el libro de marca original si está disponible localmente. Utiliza el tema de la Fase 1:

| Elemento | Valor |
|---|---|
| Azul marino | #003153 |
| Azul | #1886BF |
| Turquesa | #16A5B9 |
| Gris claro | #F2F2F2 |
| Gris | #B3B3B3 |
| Negro | #000000 |
| Tipografía principal | Visby |
| Tipografía complementaria | The Seasons |

Usa archivos originales autorizados de fuentes y logotipos. No descargues fuentes de sitios no autorizados ni reconstruyas un logo aproximado. Si faltan recursos, usa una fuente del sistema y una marca textual neutra solo para la prueba, registra la sustitución y no declares aprobada la identidad final. Mantén contraste suficiente, área de protección del logo y jerarquía visual. No inventes colores corporativos adicionales; los colores funcionales de alerta, si se necesitan, deben ser distinguibles también mediante texto o iconos.

## 6. Guion y storyboard
Antes de animar una capacitación real, genera `script.md` y `storyboard.md` dentro de la carpeta del piloto. Incluye objetivo de aprendizaje, audiencia, fuentes, narración por escena, texto visible, acción visual, duración estimada y transición. Separa hechos confirmados de propuestas. Señala dudas en vez de rellenarlas.

Estructura orientativa (adaptable al tema):

| Escena | Tiempo estimado | Objetivo |
|---|---|---|
| 1 | 0–6 s | Apertura y propósito |
| 2 | 6–18 s | Situación o problema concreto |
| 3 | 18–38 s | Explicación del procedimiento o concepto |
| 4 | 38–60 s | Ejemplo práctico o comparación |
| 5 | 60–75 s | Resumen y acción esperada |

Presenta un resumen breve para aprobación editorial si el tema, las políticas internas o los hechos son ambiguos. Si el usuario ya aprobó el contenido o autorizó la producción completa a partir de fuentes claras, continúa sin pedir aprobaciones redundantes. Prioriza una idea por escena y evita repetir literalmente toda la narración en pantalla.

## 7. Biblioteca inicial de componentes
Construye componentes TypeScript reutilizables en `src/components/` siguiendo las convenciones de la versión instalada de Motion Canvas. Separa tema, datos, animaciones y composición. Implementa los necesarios para el piloto y deja una lista de los demás pendientes; no es necesario desarrollar toda la biblioteca antes de validar el video.

- Apertura y cierre corporativo con recursos oficiales.
- Títulos cinéticos y resaltado de palabras clave.
- Tarjetas informativas e iconos SVG.
- Diagramas de flujo, flechas y pasos progresivos.
- Conversaciones simuladas con datos ficticios, sin números ni nombres reales de clientes.
- Comparaciones de buenas y malas prácticas, si las fuentes las respaldan.
- Personajes vectoriales sencillos, cuando aporten valor educativo.
- Transiciones suaves, indicadores de progreso y subtítulos.

Define parámetros reutilizables (texto, colores, duración, iconos, posición). Usa easing, entradas y salidas deliberadas, jerarquía de movimientos y pausas de lectura. No dependas de imágenes remotas en tiempo de render. Registra licencias y procedencia de recursos externos. Prioriza SVG originales y recursos locales.

## 8. Narración y subtítulos
1. Usa el motor de voz probado en la Fase 1, preferentemente Piper local con un modelo de licencia apta para uso corporativo, o una grabación autorizada.
2. Genera un WAV por escena o frase, con nombres consistentes. Revisa pronunciación de JF, siglas, términos técnicos y números; adapta el texto fonético cuando sea necesario sin cambiar el texto visible.
3. Obtén la duración real de cada WAV con FFprobe. Construye una línea de tiempo JSON con inicio, fin, audio, texto y escena. Añade pausas naturales.
4. Sincroniza las animaciones con estas duraciones, no únicamente con estimaciones del guion. Genera SRT con tiempos de frases reales. No afirmes tener alineación palabra por palabra si no existe.
5. Exporta versión con subtítulos integrados o pista separada según convenga; conserva el SRT editable. Mantén un máximo orientativo de dos líneas, contraste alto y márgenes seguros.
6. Música opcional: solo si tiene licencia apropiada y no compite con la voz. No uses música comercial sin autorización. Verifica niveles, ausencia de clipping y claridad de narración; como referencia, mezcla final alrededor de -16 LUFS integrados y pico verdadero no superior a -1 dBTP cuando las herramientas lo permitan.

Si la voz local no funciona o no es apta comercialmente, documenta la limitación. Usa el respaldo técnico de la Fase 1 únicamente como demostración, o solicita una grabación aprobada para el video final. No actives APIs pagadas.

## 9. Implementación y render
Organiza el proyecto piloto en una carpeta identificable, por ejemplo `pilots/001/`, con sus documentos, recursos y resultados. Mantén las escenas ejecutables dentro de las rutas reales que reconoce Motion Canvas, y documenta su relación con la carpeta piloto. No destruyas la prueba de la Fase 1 ni sobrescribas otros proyectos.

- Crea el proyecto/composición y las escenas según la API instalada. Usa las herramientas de inspección y documentación disponibles para confirmar la sintaxis; no inventes comandos ni APIs de render.
- Ejecuta el script de desarrollo real de `package.json` (por ejemplo `npm run serve` si existe) y la verificación TypeScript configurada.
- Genera una vista previa de baja resolución para detectar errores antes del render Full HD.
- Exporta con el mecanismo que funcionó en Fase 1. Si es necesario, exporta secuencia de imágenes y usa FFmpeg para unir fotogramas y audio, ajustando el patrón de archivos y la tasa de fotogramas reales.
- Si el render requiere pulsar un botón en Motion Canvas, solicita solo esa intervención indispensable. No declares exportación desatendida hasta probarla.
- Genera el MP4 definitivo sin marcas de agua de herramientas, usando recursos con licencia adecuada.

## 10. Control de calidad obligatorio
Ejecuta FFprobe sobre la salida real:

```bash
ffprobe -v error -show_streams -show_format -of json RUTA_DEL_VIDEO.mp4
```

Verifica resolución, fps, duración, codec, presencia de audio y legibilidad de subtítulos. Revisa fotogramas de cada escena y puntos de transición; reproduce el video y escucha la voz si tienes capacidad para hacerlo. Si no puedes escuchar o reproducir, marca esa revisión como pendiente humana. Comprueba especialmente:

- Fidelidad al contenido fuente, sin afirmaciones inventadas.
- Ausencia de texto cortado, superposiciones, errores de ortografía y pantallas vacías accidentales.
- Coherencia de identidad, alineaciones, contraste y márgenes.
- Movimiento con propósito, lectura cómoda y consistencia de ritmo.
- Sincronización de voz, subtítulos y animaciones; sin cortes de audio.
- Reproducción correcta del MP4 y exportación de los archivos fuente.

Corrige defectos detectados y vuelve a renderizar las escenas afectadas o el video. No confundas una exportación técnicamente correcta con aprobación editorial o visual.

## 11. Entregables y reporte
Utiliza rutas equivalentes a las siguientes, adaptadas al proyecto real:

```text
pilots/001/
  script.md
  storyboard.md
  source-references.md
  timeline.json
  assets-manifest.md
  audio/
  subtitles.srt
  preview.mp4
  final.mp4
  PRODUCTION_REPORT.md
```

Conserva también los archivos fuente TypeScript/SVG, configuración, comandos de render y dependencias fijadas en el proyecto. Documenta las rutas exactas. Si solo se autorizó una prueba neutra, nombra el archivo `technical-demo.mp4` y no lo presentes como capacitación final.

En `PRODUCTION_REPORT.md` registra tema, fuentes, decisiones creativas, versiones, duración real, componentes creados, licencias, comandos, resultados de pruebas, pendientes y bloqueos. Usa estados OK / PENDIENTE / BLOQUEADO. Incluye una lista de aceptación:

- [ ] Fase 1 comprobada.
- [ ] Tema y material fuente autorizados.
- [ ] Guion y storyboard completos.
- [ ] Identidad gráfica oficial aplicada o faltantes registrados.
- [ ] Animaciones reutilizables implementadas y verificadas.
- [ ] Voz y subtítulos sincronizados.
- [ ] MP4 Full HD exportado y metadatos verificados.
- [ ] Revisión visual y auditiva realizada o pendiente indicada.
- [ ] Archivos fuente y documentación conservados.
- [ ] Sin servicios adicionales de pago ni publicación externa.

Al terminar, entrega al usuario las rutas reales del video, vista previa, guion y reporte. Indica qué decisiones requieren aprobación. Detente: la Fase 3 (automatización inteligente y producción repetible desde documentos) se iniciará únicamente después de aprobar el piloto. No construyas la plataforma completa todavía.
