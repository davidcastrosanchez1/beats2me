---
name: jf-motion-studio-fase-1
description: JF Motion Studio — Fase 1 (preparación técnica en macOS). Úsalo cuando el usuario pida preparar, instalar o verificar el entorno local de videos de capacitación de Grupo JF / Distribuidora JF (Motion Canvas, Node.js, FFmpeg/FFprobe, Python, voz local Piper) o diga "Fase 1 de JF Motion Studio". Solo instala, configura y verifica con una prueba técnica de 5 segundos; no produce videos reales.
---

> **Requiere el Mac del usuario.** Estas instrucciones se ejecutan en macOS (`~/Documents/JF-Videos/jf-motion-studio`). Si la sesión corre en un contenedor en la nube, pide adjuntar la carpeta del Mac antes de instalar nada; no instales en el contenedor como si fuera el Mac.
> **Orden de fases:** esta es la Fase 1. Al terminar, detente y espera instrucciones para la Fase 2 (`jf-motion-studio-fase-2`).

# JF Motion Studio — Fase 1: preparación técnica

**Instrucciones para Claude Code | macOS | 24 de noviembre de 2026**

## 1. Misión
Actúa como ingeniero de software y especialista en motion graphics. Prepara en mi Mac un entorno local, gratuito en sus herramientas de producción, para que posteriormente puedas crear videos de capacitación corporativa casi automáticamente. Ejecuta las tareas autorizadas, comprueba los resultados y corrige errores. No te limites a explicar comandos.

**Alcance estricto:** todavía no produzcas ningún video de capacitación real, dashboard, aplicación web ni integración con API de pago. Solo instala, configura y verifica el motor audiovisual. Se permite una prueba técnica de 5 segundos con formas, texto neutro y sonido de prueba.

## 2. Seguridad y presupuesto
- Inspecciona primero el sistema y reutiliza las instalaciones existentes. Detecta macOS, arquitectura Intel o Apple Silicon, espacio disponible y versiones.
- No sobrescribas proyectos ni archivos existentes. No borres información personal. Solicita autorización para instalaciones globales, cambios del sistema o comandos privilegiados.
- Usa únicamente fuentes oficiales y dependencias compatibles. No desactives controles de seguridad ni uses permisos indiscriminados.
- Motion Canvas, Node.js, FFmpeg y Python son gratuitos; Claude Code está sujeto al plan o consumo contratado. No contrates servicios, no habilites facturación de API y no solicites claves innecesarias.
- Para TTS local, verifica la licencia de cada modelo de voz y documenta si permite uso corporativo. No descargues voces cuya licencia sea incompatible o incierta.

## 3. Diagnóstico inicial
Ejecuta y registra los resultados (una herramienta ausente no es un error fatal):

```bash
sw_vers
uname -m
df -h "$HOME"
command -v brew
command -v git
command -v node
command -v npm
command -v python3
command -v ffmpeg
command -v ffprobe
command -v claude
```

Comprueba versiones de los ejecutables disponibles. Si Claude Code no está disponible, instala o configura siguiendo https://code.claude.com/docs/en/setup y autentícate con el plan existente; esta acción puede requerir intervención del usuario. Si ya estás ejecutándote como Claude Code, no te reinstales.

## 4. Instalar prerrequisitos faltantes
- Node.js: usa una versión LTS compatible con Motion Canvas y con las dependencias actuales. Fuente: https://nodejs.org/. Si Homebrew ya está disponible, puedes usar `brew install node` solo si la versión resultante es compatible; de lo contrario selecciona una LTS explícitamente.
- Git: verifica si está disponible; instala solo si se necesita.
- Python: selecciona una versión compatible con Piper (por ejemplo 3.12 si existen paquetes binarios para la arquitectura detectada). Usa un entorno virtual, nunca modifiques el Python del sistema.
- FFmpeg y FFprobe: el exportador de Motion Canvas instala su propio FFmpeg; instala también la versión de línea de comandos si hace falta para unir audio, comprobar metadatos o automatizar el render. Con Homebrew disponible: `brew install ffmpeg`.
- Si Homebrew falta, consulta https://brew.sh/ y pide permiso antes de instalarlo, o utiliza instaladores oficiales alternativos.

Verifica `node -v`, `npm -v`, `python3 --version`, `ffmpeg -version` y `ffprobe -version`.

## 5. Crear el proyecto base
Utiliza `~/Documents/JF-Videos/jf-motion-studio` como ruta propuesta. Si existe, inspecciona y conserva el contenido. Si está libre:

```bash
mkdir -p ~/Documents/JF-Videos
cd ~/Documents/JF-Videos
npm init @motion-canvas@latest
```

En el asistente elige `jf-motion-studio`, TypeScript y el exportador Video (FFmpeg). Conserva también Image Sequence si está disponible. Si no puedes responder al asistente interactivo, pide al usuario que complete únicamente ese paso o utiliza una alternativa documentada; no inventes opciones CLI.

```bash
cd ~/Documents/JF-Videos/jf-motion-studio
npm install
npm run serve
```

