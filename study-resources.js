// Misma fuente para el aula interactiva y las páginas públicas. Ver _tools/sync.mjs.
(() => {
  'use strict';
  const title = 'Proyecto COVENIN 4001:2026';
  const edition = '1.ª revisión';
  const label = title + ' · ' + edition;
  const status = {
    label,
    edition,
    title,
    badge: 'PROYECTO · 1.ª REVISIÓN',
    date: '2026-12-24',
    dateText: '24 de diciembre de 2026',
    url: 'https://www.sencamer.gob.ve/?page_id=2271',
    archive:
      'https://www.sencamer.gob.ve/wp-content/uploads/2023/12/FOR-DNO-007-Observaciones-y-contribuciones-a-Proyectos-de-Normas-en-Consulta-Publica-DIC.doc',
  };
  const check =
    '<a target="_blank" rel="noopener noreferrer" href="' +
    status.url +
    '">Consultar estado en SENCAMER</a>';
  const notice =
    '<strong>' +
    label +
    '.</strong> La fecha de cierre anunciada en la guía fue el <time datetime="' +
    status.date +
    '">' +
    status.dateText +
    '</time>. ' +
    check +
    '.';
  const disclaimer =
    'Guía independiente de La Movida de SST+. Los anexos A–E son informativos. Consulta las fuentes originales y verifica las obligaciones aplicables.';
  const archive =
    '<details class="annex-fold historical"><summary>Archivo de la consulta pública · FOR-DNO-007</summary><p>' +
    notice +
    '</p><p>El formulario se conserva como referencia histórica. Comprueba los plazos y documentos de cualquier nueva convocatoria en el portal oficial.</p><a href="' +
    status.archive +
    '" rel="noopener noreferrer" target="_blank">Formulario histórico FOR-DNO-007 (.doc)</a></details>';

  const sources = {
    ley: ['LOPCYMAT', 'https://www.serviotovar.com.ve/wp-content/uploads/2024/10/LOPCYMAT.pdf'],
    reg: [
      'Reglamento Parcial de la LOPCYMAT',
      'https://medisalud.com.ve/wp-content/uploads/2020/09/Reglamento_Parcial_LOPCYMAT_2007.pdf',
    ],
    nt: ['NT-04-2023', 'https://medicinalaboraldevenezuela.com.ve/archivo/norma-tecnica-04-2023.pdf'],
    serv: [
      'Norma Técnica de los Servicios de SST',
      'https://www.piensosst.com/wp-content/uploads/2025/03/NT-SSST.pdf',
    ],
    calidad: [
      'Ley del Sistema Venezolano para la Calidad',
      'https://docs.venezuela.justia.com/federales/leyes/ley-del-sistema-venezolano-para-la-calidad.pdf',
    ],
    iso: ['ISO 45001:2018', 'https://www.iso.org/es/norma/45001'],
  };
  const cite = (id, ref) =>
    '<a target="_blank" rel="noopener noreferrer" href="' +
    sources[id][1] +
    '">' +
    sources[id][0] +
    ', ' +
    ref +
    '</a>';
  const legal = {
    voluntary: [
      'La adopción del modelo es en principio voluntaria. Una reglamentación técnica tiene carácter obligatorio. También obligan las normas técnicas de SST aprobadas por el ministerio competente. Revisa el instrumento que impone cada deber.',
      cite('calidad', 'art. 4, nums. 19 y 22') + ' · ' + cite('ley', 'art. 63'),
    ],
    program: [
      'El empleador debe elaborar e implementar un Programa de Seguridad y Salud en el Trabajo (PSST) específico para sus procesos. El SSST lo prepara con participación y consulta previa al CSSL. Tras la aprobación del Comité, corresponde presentarlo ante INPSASEL. El plan anual y el modelo de manual del anexo E son documentos de apoyo.',
      cite('ley', 'art. 61') + ' · ' + cite('reg', 'arts. 81 y 82'),
    ],
    incident: [
      'La NT-04-2023 define el incidente como un suceso vinculado al trabajo que interrumpe la actividad sin daño a la salud. Si hay lesión, evalúa si corresponde a un accidente de trabajo. Distingue el aviso inmediato, la declaración formal y la investigación con los delegados de prevención.',
      cite('nt', 'arts. 11 y 19') + ' · ' + cite('ley', 'arts. 69 y 73'),
    ],
    service: [
      'El Servicio de Seguridad y Salud en el Trabajo (SSST) se adscribe a la máxima instancia de dirección. Su coordinación corresponde a un integrante del equipo multidisciplinario. Las decisiones del servicio son de obligatorio cumplimiento y sus profesionales conservan independencia de criterio.',
      cite('serv', 'arts. 6, 7 y 11'),
    ],
    participation: [
      'El empleador debe consultar a trabajadores, organizaciones y Comité de Seguridad y Salud Laboral (CSSL) antes de cambios organizativos que los afecten o de decisiones importantes de SST. Debe facilitar que propongan mejoras.',
      cite('ley', 'art. 56.2') + ' · ' + cite('nt', 'art. 25'),
    ],
    policy: [
      'La política requiere participación y consulta previa al CSSL, fecha y firma o endoso del patrono y de los delegados de prevención. El SSST y el CSSL revisan su vigencia anualmente o cuando hay cambios.',
      cite('nt', 'arts. 15 y 16'),
    ],
    refusal: [
      'Ante un peligro inminente para su vida o salud, quien tenga motivos razonables basados en su formación y experiencia puede interrumpir la tarea sin que se considere abandono. Debe comunicarlo al delegado de prevención y al supervisor inmediato. El CSSL determina cuándo se reanuda la actividad.',
      cite('ley', 'art. 53, numeral 5'),
    ],
    diagnosis: [
      'Identifica los procesos peligrosos con los trabajadores. Examina cómo interactúan las personas, los medios, los objetos de trabajo y la organización de la actividad. La información recopilada se valida en asamblea general.',
      cite('nt', 'arts. 11 y 14, punto 1.3') + ' · ' + cite('reg', 'art. 82'),
    ],
    control: [
      'El empleador debe identificar y documentar condiciones peligrosas, evaluarlas y mantener registros actualizados. El control en la fuente tiene prioridad. La protección personal puede complementar las medidas o ser la última instancia.',
      cite('ley', 'art. 62'),
    ],
    plan: [
      'Los planes de trabajo del PSST responden a los procesos peligrosos identificados. Deben prever metas, alcance, frecuencia, responsables, procedimiento, instrumentos y recursos.',
      cite('nt', 'arts. 17 y 18'),
    ],
    training: [
      'El programa de educación e información preventiva debe prever como mínimo 16 horas trimestrales por cada trabajador que participe en el proceso productivo o de servicio. La cifra proviene de la norma técnica venezolana.',
      cite('nt', 'art. 18, punto 1.1'),
    ],
    privacy: [
      'Cada trabajador tiene pleno acceso a la información de sus exámenes preventivos. Los resultados y datos personales de salud son confidenciales frente a terceros. El acceso del titular y la comunicación a terceros tienen condiciones distintas.',
      cite('ley', 'art. 53, numerales 10 y 11'),
    ],
    review: [
      'El empleador garantiza tiempo y recursos para la participación en la evaluación periódica del PSST. El CSSL incluye las actividades de evaluación en su informe mensual ante INPSASEL.',
      cite('nt', 'art. 26'),
    ],
    emergency: [
      'La entidad debe contar con un plan de contingencia y atención de emergencias y urgencias acorde con sus procesos, así como organizar la atención de primeros auxilios y el traslado de lesionados.',
      cite('nt', 'art. 18, punto 2.11'),
    ],
    contractors: [
      'La contratación exige revisar responsabilidades de la beneficiaria y de las contratistas, condiciones de seguridad y formación de las personas involucradas.',
      cite('ley', 'arts. 57 y 58') + ' · ' + cite('nt', 'art. 23'),
    ],
    equipment: [
      'Los métodos, máquinas, herramientas y útiles han de adecuarse a las características de las personas. Hay que considerar la protección de la salud desde el diseño de los medios y puestos de trabajo.',
      cite('ley', 'arts. 60 y 63'),
    ],
    records: [
      'El empleador debe mantener actualizados los registros de prevención, seguridad y salud laborales y documentar las políticas y principios de prevención.',
      cite('ley', 'art. 56, numerales 12 y 14'),
    ],
  };
  // Unidad: fuente, propuesta para trabajar en grupo, términos de búsqueda y laboratorio relacionado.
  const links = {
    1: [
      'voluntary',
      'Distingue la finalidad preventiva del proyecto de las obligaciones legales aplicables con independencia del modelo de gestión elegido.',
      'adopción voluntaria obligatoriedad requisitos legales reglamentación',
    ],
    2: [
      'voluntary',
      'Contrasta el ámbito de aplicación del proyecto con el de las disposiciones venezolanas citadas.',
      'campo de aplicación norma voluntaria',
    ],
    3: [
      'voluntary',
      'El capítulo 3 cita el manual de SUNAFIL. Contrasta esa referencia con las notas de 9.5.1 y 11.2.1, que permiten elegir la matriz IPERC del anexo C como una opción.',
      'manual peruano matriz IPERC legislación SUNAFIL voluntaria',
      'iperc',
    ],
    '4.1–4.8': [
      'incident',
      'Compara las definiciones de incidente y accidente de trabajo. Identifica la fuente de cada término y los trámites que corresponden a cada clasificación.',
      'accidente de trabajo cuasi accidente casi accidente incidente ISO 45001 3.35 procesos peligrosos',
    ],
    '4.9–4.10': [
      'service',
      'Dibuja quién coordina el SSST y cómo comunica sus recomendaciones a la dirección.',
      'servicio propio mancomunado salud ocupacional',
      'roles',
    ],
    5.1: [
      'diagnosis',
      'Revisa qué aspectos del contexto pueden modificar la exposición y cómo influyen en las prioridades de prevención.',
      'organización del trabajo procesos peligrosos',
      'context',
    ],
    5.2: [
      'participation',
      'Distingue las necesidades de los trabajadores, los requisitos que las respaldan y los mecanismos de respuesta.',
      'partes interesadas consulta',
      'context',
    ],
    '5.3–5.4': [
      'program',
      'Contrasta los límites del sistema con los procesos que efectivamente cubre el PSST.',
      'límites programa PSST',
      'manual',
    ],
    '6.1–6.2': [
      'service',
      'Separa la decisión de asignar recursos de la evaluación técnica que justifica su uso.',
      'patrono recursos independencia profesional',
      'roles',
    ],
    6.3: [
      'participation',
      'Sigue un acuerdo del Comité desde el acta hasta su comunicación y verificación.',
      'comité de seguridad y salud laboral delegados',
      'roles',
    ],
    6.4: [
      'service',
      'Analiza las garantías de independencia técnica del SSST y cómo se documentan sus recomendaciones y las decisiones de la dirección.',
      'autonomía independencia profesional discrepancia técnica',
      'roles',
    ],
    '7.1–7.5': [
      'participation',
      'Identifica los mecanismos de consulta y participación. Revisa cómo se recogen, evalúan y responden las propuestas de los trabajadores.',
      'delegados de prevención independencia profesional consulta previa',
      'roles',
    ],
    '8.1–8.2': [
      'policy',
      'Compara la única línea de firma del modelo del anexo A con las firmas previstas en 8.2.1.2. Comprueba también el acta de consulta y la fecha de revisión.',
      'firma endoso delegados de prevención revisión anual',
      'policy',
    ],
    '8.3–8.4': [
      'refusal',
      'Analiza el derecho a interrumpir la actividad ante un peligro inminente. Identifica a quién se informa y quién determina la reanudación.',
      'retiro interrupción paralización negativa sanciones medidas disciplinarias riesgo grave e inminente 53.5',
      'policy',
    ],
    '9.1–9.2': [
      'diagnosis',
      'Contrasta la descripción de los procesos de trabajo con los hallazgos del diagnóstico y su validación en asamblea.',
      'procesos peligrosos proceso peligroso línea base asamblea',
      'diagnosis',
    ],
    '9.3–9.4': [
      'program',
      'Relaciona un proceso peligroso con una actividad del anexo D y un procedimiento del manual del anexo E. Pide evidencia de participación y ejecución en el PSST.',
      'procesos peligrosos PSST plan anual manual INPSASEL',
      'plan',
    ],
    '9.5.1–9.5.2': [
      'control',
      'Justifica la metodología. Para una medición, pide el informe, identifica el instrumento y verifica su calibración y trazabilidad.',
      'IPERC matriz laboratorio medición mediciones exposición procesos peligrosos',
      'iperc',
    ],
    '9.5.3': [
      'control',
      'Describe una medida en la fuente, cómo probarás su eficacia y qué revisarás antes de introducir cambios.',
      'jerarquía EPP equipos de protección personal',
      'hierarchy',
    ],
    '9.5.4–9.5.5': [
      'emergency',
      'Identifica cómo se relacionan los criterios de compra con la preparación y los recursos para emergencias.',
      'contingencia adquisiciones suministros',
      'change',
    ],
    10.1: [
      'plan',
      'Compara los recursos presupuestados, los disponibles y los utilizados. Analiza cómo se documenta su relación con las actividades preventivas.',
      'presupuesto personas medios financiación',
      'plan',
    ],
    10.2: [
      'training',
      'Registra por trabajador y trimestre las horas programadas y las realizadas. Verifica el aprendizaje y observa la aplicación en el puesto.',
      'capacitación formación adiestramiento educación información preventiva 16 horas trimestrales',
      'training',
    ],
    10.3: [
      'participation',
      'Revisa el procedimiento para comunicar decisiones, responder a las propuestas y verificar la comprensión.',
      'difusión sugerencias consultas',
      'roles',
    ],
    10.4: [
      'privacy',
      'Examina los criterios de acceso del titular y las medidas para preservar la confidencialidad de los datos individuales de salud.',
      'acceso a registros confidencialidad datos personales salud historia médica conservación retención',
      'manual',
    ],
    11.1: [
      'plan',
      'Distingue la ejecución, el seguimiento de los plazos y el tratamiento de las desviaciones del plan.',
      'cumplimiento legislación nacional ejecución PSST',
      'plan',
    ],
    11.2: [
      'control',
      'Analiza qué aportan la observación del trabajo, las pruebas de funcionamiento y la participación de los trabajadores a la evaluación de los controles.',
      'IPERC control operacional procesos peligrosos medidas preventivas',
      'hierarchy',
    ],
    11.3: [
      'participation',
      'Contrasta la evaluación previa de cambios temporales y permanentes. Revisa qué se verifica al restablecer las condiciones anteriores.',
      'cambio temporal permanente equipos',
      'change',
    ],
    11.4: [
      'equipment',
      'Distingue las especificaciones de compra, los criterios de aceptación y la verificación de la adecuación del equipo a las personas que lo utilizarán.',
      'adquisiciones proveedores especificaciones',
      'change',
    ],
    11.5: [
      'contractors',
      'Delimita las responsabilidades de información, coordinación y verificación ante riesgos compartidos.',
      'subcontratistas intermediarias contratación',
      'roles',
    ],
    11.6: [
      'emergency',
      'Analiza cómo se relacionan los resultados de los simulacros con la revisión del plan de emergencias.',
      'contingencia primeros auxilios emergencia simulacro',
      'corrective',
    ],
    12.1: [
      'review',
      'Compara los criterios de cumplimiento y de eficacia. Examina el numerador, el denominador y el período de medición de cada indicador.',
      'indicadores en pares cumplimiento eficacia',
      'indicators',
    ],
    '12.2–12.3': [
      'records',
      'Elige una obligación vigente y contrástala con documentos, entrevistas y observación. Distingue el criterio legal de la metodología de auditoría elegida.',
      'requisitos legales auditoría interna verificación legal',
      'audit',
    ],
    12.4: [
      'review',
      'Relaciona un resultado revisado con una decisión documentada, recursos, responsable y fecha.',
      'alta dirección rendición de cuentas',
      'indicators',
    ],
    13.1: [
      'review',
      'Comprueba con los trabajadores si cambió la exposición tras la mejora. Documenta cuándo repetir la verificación.',
      'mejora continua evaluación PSST',
      'indicators',
    ],
    13.2: [
      'control',
      'Distingue entre corregir la condición hoy y eliminar su causa. Busca otras tareas con el mismo problema.',
      'acción correctiva causa raíz desviación',
      'corrective',
    ],
    13.3: [
      'incident',
      'Distingue las responsabilidades de comunicación, declaración e investigación. Comprueba qué evidencia se conserva y cómo se verifica la eficacia de las medidas.',
      'incidente accidente de trabajo notificación declaración investigación 3.35 ISO 45001',
      'corrective',
    ],
  };
  const labNames = {
    iperc: 'IPERC',
    policy: 'Política',
    context: 'Contexto',
    roles: 'Roles',
    manual: 'Manual',
    diagnosis: 'Diagnóstico',
    plan: 'Plan anual',
    hierarchy: 'Jerarquía de controles',
    change: 'Gestión del cambio',
    training: 'Capacitación',
    indicators: 'Indicadores',
    audit: 'Auditoría',
    corrective: 'Acciones correctivas',
  };
  const labLink = (k) =>
    '<a class="practice-link" href="/#practice/' + k + '">Practicar · ' + labNames[k] + ' →</a>';
  function contrast(ref) {
    const [key, task, , lab] = links[ref];
    const [law, article] = legal[key];
    return (
      '<div class="contrast"><h3>Legislación venezolana</h3><p>' +
      law +
      '</p><p class="references">' +
      article +
      '</p><h3>Propuesta de La Movida de SST+</h3><p>' +
      task +
      '</p>' +
      (lab ? labLink(lab) : '') +
      '</div>'
    );
  }
  const annexRefs = { A: '8.1–8.2', B: '9.1–9.2', D: '9.3–9.4', E: '9.3–9.4' };
  const indexWarning =
    'La tabla C.4 clasifica el intervalo de 5 a 8 como significativo. El verde de la leyenda de C.7 lo sitúa entre los no significativos. Justifica los controles y comprueba su eficacia. El color no autoriza la tarea.';
  const methodWarning =
    'Con IP = 5, las severidades 1, 2 y 3 producen 5, 10 y 15 puntos (tolerable, moderado y moderado). Ninguna fila de C.5 coincide. No hay conversión automática entre métodos.';
  const measurement =
    'Si el riesgo amerita medición, el numeral 9.5.2.3 pide un laboratorio competente, instrumentos calibrados y trazabilidad demostrable. La matriz por sí sola no acredita la medición.';
  const ipercHelp =
    '<div class="contrast"><h3>¿Cómo se determina el índice A?</h3><p>Usa el índice de la tabla C.6. De 1 a 3 personas corresponde A = 1, de 4 a 12 corresponde A = 2 y con más de 12 corresponde A = 3.</p><p>A representa el índice del intervalo. Para calcular la probabilidad se suman los índices A, B, C y D. El nivel de riesgo resulta de multiplicar esa suma por la severidad.</p><h3>¿Cómo se interpreta el intervalo de 5 a 8?</h3><p>' +
    indexWarning +
    '</p><h3>¿Son equivalentes los métodos de valoración?</h3><p>' +
    'La tabla C.5 combina categorías cualitativas. La tabla C.6 asigna índices para el cálculo. El proyecto no define una conversión automática entre ambos métodos.' +
    '</p><p>' +
    measurement +
    '</p></div>';
  function annexHelp(letter) {
    return letter === 'C' ? ipercHelp : contrast(annexRefs[letter]);
  }
  window.NVC_RESOURCES = {
    status,
    notice,
    disclaimer,
    archive,
    links,
    legal,
    cite,
    contrast,
    annexHelp,
    indexWarning,
    methodWarning,
    measurement,
  };
})();
