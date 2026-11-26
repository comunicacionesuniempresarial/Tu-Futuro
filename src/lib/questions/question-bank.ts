import type { Question } from "../scoring/types";

/** Active 15-question bank. Option order matches stored answer indices. */
export const QUESTION_BANK: Question[] = [
  {
    id: "Q1",
    layer: 1,
    dimension: "R",
    type: "single-choice",
    text: "En un trabajo grupal, ¿qué rol asumes naturalmente?",
    options: [
      "Organizo fechas y reparto tareas.",
      "Diseño la presentación.",
      "Investigo y verifico los datos.",
    ],
    images: [
      "/images/cards/forge.webp",
      "/images/cards/forest.webp",
      "/images/cards/potions.webp",
    ],
    riasecWeights: [
      { R: 0, I: 0, A: 0, S: 0, E: 0, C: 1 },
      { R: 0, I: 0, A: 1, S: 0, E: 0, C: 0 },
      { R: 0, I: 1, A: 0, S: 0, E: 0, C: 0 },
    ],
  },
  {
    id: "Q2",
    layer: 1,
    dimension: "R",
    type: "single-choice",
    text: "Es fin de semana y no tienes tareas. ¿Qué prefieres?",
    options: [
      "Arreglar algo, como la bici o la PC.",
      "Reunirme con amigos o ayudar a alguien.",
    ],
    images: [
      "/images/cards/forge.webp",
      "/images/cards/swamp.webp",
    ],
    riasecWeights: [
      { R: 1, I: 0, A: 0, S: 0, E: 0, C: 0 },
      { R: 0, I: 0, A: 0, S: 1, E: 0, C: 0 },
    ],
  },
  {
    id: "Q3",
    layer: 1,
    dimension: "I",
    type: "single-choice",
    text: "En una feria escolar, ¿qué rol prefieres?",
    options: [
      "Presentar el stand y vender la idea.",
      "Atender al público.",
      "Explicar el experimento.",
    ],
    images: [
      "/images/cards/storm.webp",
      "/images/cards/swamp.webp",
      "/images/cards/potions.webp",
    ],
    riasecWeights: [
      { R: 0, I: 0, A: 0, S: 0, E: 1, C: 0 },
      { R: 0, I: 0, A: 0, S: 1, E: 0, C: 0 },
      { R: 0, I: 1, A: 0, S: 0, E: 0, C: 0 },
    ],
  },
  {
    id: "Q4",
    layer: 1,
    dimension: "I",
    type: "single-choice",
    text: "Si un dispositivo falla, ¿qué haces primero?",
    options: [
      "Lo arreglo, reinicio o busco un tutorial.",
      "Pido ayuda a alguien que sepa más.",
    ],
    images: [
      "/images/cards/forge.webp",
      "/images/cards/swamp.webp",
    ],
    riasecWeights: [
      { R: 0.7, I: 0.3, A: 0, S: 0, E: 0, C: 0 },
      { R: 0, I: 0, A: 0, S: 1, E: 0, C: 0 },
    ],
  },
  {
    id: "Q5",
    layer: 1,
    dimension: "A",
    type: "single-choice",
    text: "¿Qué tema elegirías para una exposición?",
    options: [
      "Crear una historia, cómic o cortometraje.",
      "Investigar un fenómeno o misterio.",
      "Proponer un emprendimiento.",
    ],
    images: [
      "/images/cards/forest.webp",
      "/images/cards/potions.webp",
      "/images/cards/storm.webp",
    ],
    riasecWeights: [
      { R: 0, I: 0, A: 1, S: 0, E: 0, C: 0 },
      { R: 0, I: 1, A: 0, S: 0, E: 0, C: 0 },
      { R: 0, I: 0, A: 0, S: 0, E: 1, C: 0 },
    ],
  },
  {
    id: "Q13",
    layer: 2,
    dimension: "aptitude-logical",
    type: "single-choice",
    text: "¿Qué tan identificado te sientes con esta frase? 'Prefiero tener una guía clara antes que inventarme todo desde cero.'",
    options: [
      "Totalmente de acuerdo: me da seguridad saber qué se espera.",
      "En desacuerdo: prefiero improvisar y hacerlo a mi manera.",
    ],
    images: [
      "/images/cards/forge.webp",
      "/images/cards/forest.webp",
    ],
    aptitudeWeights: [
      [0, 1, 0, 0],
      [0, 0, 1, 0],
    ],
  },
  {
    id: "Q14",
    layer: 2,
    dimension: "aptitude-planning",
    type: "single-choice",
    text: "En un torneo o concurso del colegio, ¿cómo aportas más al equipo?",
    options: [
      "Hago los diseños del equipo.",
      "Animo al equipo y organizo la estrategia.",
      "Administro y me aseguro que todo se haga bien.",
    ],
    images: [
      "/images/cards/forest.webp",
      "/images/cards/swamp.webp",
      "/images/cards/forge.webp",
    ],
    aptitudeWeights: [
      [0, 0, 1, 0],
      [0, 0.5, 0, 0.5],
      [0, 1, 0, 0],
    ],
  },
  {
    id: "Q15",
    layer: 2,
    dimension: "aptitude-learning",
    type: "single-choice",
    text: "Cuando quieres aprender una habilidad nueva por tu cuenta, ¿qué prefieres?",
    options: [
      "Ponerla en práctica de inmediato con herramientas o simuladores.",
      "Leer artículos y ver videos para entender la teoría antes de empezar.",
    ],
    images: [
      "/images/cards/forge.webp",
      "/images/cards/potions.webp",
    ],
    aptitudeWeights: [
      [0.7, 0.3, 0, 0],
      [1, 0, 0, 0],
    ],
  },
  {
    id: "Q16",
    layer: 2,
    dimension: "aptitude-pressure",
    type: "single-choice",
    text: "Hay una discusión entre dos compañeros durante un trabajo en grupo. ¿Qué actitud tomas?",
    options: [
      "Escucho a ambos y busco un acuerdo donde nadie se sienta mal.",
      "No le doy importancia.",
      "Intervengo directamente para no perder tiempo del trabajo.",
    ],
    images: [
      "/images/cards/swamp.webp",
      "/images/cards/potions.webp",
      "/images/cards/storm.webp",
    ],
    aptitudeWeights: [
      [0, 0, 0, 1],
      // Staying out of the argument provides no evidence for an aptitude slot.
      [0, 0, 0, 0],
      [0, 0.6, 0, 0.4],
    ],
  },
  {
    id: "Q17",
    layer: 2,
    dimension: "aptitude-focus",
    type: "single-choice",
    text: "¿Sientes satisfacción cuando explicas un tema a un compañero hasta que lo entiende?",
    options: [
      "Sí: me gusta enseñar, acompañar y ver que la otra persona progresa.",
      "No tanto: prefiero avanzar a mi ritmo y concentrarme en mis tareas.",
    ],
    images: [
      "/images/cards/swamp.webp",
      "/images/cards/potions.webp",
    ],
    aptitudeWeights: [
      [0, 0, 0, 1],
      [1, 0, 0, 0],
    ],
  },
  {
    id: "Q18",
    layer: 3,
    dimension: "autonomy",
    type: "single-choice",
    text: "Si tu grupo crea una cuenta o proyecto digital escolar, ¿qué labor te atrae más?",
    options: [
      "Diseñar imágenes, tomar fotos o editar videos.",
      "Pensar estrategias para promocionarlo.",
      "Llevar el calendario, organizar archivos y revisar métricas.",
    ],
    images: [
      "/images/cards/forest.webp",
      "/images/cards/storm.webp",
      "/images/cards/forge.webp",
    ],
    valuesWeights: [
      [0.8, 0.1, 0.1, 0],
      [0.3, 0.7, 0, 0.2],
      [0.2, 0, 0.4, 0.2],
    ],
  },
  {
    id: "Q19",
    layer: 3,
    dimension: "work-style",
    type: "single-choice",
    text: "Entre estas dos actividades escolares, ¿cuál prefieres?",
    options: [
      "Armar una maqueta, un prototipo o manipular materiales físicos.",
      "Escribir un ensayo, un guion o analizar ideas en papel o computador.",
    ],
    images: [
      "/images/cards/forge.webp",
      "/images/cards/potions.webp",
    ],
    valuesWeights: [
      [0.3, 0.1, 0.4, 0],
      [0.6, 0.1, 0.2, 0],
    ],
  },
  {
    id: "Q20",
    layer: 3,
    dimension: "risk-tolerance",
    type: "single-choice",
    text: "Si tienes que organizar los materiales de un proyecto o tu lugar de estudio, ¿qué haces?",
    options: [
      "Clasifico todo en carpetas, etiquetas o listas ordenadas.",
      "Separo las herramientas útiles y quito lo que no sirve.",
      "Acomodo todo para que se vea limpio y con buen estilo.",
    ],
    images: [
      "/images/cards/forge.webp",
      "/images/cards/potions.webp",
      "/images/cards/forest.webp",
    ],
    valuesWeights: [
      [0.2, 0, 0.2, 0.1],
      [0.3, 0.2, 0.2, 0],
      [0.5, 0.1, 0.2, 0],
    ],
  },
  {
    id: "Q21",
    layer: 3,
    dimension: "schedule",
    type: "single-choice",
    text: "¿Sueles sentir curiosidad por saber cómo funcionan las cosas por dentro?",
    options: [
      "Sí, me gusta entender la lógica detrás de un algoritmo, motor o proceso.",
      "No tanto, me interesa más para qué sirve o cómo ayuda a las personas.",
    ],
    images: [
      "/images/cards/potions.webp",
      "/images/cards/swamp.webp",
    ],
    valuesWeights: [
      [0.2, 0.1, 0.2, 0],
      [0.2, 0, 0.3, 0.7],
    ],
  },
  {
    id: "Q22",
    layer: 3,
    dimension: "orientation",
    type: "single-choice",
    text: "Para celebrar el fin del año escolar, el grupo quiere hacer un recuerdo inolvidable. ¿Qué sugieres?",
    options: [
      "Organizar una salida o fiesta donde todos compartamos.",
      "Diseñar un anuario, video o libro con fotos y recuerdos.",
      "Hacer un juego con premios divertidos.",
    ],
    images: [
      "/images/cards/swamp.webp",
      "/images/cards/forest.webp",
      "/images/cards/potions.webp",
    ],
    valuesWeights: [
      [0.2, 0.1, 0.2, 1],
      [0.6, 0.1, 0.2, 0],
      [0.2, 0.3, 0.2, 0.1],
    ],
  },
];