Inspecciona `package.json` para confirmar el nombre del script de arranque; si la plantilla utiliza `start`, usa `npm start`. Consulta la URL que imprime Vite (habitualmente http://localhost:9000). No expongas el servidor a Internet.

Si el exportador no está instalado:

```bash
npm install --save @motion-canvas/ffmpeg
```

Añade el plugin `ffmpeg()` a `vite.config.ts` junto con `motionCanvas()` y conserva cualquier configuración existente. Verifica compatibilidad entre las versiones de los paquetes Motion Canvas. Conserva `package-lock.json`.

## 6. Organizar recursos
Crea las siguientes carpetas sin reemplazar las que ya existan. Adapta las rutas a las convenciones reales de la plantilla Vite.

```text
jf-motion-studio/
  src/
    scenes/
    components/
    theme/
  public/
    assets/
      logos/
      fonts/
      illustrations/
      audio/
  inputs/
  scripts/
  voices/
  output/
  docs/
```

Configura una identidad reutilizable en `src/theme/`: #003153, #1886BF, #16A5B9, #F2F2F2, #B3B3B3 y #000000. Tipografías corporativas Visby y The Seasons, pendientes de recibir los archivos originales autorizados; usa una fuente de sistema provisional para la prueba y no inventes logotipos. Añade un `.gitignore` para dependencias, entorno virtual, modelos de voz, salidas, secretos y documentos internos. No subas nada a repositorios remotos.

## 7. Narración local y sincronización
Crea un entorno virtual de Python dentro del proyecto. Ajusta `python3` si detectas otra ruta compatible.

```bash
python3 -m venv .venv
.venv/bin/python -m pip install piper-tts
.venv/bin/python -m piper.download_voices
```

Selecciona una voz en español latinoamericano, preferiblemente México o Argentina, comprobando antes su licencia. Descarga el modelo y su configuración en `voices/` mediante `python -m piper.download_voices --data-dir voices NOMBRE_DEL_MODELO` (sustituye el nombre por uno real de la lista). Registra el origen y la licencia.

Genera un WAV con una frase neutra mediante `python -m piper -m NOMBRE_DEL_MODELO --data-dir voices -f output/test-voice.wav -- 'Prueba técnica de narración.'` usando el Python del entorno virtual. Comprueba la sintaxis mediante `--help` en la versión instalada. Si Piper no ofrece un paquete compatible con este Mac, registra el bloqueo y utiliza temporalmente el comando local `say` de macOS para una prueba técnica o una grabación proporcionada por el usuario. No actives servicios externos de pago.

Prepara un script reutilizable que lea la duración del WAV mediante FFprobe y genere un archivo JSON con duración y, si se dispone de frases segmentadas, marcas de tiempo para futuras escenas y subtítulos. No simules alineación palabra por palabra si no se ha implementado.

## 8. Prueba técnica del motor audiovisual
Crea únicamente una escena neutra de cinco segundos, 1920 x 1080, 30 fps: fondo azul, una forma que entra en movimiento, texto 'Prueba técnica JF' y transición de salida. Agrega un sonido o fragmento de narración de prueba compatible con su duración.

- Verifica que el editor abre y muestra movimiento sin errores de consola.
- Comprueba TypeScript mediante el script de verificación disponible o `npx tsc --noEmit` si está configurado.
- Exporta `output/test-motion.mp4` (H.264, audio AAC si se incluye). Usa el exportador oficial; si no puedes activar el render por código, solicita solo la interacción indispensable en el editor. No afirmes que la exportación es desatendida si no la has verificado.
- Si hace falta, usa Image Sequence + FFmpeg como alternativa documentada, ajustando el patrón de nombres y la tasa de fotogramas a la salida real.
- Ejecuta:

```bash
ffprobe -v error -show_streams -show_format -of json output/test-motion.mp4
```

Comprueba duración aproximada de cinco segundos, resolución, fps, codec y existencia de audio. Reproduce o inspecciona fotogramas del resultado y confirma que no hay elementos cortados. Comprueba que el WAV se puede reproducir. Si no puedes revisar visualmente o escuchar, indícalo como pendiente de revisión humana.

## 9. Dejar el entorno listo para próximas sesiones
Crea un `CLAUDE.md` en la raíz que explique propósito, comandos reales, estructura, identidad visual, reglas de seguridad, flujo de creación y prohibición de generar un video real sin una nueva instrucción. Crea `README.md` con comandos de arranque, renderizado, voz, solución de problemas y rutas. Crea un script `scripts/check-env` (o equivalente) que compruebe dependencias y archivos de prueba, y documenta cómo ejecutarlo. No añadas automatización de navegador ni dependencias adicionales hasta que sean necesarias y probadas.

## 10. Criterios de aceptación y entrega
Al finalizar, genera `docs/SETUP_REPORT.md` con fecha, sistema, arquitectura, versiones reales, dependencias instaladas/reutilizadas, licencias, comandos ejecutados, incidencias, pruebas y rutas de salida. Usa estados **OK / PENDIENTE / BLOQUEADO**, no supongas éxito. Incluye:

- [ ] Node.js, npm, Git (si necesario), Python y FFmpeg/FFprobe disponibles.
- [ ] Proyecto Motion Canvas y editor local operativos.
- [ ] Exportador de video verificado mediante MP4 real.
- [ ] Narración local verificada o alternativa documentada.
- [ ] Prueba de sincronización y reproducción.
- [ ] Estructura, tema y documentación reutilizables.
- [ ] Sin nuevas suscripciones ni APIs pagadas.
- [ ] Ningún video de capacitación real generado.

Muéstrame un resumen de lo instalado, los archivos creados, cómo iniciar el entorno en la próxima sesión y qué falta. Si hay bloqueos, explica exactamente qué acción mía necesitas. Detente al terminar esta fase; espera nuevas instrucciones para desarrollar el primer video de capacitación.

## Referencias oficiales
- Claude Code: https://code.claude.com/docs/en/setup
- Motion Canvas (inicio): https://motioncanvas.io/docs/quickstart/
- Exportador: https://motioncanvas.io/docs/rendering/video/
- Node.js: https://nodejs.org/
- Homebrew: https://brew.sh/
- FFmpeg: https://ffmpeg.org/
- Piper: https://github.com/OHF-Voice/piper1-gpl
- Piper CLI: https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/CLI.md
