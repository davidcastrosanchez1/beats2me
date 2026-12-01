---
name: jf-motion-studio-fase-4
description: JF Motion Studio — Fase 4 (plataforma audiovisual local). Úsalo cuando el usuario pida construir la interfaz local (dashboard en 127.0.0.1) de JF Motion Studio para gestionar proyectos, guion, storyboard, vista previa, cola de render y exportación de videos de capacitación de Grupo JF sobre el pipeline de la Fase 3, o diga "Fase 4 de JF Motion Studio". Requiere el pipeline de la Fase 3 aprobado; no despliega en Internet ni usa servicios de pago.
---

> **Requiere el Mac del usuario** y la aprobación explícita del pipeline de la Fase 3 (`jf-motion-studio-fase-3`). Si la sesión corre en la nube, pide adjuntar la carpeta del proyecto del Mac.
> **Orden de fases:** es la última fase. Al terminar, detente para la aprobación del usuario.

# JF Motion Studio — Fase 4: plataforma audiovisual local

**Instrucciones ejecutables para Claude Code | Grupo JF | macOS**

## 1. Misión y puerta de entrada
Actúa como ingeniero full-stack senior, diseñador UX/UI, especialista audiovisual y responsable de seguridad. Construye una interfaz local premium sobre el pipeline existente de la Fase 3, sin reemplazar un motor que ya funciona. El objetivo es gestionar proyectos, revisar contenido y escenas, generar vistas previas y exportar videos de capacitación con mínima intervención.

Lee CLAUDE.md, README.md, docs/SETUP_REPORT.md, los reportes de producción y docs/AUTOMATION_REPORT.md. Comprueba las pruebas de la Fase 3, comandos y rutas reales. Requiere aprobación explícita del pipeline y del piloto audiovisual. Si no consta, informa el pendiente y no comiences el dashboard. No sobrescribas proyectos ni refactorices el motor sin necesidad demostrada.

No contrates servicios ni APIs, no despliegues en Internet, no actives facturación, no subas documentos a terceros sin autorización. No asumas que el plan de Claude habilita API gratuita. El costo adicional objetivo es cero, sujeto al acceso ya contratado a Claude Code y los recursos del Mac.

## 2. Arquitectura propuesta
Reutiliza Node.js, TypeScript y las dependencias ya verificadas. Para el frontend puedes usar React + Vite si encajan con el proyecto; para el servidor local, una API Node sencilla que invoque el pipeline mediante argumentos validados y sin shell. Son decisiones de implementación propuestas: verifica compatibilidad y justifica cambios. Usa archivos JSON versionados inicialmente, no una base de datos externa. Mantén una separación clara entre UI, API, gestor de trabajos y motor de producción.

Sirve únicamente en loopback (127.0.0.1), con puerto documentado. No expongas el servidor por defecto a la red local ni pública. Aplica controles de origen, validación de Host y protección de operaciones que modifican datos. No uses CORS abierto. Verifica rutas canónicas, bloquea traversal y symlinks fuera del espacio permitido. No aceptes comandos arbitrarios del navegador. Limita tamaño y tipo de archivos, valida contenido real y no ejecutes macros ni scripts subidos. Escapa textos no confiables. Registra errores sin secretos ni contenido privado innecesario.

## 3. Experiencia de usuario y diseño
Diseña un producto corporativo premium, no una plantilla SaaS genérica. Prioriza el área de trabajo audiovisual y evita tarjetas gigantes, gradientes innecesarios y menús saturados. Usa navegación compacta, buena jerarquía tipográfica, espacios consistentes, estados de carga comprensibles y accesibilidad por teclado. Interfaz en español; adapta a escritorio y tablet, con vista móvil útil para revisión.

Identidad inicial: Distribuidora JF, azul marino #003153, azul #1886BF, turquesa #16A5B9, gris claro #F2F2F2, gris #B3B3B3 y negro #000000. Visby y The Seasons solo si están disponibles los archivos originales autorizados. Respeta el libro de marca, no reconstruyas logotipos. Tema claro como principal y oscuro opcional después de validar el primero. Permite perfiles independientes de JF Automotriz, GX Motors y JF 360 únicamente con recursos oficiales aportados; no copies automáticamente la identidad de Distribuidora JF a otras marcas.

## 4. Pantallas y funcionalidades del MVP

| Pantalla | Funciones |
|---|---|
| Inicio | Proyectos recientes, estado real, acción Nuevo video y acceso a pendientes. |
| Nuevo video | Título, fuente autorizada, marca, audiencia, objetivo, duración, voz y formato. |
| Guion | Revisar y editar narración, referencias y objetivo de aprendizaje; aprobar contenido. |
| Storyboard | Escenas ordenadas con miniaturas, duración, tipo y estado; editar parámetros y reordenar. |
| Estudio | Reproductor MP4 de vista previa, escenas, línea de tiempo, panel de propiedades y subtítulos. |
| Exportación | Configuración, progreso real, cancelación segura, resultado y reporte de calidad. |
| Marcas y voces | Recursos locales, licencias, vista previa y avisos de recursos faltantes. |
| Proyectos | Buscar, duplicar, archivar y abrir versiones sin destruir originales. |

Crea primero un flujo vertical funcional desde importar hasta exportar. Las funciones que todavía no estén implementadas deben estar desactivadas con una explicación; no uses botones falsos ni datos de éxito inventados. Las miniaturas deben provenir del render o marcarse como placeholders. El reproductor debe mostrar un archivo real; la línea de tiempo debe reflejar los tiempos del manifiesto y permitir navegar por escenas.

