# Guía de estudio y análisis NVC COVENIN 4001:2026

[Guía interactiva de La Movida de SST+](https://nvc4001.movidasst.com/). Sitio estático con 35 unidades, 13 capítulos, cinco anexos informativos y 13 herramientas de aprendizaje. Se estudia la primera revisión del proyecto de 33 páginas. El plazo del 24 de diciembre de 2026 es el que anunciaba la guía. Comprueba el estado en [SENCAMER](https://www.sencamer.gob.ve/?page_id=2271).

## Actualizar el contenido

- `study-resources.js` reúne el estado del proyecto, el aviso de portada, el archivo histórico, las referencias legales y las propuestas didácticas.
- `content.js`, `detail.js` y `labs.js` contienen capítulos, unidades, evaluaciones, notas y ejercicios. Conserva los identificadores de unidades y campos para mantener la compatibilidad con el avance local.
- `guide-v2.js` gestiona navegación, búsqueda, guardado y descargas. El navegador almacena los datos bajo `nvc4001_v2`. Los ejercicios piden información ficticia o agregada. Evita datos personales y clínicos.
- `_tools/sync.mjs` aplica las fichas y el aviso al HTML existente de las 23 rutas del mapa del sitio y actualiza las versiones de CSS y JS. Las páginas públicas se pueden leer sin JavaScript. No se requiere un proceso de compilación en el servidor.
- `_tools/preview.html` es la maqueta para capturar la vista social en un navegador a 1200 × 630. Si cambia la edición, actualiza también la maqueta y su captura en `assets/nvc4001-estudio.jpg`.

Desde la raíz del repositorio, con Node.js 20 o posterior, actualiza las páginas y verifica que la segunda ejecución no tenga cambios.

```sh
node _tools/sync.mjs
node _tools/sync.mjs --check
```

## Pruebas

Con Python 3 y Playwright para Python instalado, ejecuta `python -m playwright install chromium` si aún no tienes el navegador. La variable opcional `CHROMIUM` permite elegir un ejecutable instalado. La prueba inicia un servidor local temporal y utiliza un perfil nuevo con datos ficticios.

```sh
python _tools/regression.py
```

### Revisión del 26 de diciembre de 2026

La quinta etapa de cada unidad presenta una pregunta de análisis y una orientación de lectura. Se eliminó la actividad de la empresa ficticia, el mensaje para compartirla y la carga de datos de demostración. Las 13 herramientas conservan los borradores locales. Los enlaces de estudio retirados conducen al índice.

En Chromium 137 se comprobó la etapa Análisis en las 35 unidades y sus fichas públicas, la reanudación con notas anteriores y la apertura de los formularios sin datos de demostración. La prueba de regresión volvió a recorrer las 245 etapas y las 70 preguntas, las descargas y los cálculos. Se revisaron 57 vistas a 320 píxeles con axe-core, sin infracciones detectadas por las reglas ejecutadas ni desbordamientos horizontales.

### Revisión del 25 de diciembre de 2026

| Prioridad | Hallazgo anterior | Comprobación posterior en Chromium 137 |
| --- | --- | --- |
| Alta | El guardado confirmaba cambios perdidos al agotar la cuota. | Se simuló falta de espacio y una escritura que no persistía. Se comprobó la alerta, la descarga CSV y JSON, el reintento y la recarga. Se conservaron notas, respuestas, avance y borradores de la estructura anterior. |
| Alta | Convocatoria presentada como abierta. El numeral 8.3.2.6 atribuía la justificación a la sanción. | Se revisaron las 23 páginas, sus enlaces locales, títulos, descripciones, datos estructurados y vistas sociales. El capítulo 8 y su unidad explican la actuación justificada y distinguen la LOPCYMAT. |
| Media | Faltaban términos y subnumerales en el buscador. | Se localizaron 369 referencias indexadas y se comprobaron términos equivalentes, filtros y el retorno a resultados. |
| Media | La posición de las respuestas era predecible. | Se recorrieron 245 etapas, 70 preguntas y sus 210 alternativas. Se verificó el orden estable durante el intento y el avance tras recargar. |
| Media | El CSV de IPERC repetía campos y mostraba códigos internos. | Se descargaron los 13 ejercicios. Se contrastaron 567 cálculos con la tabla C.4 y las nueve celdas de C.5. Se probaron cinco entradas de personas inválidas y los avisos para el intervalo tolerable e IP igual a 5. |
| Media | El mapa agrupaba Apoyo y Operación sin abrir el segundo. | Se probaron los dos accesos directos, el orden de las seis notas, la navegación por numerales y el control trimestral individual. |

La revisión automática adicional con axe-core 4.10.3 abarcó las 23 páginas y 34 vistas interactivas a 320 píxeles de ancho. No detectó infracciones en las reglas ejecutadas de WCAG A y AA hasta 2.2. Falta una evaluación manual completa con tecnologías de asistencia y dispositivos físicos. El cálculo comprueba la implementación de las tablas y no valida la metodología, el cumplimiento legal de una organización ni la seguridad de una tarea.

Los navegadores pueden limitar o borrar el almacenamiento. El CSV de emergencia conserva los campos del formulario abierto, incluso si está incompleto. La copia JSON incluye todos los borradores y notas locales. La guía no importa esa copia automáticamente. Conserva los archivos en un lugar privado.