## 5. Integración real con Claude Code
La UI no debe aparentar tener IA integrada si solo existe Claude Code en la terminal. Para el MVP implementa una bandeja de tareas editoriales: crea un paquete local con rutas, contexto mínimo y prompt para Claude Code; muestra el comando o instrucciones reales para ejecutarlo en una sesión autorizada. Valida el manifiesto generado y permite importar/actualizar el resultado desde la aplicación.

Si el entorno y las condiciones del plan permiten una integración oficial automatizable con Claude Code, comprueba primero la documentación, permisos, autenticación y costo. Implementa solo con autorización explícita del usuario; registra límites y evita enviar documentos no autorizados. No leas tokens de sesión, no automatices inicios de sesión y no uses APIs no oficiales. Si esa integración no está disponible, conserva el puente manual de una sesión y ofrece edición local de guion. No prometas un botón autónomo de generación que no funcione.

## 6. API y gestión de trabajos
Define endpoints tipados para listar/crear proyectos, importar fuentes, validar manifiesto, guardar edición con control de versión, aprobar contenido, solicitar preview/render, consultar progreso, cancelar, verificar calidad y acceder a resultados autorizados. Documenta contratos, errores y ejemplos. No expongas rutas absolutas arbitrarias ni ejecutables al cliente.

Usa cola local persistente, inicialmente un render concurrente para evitar saturación. Estados reales: en cola, preparando, renderizando, verificando, completado, error, cancelado y requiere intervención. Progreso basado en eventos del motor, o indicador indeterminado cuando no haya medición. Guarda logs, PID propio y timestamps; al reiniciar detecta trabajos interrumpidos y permite reanudar de forma segura. No declares completado hasta que exista un MP4 válido. Cancelar afecta solamente al trabajo seleccionado y sus procesos hijos. Bloquea doble render accidental y cambios concurrentes incompatibles.

Los cambios de contenido invalidan la aprobación correspondiente y los resultados dependientes. La regeneración parcial debe usar el método comprobado en Fase 3; si no existe, informa que se requiere render completo. Preserva versiones aprobadas. No borres recursos o proyectos sin confirmación y una estrategia de recuperación.

## 7. Flujo de producción desde la interfaz
1. Crear proyecto y seleccionar documentos explícitamente.
2. Extraer contenido y validar fuentes.
3. Preparar tarea para Claude Code y recibir guion/storyboard estructurados.
4. Revisar y aprobar contenido; editar parámetros visuales.
5. Generar voz, tiempos y subtítulos con motor local.
6. Renderizar preview y revisar escenas.
7. Autorizar exportación final.
8. Renderizar MP4, verificar con FFprobe y mostrar reporte.
9. Revisar audiovisual y aprobar versión; conservar proyecto y fuentes.

Mantén controles de pausa editorial; una aprobación no habilita publicación externa. El perfil estándar es 1920x1080, 30 fps, H.264/AAC y SRT editable. Formatos adicionales solo si los componentes y pruebas los soportan. No habilites formatos por mera apariencia.

## 8. Implementación por hitos
- Hito A: shell de UI, navegación, perfiles y listado conectado a proyectos reales.
- Hito B: importación, validación y edición de manifiestos con trazabilidad.
- Hito C: integración con tareas editoriales, vista previa y edición de escenas.
- Hito D: cola de render, exportación, control de calidad y manejo de fallos.
- Hito E: pulido visual, accesibilidad, documentación y pruebas de extremo a extremo.

Entrega un MVP funcional antes de añadir analítica, colaboración, usuarios, nube, LMS o editores avanzados. Ninguno de esos extras es requisito actual. Mantén el diseño modular para futura ampliación.

## 9. Pruebas y revisión
Ejecuta build, typecheck y pruebas reales. Usa herramientas de navegador locales si están disponibles y autorizadas. Inspecciona capturas en escritorio y móvil, navegación por teclado, contraste, espacios, desbordamientos, estados vacíos y mensajes de error. No afirmes haber revisado visualmente si no se pudo.

Prueba un recorrido completo con fixture neutro: importar, generar tarea editorial, incorporar manifiesto, editar escena, aprobar, generar preview, renderizar, verificar y abrir MP4/SRT. Prueba además entrada inválida, intento de traversal, recurso faltante, error de voz, fallo de exportación, cancelar, reinicio y reanudación. Verifica que un segundo proyecto no sobrescriba al primero. Reproduce el video real o registra revisión humana pendiente. Comprueba que los comandos originales de Fase 3 siguen funcionando.

## 10. Entregables y finalización
Entrega la aplicación local y su código, comandos de instalación y arranque reales, URL local verificada, instrucciones de uso, esquema de arquitectura, pruebas y `docs/STUDIO_REPORT.md`. Incluye rutas a los resultados de prueba, capturas reales si disponibles, licencias, límites, pasos que aún requieren Claude Code y costos reales. Actualiza README.md y CLAUDE.md de forma aditiva.

Checklist de aceptación (OK / PENDIENTE / BLOQUEADO):
- [ ] Pipeline de Fase 3 aprobado y preservado.
- [ ] Interfaz local funcional, no maqueta.
- [ ] Gestión de proyectos y versiones reales.
- [ ] Importación, guion y storyboard con aprobación.
- [ ] Integración editorial claramente diferenciada de una API inexistente.
- [ ] Preview y exportación de MP4 real verificados.
- [ ] Subtítulos y reporte de calidad accesibles.
- [ ] Progreso y errores reales; cancelación y recuperación probadas.
- [ ] Seguridad local y privacidad verificadas.
- [ ] Identidad de marca y revisión visual comprobadas o pendientes indicados.
- [ ] Sin costos adicionales autorizados ni despliegue externo.

Al terminar, muestra cómo iniciar la plataforma y producir un nuevo video. Distingue lo que funciona de lo pendiente. No publiques, no despliegues ni habilites servicios pagados. Detente para aprobación del usuario.
