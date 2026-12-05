import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  ExternalLink,
  FlaskConical,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  ELLENA_BOOK_META,
  ELLENA_CHAPTERS,
  ELLENA_GLOSSARY,
  ELLENA_ILLUSIONS,
  ELLENA_ODOR_CATEGORIES,
  ELLENA_PROPORTION_SCALE,
  ELLENA_TYPOLOGIES,
} from '../data/ellenaBookSummary';
import { tr } from '../data/i18n';
import type { StarterFormulaSpec } from '../data/starterFormulasData';
import type { AppLanguage } from '../types/perfume';

interface JeanCarlesMethodGuideProps {
  language: AppLanguage;
  jeanCarlesFormulas?: StarterFormulaSpec[];
  onSelectFormulaInCatalog?: (formulaId: string) => void;
}

type GuideModuleId =
  | 'overview'
  | 'training'
  | 'volatility'
  | 'accords'
  | 'ellena-chapters'
  | 'ellena-tools'
  | 'books';

type CurriculumPartId = 'carles' | 'ellena' | 'library';
type EllenaChapterFilter = 'all' | 'foundations' | 'craft' | 'industry';
type EllenaToolTab = 'scale' | 'illusions' | 'categories' | 'glossary';

interface AccordSeriesRow {
  materialA: number;
  materialB: number;
  highlight?: boolean;
  label?: Record<AppLanguage, string>;
}

const ACCORD_SERIES_2: AccordSeriesRow[] = [
  { materialA: 9, materialB: 1 },
  {
    materialA: 8,
    materialB: 2,
    highlight: true,
    label: {
      ru: 'Доминирует A',
      en: 'A dominates',
      it: 'Domina A',
      es: 'Domina A',
      de: 'A dominiert',
    },
  },
  { materialA: 7, materialB: 3 },
  { materialA: 6, materialB: 4 },
  {
    materialA: 5,
    materialB: 5,
    highlight: true,
    label: {
      ru: 'Равный баланс',
      en: 'Equal balance',
      it: 'Equilibrio 50/50',
      es: 'Equilibrio 50/50',
      de: 'Gleichgewicht 50/50',
    },
  },
  { materialA: 4, materialB: 6 },
  { materialA: 3, materialB: 7 },
  {
    materialA: 2,
    materialB: 8,
    highlight: true,
    label: {
      ru: 'Доминирует B',
      en: 'B dominates',
      it: 'Domina B',
      es: 'Domina B',
      de: 'B dominiert',
    },
  },
  { materialA: 1, materialB: 9 },
];

export function JeanCarlesMethodGuide({
  language,
  jeanCarlesFormulas = [],
  onSelectFormulaInCatalog,
}: JeanCarlesMethodGuideProps) {
  const [activeModule, setActiveModule] = useState<GuideModuleId>('overview');
  const [ellenaFilter, setEllenaFilter] = useState<EllenaChapterFilter>('all');
  const [ellenaToolTab, setEllenaToolTab] = useState<EllenaToolTab>('scale');
  const contentTopRef = useRef<HTMLDivElement>(null);

  const modules: {
    id: GuideModuleId;
    part: CurriculumPartId;
    number: string;
    title: string;
    subtitle: string;
  }[] = [
    {
      id: 'overview',
      part: 'carles',
      number: '01',
      title: tr(language, {
        ru: 'Философия метода и 5 правил',
        en: 'Philosophy & 5 Golden Rules',
        it: 'Filosofia del metodo e 5 regole',
        es: 'Filosofía del método y 5 reglas',
        de: 'Philosophie & 5 goldene Regeln',
      }),
      subtitle: tr(language, {
        ru: 'Зачем нужна система и с чего начать',
        en: 'Why the system works & where to begin',
        it: 'Perché funziona il sistema e da dove iniziare',
        es: 'Por qué funciona el sistema y cómo empezar',
        de: 'Warum das System funktioniert & Einstieg',
      }),
    },
    {
      id: 'training',
      part: 'carles',
      number: '02',
      title: tr(language, {
        ru: 'Тренировка обоняния (4 этапа)',
        en: 'Olfactory Training (4 Stages)',
        it: 'Allenamento olfattivo (4 fasi)',
        es: 'Entrenamiento olfativo (4 etapas)',
        de: 'Riechtraining (4 Stufen)',
      }),
      subtitle: tr(language, {
        ru: 'От контрастов к слепому утреннему затесту',
        en: 'From sharp contrasts to blind morning tests',
        it: 'Dai contrasti ai test mattutini alla cieca',
        es: 'De contrastes a catas a ciegas matinales',
        de: 'Von Kontrasten zum morgendlichen Blindtest',
      }),
    },
    {
      id: 'volatility',
      part: 'carles',
      number: '03',
      title: tr(language, {
        ru: 'Летучесть и баланс 15 : 30 : 55',
        en: 'Volatility & the 15 : 30 : 55 Ratio',
        it: 'Volatilità ed equilibrio 15 : 30 : 55',
        es: 'Volatilidad y equilibrio 15 : 30 : 55',
        de: 'Flüchtigkeit & Balance 15 : 30 : 55',
      }),
      subtitle: tr(language, {
        ru: 'Верх, модификаторы сердца и фундамент',
        en: 'Top notes, heart modifiers & base structure',
        it: 'Testa, modificatori di cuore e fondo',
        es: 'Salida, modificadores de corazón y fondo',
        de: 'Kopf, Herz-Modifikatoren & Basis',
      }),
    },
    {
      id: 'accords',
      part: 'carles',
      number: '04',
      title: tr(language, {
        ru: 'Таблицы аккордов и практика',
        en: 'Accord Charts & Practical Drills',
        it: 'Tabelle degli accordi e pratica',
        es: 'Tablas de acordes y práctica',
        de: 'Akkordtabellen & Praxistraining',
      }),
      subtitle: tr(language, {
        ru: 'Серии 9:1–1:9, «Три карандаша» и формулы',
        en: '9:1–1:9 series, Three Pencils & formulas',
        it: 'Serie 9:1–1:9, Tre Matite e formule',
        es: 'Series 9:1–1:9, Tres Lápices y fórmulas',
        de: '9:1–1:9-Reihen, Drei Stifte & Formeln',
      }),
    },
    {
      id: 'ellena-chapters',
      part: 'ellena',
      number: '05',
      title: tr(language, {
        ru: 'Эллена: «Алхимия аромата» (Главы)',
        en: 'Ellena: Alchemy of Scent (Chapters)',
        it: 'Ellena: Alchimia (Capitoli)',
        es: 'Ellena: Alquimia (Capítulos)',
        de: 'Ellena: Alchemie (Kapitel)',
      }),
      subtitle: tr(language, {
        ru: 'Введение и конспект глав I–XI',
        en: 'Introduction & digest of Chapters I–XI',
        it: 'Introduzione e sintesi dei capitoli I–XI',
        es: 'Introducción y resumen de los capítulos I–XI',
        de: 'Einleitung & Kapitel I–XI kompakt',
      }),
    },
    {
      id: 'ellena-tools',
      part: 'ellena',
      number: '06',
      title: tr(language, {
        ru: 'Инструментарий и глоссарий Эллены',
        en: 'Ellena’s Toolkit & Glossary',
        it: 'Strumenti e glossario di Ellena',
        es: 'Herramientas y glosario de Ellena',
        de: 'Ellenas Werkzeugkasten & Glossar',
      }),
      subtitle: tr(language, {
        ru: 'Шкала 1–300, иллюзии, категории, термины',
        en: '1–300 scale, illusions, categories & terms',
        it: 'Scala 1–300, illusioni, categorie e termini',
        es: 'Escala 1–300, ilusiones, categorías y glosario',
        de: '1–300-Skala, Illusionen, Kategorien & Begriffe',
      }),
    },
    {
      id: 'books',
      part: 'library',
      number: '07',
      title: tr(language, {
        ru: 'План чтения: книги и справочники',
        en: 'Reading Roadmap: Books & References',
        it: 'Percorso di lettura: libri e manuali',
        es: 'Plan de lectura: libros y manuales',
        de: 'Leseplan: Fachbücher & Nachschlagewerke',
      }),
      subtitle: tr(language, {
        ru: 'Упорядоченная подборка от старта к химии',
        en: 'Ordered reading path from foundations to chemistry',
        it: 'Selezione ordinata dalle basi alla chimica',
        es: 'Selección ordenada de la base a la química',
        de: 'Geordneter Leseweg von Basis bis Chemie',
      }),
    },
  ];

  const curriculumParts: { id: CurriculumPartId; label: string }[] = [
    {
      id: 'carles',
      label: tr(language, {
        ru: 'Часть I · Метод Жана Карля',
        en: 'Part I · The Jean Carles Method',
        it: 'Parte I · Il Metodo Jean Carles',
        es: 'Parte I · El Método Jean Carles',
        de: 'Teil I · Die Jean-Carles-Methode',
      }),
    },
    {
      id: 'ellena',
      label: tr(language, {
        ru: 'Часть II · Жан-Клод Эллена',
        en: 'Part II · Jean-Claude Ellena',
        it: 'Parte II · Jean-Claude Ellena',
        es: 'Parte II · Jean-Claude Ellena',
        de: 'Teil II · Jean-Claude Ellena',
      }),
    },
    {
      id: 'library',
      label: tr(language, {
        ru: 'Часть III · Библиотека и источники',
        en: 'Part III · Books & References',
        it: 'Parte III · Libri e Fonti',
        es: 'Parte III · Libros y Fuentes',
        de: 'Teil III · Bibliothek & Quellen',
      }),
    },
  ];

  const activeIndex = modules.findIndex((m) => m.id === activeModule);
  const currentModule = modules[activeIndex] ?? modules[0];
  const prevModule = activeIndex > 0 ? modules[activeIndex - 1] : null;
  const nextModule = activeIndex < modules.length - 1 ? modules[activeIndex + 1] : null;

  const selectModule = (id: GuideModuleId) => {
    setActiveModule(id);
    contentTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const goldenRules = [
    {
      title: tr(language, {
        ru: 'Стройте снизу вверх',
        en: 'Build from the base up',
        it: 'Costruisci dal fondo verso l’alto',
        es: 'Construye desde el fondo hacia arriba',
        de: 'Von der Basis nach oben bauen',
      }),
      body: tr(language, {
        ru: 'Сначала создайте устойчивый базовый аккорд, затем добавляйте сердце (модификаторы) и только в конце — верхние ноты.',
        en: 'First craft a stable base accord, then add heart modifiers, and only at the end crown it with top notes.',
        it: 'Crea prima un accordo di fondo stabile, poi aggiungi i modificatori di cuore e solo alla fine le note di testa.',
        es: 'Crea primero un acorde de fondo estable, luego añade los modificadores de corazón y solo al final las notas de salida.',
        de: 'Zuerst einen stabilen Basisakkord entwickeln, dann Herz-Modifikatoren und erst zum Schluss die Kopfnoten ergänzen.',
      }),
    },
    {
      title: tr(language, {
        ru: 'Краткость важнее сложности',
        en: 'Simplicity beats complexity',
        it: 'La semplicità vince',
        es: 'Menos es más',
        de: 'Klarheit schlägt Komplexität',
      }),
      body: tr(language, {
        ru: 'Не смешивайте 30 компонентов сразу. Лучшие учебные формулы состоят из 5–10 точно выверенных веществ.',
        en: 'Do not mix 30 ingredients at once. The best study formulas consist of 5–10 accurately balanced materials.',
        it: 'Non mescolare 30 ingredienti insieme. Le migliori formule didattiche contano 5–10 materie prime ben bilanciate.',
        es: 'No mezcles 30 ingredientes a la vez. Las mejores fórmulas de estudio constan de 5–10 materias primas bien calibradas.',
        de: 'Mischen Sie nicht 30 Stoffe gleichzeitig. Die besten Lernformeln bestehen aus 5–10 präzise abgestimmten Rohstoffen.',
      }),
    },
    {
      title: tr(language, {
        ru: 'Работайте в разведениях 10% и 1%',
        en: 'Work in 10% and 1% dilutions',
        it: 'Lavora con diluizioni al 10% e 1%',
        es: 'Trabaja con diluciones al 10% y 1%',
        de: 'Mit 10%- und 1%-Verdünnungen arbeiten',
      }),
      body: tr(language, {
        ru: 'Мощные вещества (альдегиды, гальбанум, дубовый мох, уд, абсолюты) в чистом виде мгновенно блокируют рецепторы.',
        en: 'Potent materials (aldehydes, galbanum, oakmoss, oud, absolutes) overwhelm olfactory receptors when smelled neat.',
        it: 'I materiali potenti (aldeidi, galbano, muschio di quercia, oud, assolute) saturano i recettori se annusati puri.',
        es: 'Los materiales potentes (aldehídos, gálbano, musgo de roble, oud, absolutos) saturan los receptores si se huelen puros.',
        de: 'Starke Stoffe (Aldehyde, Galbanum, Eichenmoos, Oud, Absolues) überfordern unverdünnt sofort die Geruchsrezeptoren.',
      }),
    },
    {
      title: tr(language, {
        ru: 'Меняйте только одну переменную за раз',
        en: 'Change one variable at a time',
        it: 'Cambia una sola variabile alla volta',
        es: 'Cambia una sola variable cada vez',
        de: 'Nur eine Variable pro Versuch ändern',
      }),
      body: tr(language, {
        ru: 'Между пробой №1 и пробой №2 изменяйте дозировку только одного вещества, иначе вы не поймёте причину изменений.',
        en: 'Between Trial #1 and Trial #2 adjust only one ingredient so you clearly understand its exact effect.',
        it: 'Tra la Prova #1 e la Prova #2 modifica un solo ingrediente, altrimenti non capirai cosa ha cambiato il risultato.',
        es: 'Entre la Prueba #1 y la Prueba #2 modifica un solo ingrediente para comprender exactamente su efecto.',
        de: 'Ändern Sie zwischen Test #1 und Test #2 nur einen einzigen Rohstoff, um dessen Wirkung exakt nachzuvollziehen.',
      }),
    },
    {
      title: tr(language, {
        ru: 'Оценивайте блоттер через 24 часа',
        en: 'Evaluate blotters after 24 hours',
        it: 'Valuta la mouillette dopo 24 ore',
        es: 'Evalúa el secante tras 24 horas',
        de: 'Riechstreifen nach 24 Stunden prüfen',
      }),
      body: tr(language, {
        ru: 'Истинное качество сцепки базы и сердца проявляется только на следующий день после испарения спирта и верхних нот.',
        en: 'The true marriage of heart and base reveals itself only the next day once all alcohol and top notes have evaporated.',
        it: 'La vera fusione tra cuore e fondo si rivela solo il giorno successivo, dopo l’evaporazione dell’alcol.',
        es: 'La verdadera unión entre corazón y fondo se revela al día siguiente, una vez evaporado el alcohol.',
        de: 'Die wahre Verschmelzung von Herz und Basis zeigt sich erst am nächsten Tag nach dem Verdunsten des Alkohols.',
      }),
    },
  ];

  const trainingStages = [
    {
      step: '01',
      timing: tr(language, {
        ru: 'Разведение 10% · пары',
        en: '10% dilution · pairs',
        it: 'Diluizione 10% · coppie',
        es: 'Dilución 10% · parejas',
        de: '10%-Verdünnung · Paare',
      }),
      title: tr(language, {
        ru: 'Метод контрастов (9 базовых эталонов)',
        en: 'Contrast Method (9 Reference Materials)',
        it: 'Metodo dei Contrasti (9 Materiali Base)',
        es: 'Método de Contrastes (9 Materiales Base)',
        de: 'Kontrastmethode (9 Referenzrohstoffe)',
      }),
      desc: tr(language, {
        ru: 'Начните с максимально непохожих друг на друга веществ в 10% разведении в спирте или DPG: Лимон, Лаванда, Герань, Гвоздика, Иланг-иланг, Пачули, Ветивер, Ванилин, Дубовый мох (Evernyl). Слушайте по парам на подписанных блоттерах, затем угадывайте вслепую.',
        en: 'Start with starkly contrasting materials at 10% dilution in ethanol or DPG: Lemon, Lavender, Geranium, Clove, Ylang-Ylang, Patchouli, Vetiver, Vanillin, and Oakmoss (Evernyl). Smell in pairs on labeled blotters, then test yourself blind.',
        it: 'Inizia con materiali molto diversi tra loro al 10% in etanolo o DPG: Limone, Lavanda, Geranio, Chiodi di Garofano, Ylang-Ylang, Patchouli, Vetiver, Vanillina e Muschio di Quercia (Evernyl). Annusa a coppie su mouillette firmate, poi alla cieca.',
        es: 'Comienza con materiales muy contrastados al 10% en etanol o DPG: Limón, Lavanda, Geranio, Clavo, Ylang-Ylang, Pachulí, Vetiver, Vainillina y Musgo de Roble (Evernyl). Huele por parejas en secantes rotulados y luego a ciegas.',
        de: 'Beginnen Sie mit stark kontrastierenden Stoffen in 10%-Verdünnung in Ethanol oder DPG: Zitrone, Lavendel, Geranie, Nelke, Ylang-Ylang, Patchouli, Vetiver, Vanillin und Eichenmoos (Evernyl). Erst paarweise auf beschrifteten Streifen, dann blind testen.',
      }),
    },
    {
      step: '02',
      timing: tr(language, {
        ru: 'Внутри одного семейства',
        en: 'Single-family comparison',
        it: 'Confronto intrafamiliare',
        es: 'Comparación intrafamiliar',
        de: 'Innerhalb einer Familie',
      }),
      title: tr(language, {
        ru: 'Сравнение оттенков внутри группы',
        en: 'Intra-Family Study & Comparison',
        it: 'Studio all’Interno della Stessa Famiglia',
        es: 'Estudio Dentro de una Misma Familia',
        de: 'Vergleich innerhalb einer Duftfamilie',
      }),
      desc: tr(language, {
        ru: 'Когда вы безошибочно узнаёте контрастные ноты, сравнивайте материалы внутри одной группы: например, все цитрусовые (Лимон, Бергамот, Сладкий апельсин, Горький апельсин, Мандарин, Петитгрейн, Нероли) или все розовые спирты (Гераниол, Цитронеллол, Нерол, Фенилэтиловый спирт).',
        en: 'Once contrasting notes are mastered, compare materials within one family: e.g., all citrus oils (Lemon, Bergamot, Sweet Orange, Bitter Orange, Mandarin, Petitgrain, Neroli) or rose alcohols (Geraniol, Citronellol, Nerol, Phenylethyl Alcohol).',
        it: 'Una volta padroneggiate le note contrastanti, confronta i materiali della stessa famiglia: es. tutti gli agrumi (Limone, Bergamotto, Arancia dolce/amara, Mandarino, Petitgrain, Neroli) o gli alcoli rosati (Geraniolo, Citronellolo, Nerolo, PEA).',
        es: 'Una vez dominados los contrastes, compara materiales de una misma familia: p. ej., todos los cítricos (Limón, Bergamota, Naranja dulce/amarga, Mandarina, Petitgrain, Neroli) o alcoholes de rosa (Geraniol, Citronelol, Nerol, PEA).',
        de: 'Vergleichen Sie danach Rohstoffe derselben Familie: z. B. alle Zitrusöle (Zitrone, Bergamotte, Süß-/Bitterorange, Mandarine, Petitgrain, Neroli) oder Rosenalkohole (Geraniol, Citronellol, Nerol, Phenylethylalkohol).',
      }),
    },
    {
      step: '03',
      timing: tr(language, {
        ru: '15 мин · 1 ч · 6 ч · 24 ч · 7 дней',
        en: '15 min · 1 h · 6 h · 24 h · 7 days',
        it: '15 min · 1 h · 6 h · 24 h · 7 gg',
        es: '15 min · 1 h · 6 h · 24 h · 7 días',
        de: '15 Min · 1 h · 6 h · 24 h · 7 Tage',
      }),
      title: tr(language, {
        ru: 'Кривая испарения от 0 минут до 7 дней',
        en: 'Evaporation Curve from 0 Minutes to 7 Days',
        it: 'Curva di Evaporazione da 0 Minuti a 7 Giorni',
        es: 'Curva de Evaporación de 0 Minutos a 7 Días',
        de: 'Verdunstungskurve von 0 Minuten bis 7 Tage',
      }),
      desc: tr(language, {
        ru: 'Никогда не оценивайте вещество только в первые 5 минут. Нанесите каплю на блоттер и записывайте запах через 15 минут, 1 час, 3 часа, 6 часов, 24 часа и через неделю. Именно так Жан Карль разделил все вещества на Верхние, Модификаторы (Сердце) и Базовые ноты.',
        en: 'Never judge a material only in the first 5 minutes. Dip a blotter and record observations at 15 min, 1 hour, 3 hours, 6 hours, 24 hours, and 7 days. This is how Jean Carles classified every material into Top Notes, Modifiers (Heart), and Base Notes.',
        it: 'Non giudicare mai una materia prima solo nei primi 5 minuti. Immergi la mouillette e annota l’odore dopo 15 min, 1 ora, 3 ore, 6 ore, 24 ore e 7 giorni. Così Jean Carles ha classificato Testa, Modificatori (Cuore) e Fondo.',
        es: 'Nunca juzgues una materia prima solo en los primeros 5 minutos. Moja el secante y anota el olor a los 15 min, 1 h, 3 h, 6 h, 24 h y 7 días. Así clasificó Jean Carles cada material en Salida, Modificadores (Corazón) y Fondo.',
        de: 'Beurteilen Sie einen Rohstoff nie nur in den ersten 5 Minuten. Notieren Sie den Duft auf dem Riechstreifen nach 15 Min., 1 Std., 3 Std., 6 Std., 24 Std. und 7 Tagen. So teilte Jean Carles alle Stoffe in Kopf-, Herz- und Basisnoten ein.',
      }),
    },
    {
      step: '04',
      timing: tr(language, {
        ru: 'Ежедневно утром · 5 блоттеров',
        en: 'Every morning · 5 blotters',
        it: 'Ogni mattina · 5 mouillette',
        es: 'Cada mañana · 5 secantes',
        de: 'Jeden Morgen · 5 Streifen',
      }),
      title: tr(language, {
        ru: 'Ежедневный ритуал «Утренний слепой затест»',
        en: 'Daily Morning Blind Smelling Ritual',
        it: 'Rituale Quotidiano del Test alla Cieca Mattutino',
        es: 'Ritual Diario de Cata a Ciegas Matinal',
        de: 'Tägliches Blind-Riechritual am Morgen',
      }),
      desc: tr(language, {
        ru: 'Лучшее время для работы носом — утро, когда рецепторы не утомлены. Подготовьте с вечера 5 блоттеров (коды напишите на обороте), а утром определите вещество и стадию его раскрытия.',
        en: 'The sharpest time for olfactory work is early morning when receptors are fresh. Prepare 5 coded blotters the evening before, then identify both the material and its drydown stage in the morning.',
        it: 'Il momento migliore per il naso è il mattino, quando i recettori sono riposati. Prepara la sera prima 5 mouillette codificate sul retro e al mattino identifica la materia prima e la sua fase di evoluzione.',
        es: 'El mejor momento para el olfato es por la mañana, con los receptores descansados. Prepara la noche anterior 5 secantes codificados al dorso y por la mañana identifica el material y su fase de secado.',
        de: 'Die beste Zeit für die Nase ist der Morgen, wenn die Rezeptoren ausgeruht sind. Bereiten Sie abends 5 codierte Riechstreifen vor und bestimmen Sie morgens Rohstoff und Entwicklungsstadium.',
      }),
    },
  ];

  const volatilityTiers = [
    {
      share: '15–25%',
      duration: tr(language, {
        ru: '1–3 часа',
        en: '1–3 hours',
        it: '1–3 ore',
        es: '1–3 horas',
        de: '1–3 Stunden',
      }),
      title: tr(language, {
        ru: '1. Верхние ноты (Голова)',
        en: '1. Top Notes (Head)',
        it: '1. Note di Testa',
        es: '1. Notas de Salida (Cabeza)',
        de: '1. Kopfnoten (Auftakt)',
      }),
      role: tr(language, {
        ru: 'Очень летучие молекулы: создают первое впечатление, искристость и свежесть старта.',
        en: 'Highly volatile molecules: create the immediate opening impression and sparkle.',
        it: 'Molecole molto volatili: creano la prima impressione e la freschezza iniziale.',
        es: 'Moléculas muy volátiles: crean la primera impresión y el frescor inicial.',
        de: 'Sehr flüchtige Moleküle: sorgen für den ersten Eindruck und frischen Auftakt.',
      }),
      items: tr(language, {
        ru: [
          'Бергамот, Лимон, Лайм, Мандарин, Сладкий и горький апельсин',
          'Лаванда, Лавандин, Розмарин, Эстрагон, Базилик, Мята',
          'Петитгрейн, Нероли, Кориандр, Кардамон, Розовый перец',
          'Линалоол, Линалилацетат, Дигидромирценол',
          'Бензилацетат, Цис-3-гексенол (свежескошенная трава)',
          'Альдегиды C-8, C-9, C-10, C-11, C-12 MNA (в 1% разведении)',
        ],
        en: [
          'Bergamot, Lemon, Lime, Mandarin, Sweet & Bitter Orange',
          'Lavender, Lavandin, Rosemary, Tarragon, Basil, Peppermint',
          'Petitgrain, Neroli, Coriander, Cardamom, Pink Pepper',
          'Linalool, Linalyl Acetate, Dihydromyrcenol',
          'Benzyl Acetate, Cis-3-Hexenol (freshly cut grass)',
          'Aldehydes C-8, C-9, C-10, C-11, C-12 MNA (at 1% dilution)',
        ],
        it: [
          'Bergamotto, Limone, Lime, Mandarino, Arancia dolce e amara',
          'Lavanda, Lavandino, Rosmarino, Dragoncello, Basilico, Menta',
          'Petitgrain, Neroli, Coriandolo, Cardamomo, Pepe Rosa',
          'Linalolo, Acetato di Linalile, Diidromircenolo',
          'Acetato di Benzile, Cis-3-Esenolo (erba appena tagliata)',
          'Aldeidi C-8, C-9, C-10, C-11, C-12 MNA (diluite all’1%)',
        ],
        es: [
          'Bergamota, Limón, Lima, Mandarina, Naranja dulce y amarga',
          'Lavanda, Lavandín, Romero, Estragón, Albahaca, Menta',
          'Petitgrain, Neroli, Cilantro, Cardamomo, Pimienta Rosa',
          'Linalol, Acetato de Linalilo, Dihidromircenol',
          'Acetato de Bencilo, Cis-3-Hexenol (hierba recién cortada)',
          'Aldehídos C-8, C-9, C-10, C-11, C-12 MNA (al 1%)',
        ],
        de: [
          'Bergamotte, Zitrone, Limette, Mandarine, Süß- & Bitterorange',
          'Lavendel, Lavandin, Rosmarin, Estragon, Basilikum, Minze',
          'Petitgrain, Neroli, Koriander, Kardamom, Rosa Pfeffer',
          'Linalool, Linalylacetat, Dihydromyrcenol',
          'Benzylacetat, Cis-3-Hexenol (frisch geschnittenes Gras)',
          'Aldehyde C-8, C-9, C-10, C-11, C-12 MNA (1% verdünnt)',
        ],
      }),
    },
    {
      share: '30–40%',
      duration: tr(language, {
        ru: '3–12 часов',
        en: '3–12 hours',
        it: '3–12 ore',
        es: '3–12 horas',
        de: '3–12 Stunden',
      }),
      title: tr(language, {
        ru: '2. Модификаторы (Сердце)',
        en: '2. Modifiers (Heart)',
        it: '2. Modificatori (Cuore)',
        es: '2. Modificadores (Corazón)',
        de: '2. Modifikatoren (Herz)',
      }),
      role: tr(language, {
        ru: 'Средняя летучесть: придают характер базовому аккорду и плавно связывают верх с базой.',
        en: 'Intermediate volatility: give character to the base accord and bridge top with base.',
        it: 'Media volatilità: danno carattere all’accordo di fondo e collegano testa e base.',
        es: 'Volatilidad media: aportan carácter al acorde base y unen salida con fondo.',
        de: 'Mittlere Flüchtigkeit: verleihen dem Basisakkord Charakter und verbinden Kopf und Basis.',
      }),
      items: tr(language, {
        ru: [
          'Роза абсолют и ЭМ, Герань, Иланг-иланг, Жасмин, Флердоранж',
          'Гераниол, Цитронеллол, Фенилэтиловый спирт (PEA), Альфа-терпинеол',
          'Гедион (Hedione), Гидроксицитронеллаль, Цикламен альдегид',
          'Гвоздика (Эвгенол), Корица, Мускатный орех, Шалфей мускатный',
          'Гальбанум, Абсолют листа фиалки, Чёрная смородина (Кассис)',
          'Амилсалицилат, Бензилсалицилат, Персиковый C-14 и Кокосовый C-18',
        ],
        en: [
          'Rose Absolute & EO, Geranium, Ylang-Ylang, Jasmine, Orange Blossom',
          'Geraniol, Citronellol, Phenylethyl Alcohol (PEA), Alpha-Terpineol',
          'Hedione, Hydroxycitronellal, Cyclamen Aldehyde',
          'Clove (Eugenol), Cinnamon, Nutmeg, Clary Sage',
          'Galbanum, Violet Leaf Absolute, Blackcurrant Bud (Cassis)',
          'Amyl Salicylate, Benzyl Salicylate, Peach C-14 & Coconut C-18',
        ],
        it: [
          'Rosa assoluta e OE, Geranio, Ylang-Ylang, Gelsomino, Fiore d’Arancio',
          'Geraniolo, Citronellolo, Alcol Feniletilico (PEA), Alfa-Terpineolo',
          'Hedione, Idrossicitronellale, Aldeide Ciclamino',
          'Chiodi di Garofano (Eugenolo), Cannella, Noce Moscata, Salvia Sclarea',
          'Galbano, Assoluta di Foglia di Violetta, Ribes Nero (Cassis)',
          'Salicilato di Amile, Salicilato di Benzile, Pesca C-14 e Cocco C-18',
        ],
        es: [
          'Rosa absoluto y AE, Geranio, Ylang-Ylang, Jazmín, Azahar',
          'Geraniol, Citronelol, Alcohol Feniletílico (PEA), Alfa-Terpineol',
          'Hedione, Hidroxicitronelal, Aldehído Ciclamen',
          'Clavo (Eugenol), Canela, Nuez Moscada, Salvia Esclarea',
          'Gálbano, Absoluto de Hoja de Violeta, Grosella Negra (Cassis)',
          'Salicilato de Amilo, Salicilato de Bencilo, Melocotón C-14 y Coco C-18',
        ],
        de: [
          'Rose Absolue & ÄÖ, Geranie, Ylang-Ylang, Jasmin, Orangenblüte',
          'Geraniol, Citronellol, Phenylethylalkohol (PEA), Alpha-Terpineol',
          'Hedione, Hydroxycitronellal, Cyclamenaldehyd',
          'Nelke (Eugenol), Zimt, Muskatnuss, Muskatellersalbei',
          'Galbanum, Veilchenblatt Absolue, Schwarze Johannisbeere (Cassis)',
          'Amylsalicylat, Benzylsalicylat, Pfirsich C-14 & Kokos C-18',
        ],
      }),
    },
    {
      share: '45–55%',
      duration: tr(language, {
        ru: '24 часа – 7+ дней',
        en: '24 hours – 7+ days',
        it: '24 ore – 7+ giorni',
        es: '24 horas – 7+ días',
        de: '24 Stunden – 7+ Tage',
      }),
      title: tr(language, {
        ru: '3. Базовые ноты (Фундамент)',
        en: '3. Base Notes (Foundation)',
        it: '3. Note di Fondo (Fondamenta)',
        es: '3. Notas de Fondo (Cimiento)',
        de: '3. Basisnoten (Fundament)',
      }),
      role: tr(language, {
        ru: 'Низкая летучесть: задают главную тему, глубину, шлейф и стойкость композиции.',
        en: 'Low volatility: define the core theme, depth, and tenacity of the perfume.',
        it: 'Bassa volatilità: definiscono il tema principale, la profondità e la tenuta.',
        es: 'Baja volatilidad: definen el tema principal, la profundidad y la fijación.',
        de: 'Geringe Flüchtigkeit: bestimmen Hauptthema, Tiefe und Haltbarkeit.',
      }),
      items: tr(language, {
        ru: [
          'Дубовый мох / Evernyl (Veramoss), Пачули, Ветивер Гаити и Ява',
          'Сандал (или Sandalore / Javanol / Bacdanol), Кедр Атласский и Вирджиния',
          'Лабданум (Цистус), Бензоин Сиам, Перуанский и Толуанский бальзамы, Ладан',
          'Ванилин, Этилванилин, Кумарин, Гелиотропин',
          'Иононы и Ироны (Фиалка / Ирис), Iso E Super, Амброксан (Ambroxan)',
          'Мускусы: Галаксолид, Этилбрассилат, Амбреттолид, Хабанолид',
        ],
        en: [
          'Oakmoss / Evernyl (Veramoss), Patchouli, Haitian & Java Vetiver',
          'Sandalwood (or Sandalore / Javanol / Bacdanol), Atlas & Virginian Cedar',
          'Labdanum (Cistus), Benzoin Siam, Peru & Tolu Balsams, Frankincense',
          'Vanillin, Ethyl Vanillin, Coumarin, Heliotropin',
          'Ionones & Irones (Violet / Orris), Iso E Super, Ambroxan',
          'Musks: Galaxolide, Ethylene Brassylate, Ambrettolide, Habanolide',
        ],
        it: [
          'Muschio di Quercia / Evernyl (Veramoss), Patchouli, Vetiver Haiti e Giava',
          'Sandalo (o Sandalore / Javanol / Bacdanol), Cedro Atlante e Virginia',
          'Labdano (Cisto), Benzoino Siam, Balsamo del Perù e di Tolù, Incenso',
          'Vanillina, Etilvanillina, Cumarina, Eliotropina',
          'Iononi e Ironi (Violetta / Iris), Iso E Super, Ambroxan',
          'Muschi: Galaxolide, Etilene Brassilato, Ambrettolide, Habanolide',
        ],
        es: [
          'Musgo de Roble / Evernyl (Veramoss), Pachulí, Vetiver Haití y Java',
          'Sándalo (o Sandalore / Javanol / Bacdanol), Cedro del Atlas y Virginia',
          'Lábdano (Cistus), Benjuí Siam, Bálsamo del Perú y de Tolú, Incienso',
          'Vainillina, Etilvainillina, Cumarina, Heliotropina',
          'Iononas e Ironas (Violeta / Iris), Iso E Super, Ambroxan',
          'Almizcles: Galaxolide, Brassilato de Etileno, Ambrettolid, Habanolide',
        ],
        de: [
          'Eichenmoos / Evernyl (Veramoss), Patchouli, Haiti- & Java-Vetiver',
          'Sandelholz (oder Sandalore / Javanol / Bacdanol), Atlas- & Virginiazeder',
          'Labdanum (Cistus), Benzoe Siam, Peru- & Tolubalsam, Weihrauch',
          'Vanillin, Ethylvanillin, Cumarin, Heliotropin',
          'Ionone & Irone (Veilchen / Iris), Iso E Super, Ambroxan',
          'Moschusstoffe: Galaxolide, Ethylenbrassylat, Ambrettolid, Habanolide',
        ],
      }),
    },
  ];

  const classicAccords = [
    {
      title: tr(language, {
        ru: '1. Базовый Шипровый аккорд (по Жану Карлю)',
        en: '1. Classic Chypre Base Accord (Jean Carles)',
        it: '1. Accordo Base Chypre Classico (Jean Carles)',
        es: '1. Acorde Base Chipre Clásico (Jean Carles)',
        de: '1. Klassischer Chypre-Basisakkord (Jean Carles)',
      }),
      recipe: tr(language, {
        ru: 'База: 6 частей Дубового мха (Evernyl 10%) + 4 части Лабданума (Амбра) + 1–2 части Пачули / Ветивера. Модификаторы: Роза, Жасмин, Метилионон. Верх: много Бергамота.',
        en: 'Base: 6 parts Oakmoss (Evernyl 10%) + 4 parts Labdanum (Amber) + 1–2 parts Patchouli / Vetiver. Modifiers: Rose, Jasmine, Methyl Ionone. Top: generous Bergamot.',
        it: 'Fondo: 6 parti Muschio di Quercia (Evernyl 10%) + 4 parti Labdano (Ambra) + 1–2 parti Patchouli / Vetiver. Modificatori: Rosa, Gelsomino, Metilionone. Testa: abbondante Bergamotto.',
        es: 'Fondo: 6 partes Musgo de Roble (Evernyl 10%) + 4 partes Lábdano (Ámbar) + 1–2 partes Pachulí / Vetiver. Modificadores: Rosa, Jazmín, Metilionona. Salida: abundante Bergamota.',
        de: 'Basis: 6 Teile Eichenmoos (Evernyl 10%) + 4 Teile Labdanum (Amber) + 1–2 Teile Patchouli / Vetiver. Herz: Rose, Jasmin, Methylionon. Kopf: reichlich Bergamotte.',
      }),
    },
    {
      title: tr(language, {
        ru: '2. Базовый Фужерный аккорд (Fougère)',
        en: '2. Classic Fougère Base Accord',
        it: '2. Accordo Base Fougère Classico',
        es: '2. Acorde Base Fougère Clásico',
        de: '2. Klassischer Fougère-Basisakkord',
      }),
      recipe: tr(language, {
        ru: 'База: 5 частей Кумарина (10%) + 3 части Дубового мха (Evernyl 10%) + 2 части Ветивера или Мускуса. Модификаторы: Герань + Амилсалицилат (клевер). Верх: Лаванда + Бергамот.',
        en: 'Base: 5 parts Coumarin (10%) + 3 parts Oakmoss (Evernyl 10%) + 2 parts Vetiver or Musk. Modifiers: Geranium + Amyl Salicylate (clover). Top: Lavender + Bergamot.',
        it: 'Fondo: 5 parti Cumarina (10%) + 3 parti Muschio di Quercia (Evernyl 10%) + 2 parti Vetiver o Muschio. Modificatori: Geranio + Salicilato di Amile. Testa: Lavanda + Bergamotto.',
        es: 'Fondo: 5 partes Cumarina (10%) + 3 partes Musgo de Roble (Evernyl 10%) + 2 partes Vetiver o Almizcle. Modificadores: Geranio + Salicilato de Amilo. Salida: Lavanda + Bergamota.',
        de: 'Basis: 5 Teile Cumarin (10%) + 3 Teile Eichenmoos (Evernyl 10%) + 2 Teile Vetiver oder Moschus. Herz: Geranie + Amylsalicylat. Kopf: Lavendel + Bergamotte.',
      }),
    },
    {
      title: tr(language, {
        ru: '3. Классический Амбровый аккорд (Ambre 83)',
        en: '3. Classic Amber Accord (Ambre 83)',
        it: '3. Accordo Ambrato Classico (Ambre 83)',
        es: '3. Acorde Ámbar Clásico (Ambre 83)',
        de: '3. Klassischer Amber-Akkord (Ambre 83)',
      }),
      recipe: tr(language, {
        ru: 'Бинарная серия Лабданум резиноид + Ванилин (в пропорции 5:5 или 6:4) с добавлением Бензоина Сиам. Даёт тёплый смолисто-бальзамический фундамент для восточных духов.',
        en: 'Binary series of Labdanum Resinoid + Vanillin (at 5:5 or 6:4 ratio) rounded with Benzoin Siam. Creates a warm resinous-balsamic foundation for oriental perfumes.',
        it: 'Serie binaria di Resinoide di Labdano + Vanillina (in rapporto 5:5 o 6:4) arrotondata con Benzoino Siam. Crea un caldo fondo resinoso-balsamico per profumi orientali.',
        es: 'Serie binaria de Resinoide de Lábdano + Vainillina (en proporción 5:5 o 6:4) redondeada con Benjuí Siam. Crea un cálido fondo resinoso-balsámico para perfumes orientales.',
        de: 'Binäre Serie aus Labdanum-Resinoid + Vanillin (im Verhältnis 5:5 oder 6:4), abgerundet mit Benzoe Siam. Bildet ein warmes harzig-balsamisches Fundament.',
      }),
    },
    {
      title: tr(language, {
        ru: '4. Современный аккорд «Объятия» (Grojsman Accord)',
        en: '4. Modern “Hug Me” Accord (Grojsman Accord)',
        it: '4. Accordo Moderno “Hug Me” (Accordo Grojsman)',
        es: '4. Acorde Moderno “Hug Me” (Acorde Grojsman)',
        de: '4. Moderner „Hug Me“-Akkord (Grojsman-Akkord)',
      }),
      recipe: tr(language, {
        ru: 'Наследие табличного метода Карля в современной парфюмерии (София Гройсман): равные части (по 25%) Iso E Super, Галаксолида, Метилионона Гамма и Гедиона.',
        en: 'The modern evolution of Carles’ proportional method (Sophia Grojsman): equal parts (25% each) of Iso E Super, Galaxolide, Methyl Ionone Gamma, and Hedione.',
        it: 'L’evoluzione moderna del metodo proporzionale di Carles (Sophia Grojsman): parti uguali (25% ciascuno) di Iso E Super, Galaxolide, Metilionone Gamma e Hedione.',
        es: 'La evolución moderna del método proporcional de Carles (Sophia Grojsman): partes iguales (25% cada uno) de Iso E Super, Galaxolide, Metilionona Gamma y Hedione.',
        de: 'Die moderne Weiterentwicklung von Carles’ Tabellenmethode (Sophia Grojsman): gleiche Teile (je 25%) Iso E Super, Galaxolide, Methylionon Gamma und Hedione.',
      }),
    },
  ];

  const pencilSteps = [
    {
      swatchClass: 'bg-[#181917]',
      title: tr(language, {
        ru: '1. Чёрный карандаш — Базовый аккорд (~55%)',
        en: '1. Black Pencil — Base Accord (~55%)',
        it: '1. Matita Nera — Accordo di Fondo (~55%)',
        es: '1. Lápiz Negro — Acorde de Fondo (~55%)',
        de: '1. Schwarzer Stift — Basisakkord (~55%)',
      }),
      text: tr(language, {
        ru: 'Запишите 2–4 базовых материала в пропорции из вашей лучшей пробы таблицы (например: 6 частей Дубового мха + 4 части Амбры/Лабданума + 2 части Ветивера).',
        en: 'Write down 2–4 base materials in the ratio selected from your best accord series trial (e.g., 6 parts Oakmoss + 4 parts Amber/Labdanum + 2 parts Vetiver).',
        it: 'Scrivi 2–4 materiali di fondo nella proporzione scelta dalla tua migliore prova della tabella (es. 6 parti Muschio di Quercia + 4 parti Ambra/Labdano + 2 parti Vetiver).',
        es: 'Anota 2–4 materiales de fondo en la proporción elegida de tu mejor prueba de la tabla (p. ej., 6 partes Musgo de Roble + 4 partes Ámbar/Lábdano + 2 partes Vetiver).',
        de: 'Notieren Sie 2–4 Basisstoffe im Verhältnis Ihres besten Tabellenversuchs (z. B. 6 Teile Eichenmoos + 4 Teile Amber/Labdanum + 2 Teile Vetiver).',
      }),
    },
    {
      swatchClass: 'bg-[#B45309]',
      title: tr(language, {
        ru: '2. Красный карандаш — Модификаторы сердца (~30%)',
        en: '2. Red Pencil — Heart Modifiers (~30%)',
        it: '2. Matita Rossa — Modificatori di Cuore (~30%)',
        es: '2. Lápiz Rojo — Modificadores de Corazón (~30%)',
        de: '2. Roter Stift — Herz-Modifikatoren (~30%)',
      }),
      text: tr(language, {
        ru: 'Добавьте цветочные и пряные ноты средней летучести, которые скруглят базу и придадут ей индивидуальность (Роза, Жасмин, Гедион, Изобутилхинолин, Гвоздика).',
        en: 'Add floral and spicy notes of medium volatility to round out the base and give it individuality (Rose, Jasmine, Hedione, Isobutyl Quinoline, Carnation/Clove).',
        it: 'Aggiungi note floreali e speziate di media volatilità per arrotondare il fondo e dargli personalità (Rosa, Gelsomino, Hedione, Isobutilchinolina, Garofano).',
        es: 'Añade notas florales y especiadas de volatilidad media para redondear el fondo y darle personalidad (Rosa, Jazmín, Hedione, Isobutilquinoleína, Clavel/Clavo).',
        de: 'Ergänzen Sie blumige und würzige Herznoten mittlerer Flüchtigkeit, die die Basis abrunden (Rose, Jasmin, Hedione, Isobutylchinolin, Nelke).',
      }),
    },
    {
      swatchClass: 'bg-[var(--theme-accent)]',
      title: tr(language, {
        ru: '3. Синий карандаш — Верхние ноты (~15%)',
        en: '3. Blue Pencil — Top Notes (~15%)',
        it: '3. Matita Blu — Note di Testa (~15%)',
        es: '3. Lápiz Azul — Notas de Salida (~15%)',
        de: '3. Blauer Stift — Kopfnoten (~15%)',
      }),
      text: tr(language, {
        ru: 'Завершите формулу летучими цитрусами, травами или альдегидами (Бергамот, Сладкий апельсин, Лаванда, Альдегид C-11), чтобы аромат искрился с первых секунд.',
        en: 'Finish the formula with volatile citruses, herbs, or aldehydes (Bergamot, Sweet Orange, Lavender, Aldehyde C-11) so the fragrance sparkles from the very first spray.',
        it: 'Completa la formula con agrumi volatili, erbe o aldeidi (Bergamotto, Arancia dolce, Lavanda, Aldeide C-11) affinché il profumo brilli fin dai primi secondi.',
        es: 'Completa la fórmula con cítricos volátiles, hierbas o aldehídos (Bergamota, Naranja dulce, Lavanda, Aldehído C-11) para que el perfume brille desde el primer segundo.',
        de: 'Vollenden Sie die Formel mit flüchtigen Zitrusnoten, Kräutern oder Aldehyden (Bergamotte, Süßorange, Lavendel, Aldehyd C-11) für einen strahlenden Auftakt.',
      }),
    },
  ];

  const readingTracks = [
    {
      stageLabel: tr(language, {
        ru: 'Ступень 1 · Метод и основы композиции',
        en: 'Stage 1 · Method & Core Composition',
        it: 'Livello 1 · Metodo e basi di composizione',
        es: 'Nivel 1 · Método y bases de composición',
        de: 'Stufe 1 · Methode & Kompositionsgrundlagen',
      }),
      stageDesc: tr(language, {
        ru: 'Изучаются в первую очередь, чтобы освоить тренировку носа, пропорции 15:30:55 и сборку простых аккордов.',
        en: 'Read first to master olfactory training, the 15:30:55 volatility balance, and simple accord building.',
        it: 'Da leggere per primi per padroneggiare l’allenamento olfattivo, le proporzioni 15:30:55 e gli accordi.',
        es: 'Leer primero para dominar el entrenamiento olfativo, el equilibrio 15:30:55 y los acordes simples.',
        de: 'Zuerst lesen für Riechtraining, 15:30:55-Balance und den Aufbau einfacher Akkorde.',
      }),
      books: [
        {
          meta: tr(language, {
            ru: 'Книга 1 · Обязательный фундамент · Recherches, 1961–1962',
            en: 'Book 1 · Mandatory Foundation · Recherches, 1961–1962',
            it: 'Libro 1 · Base obbligatoria · Recherches, 1961–1962',
            es: 'Libro 1 · Base imprescindible · Recherches, 1961–1962',
            de: 'Buch 1 · Pflichtlektüre · Recherches, 1961–1962',
          }),
          author: tr(language, {
            ru: 'Жан Карль (Jean Carles)',
            en: 'Jean Carles',
            it: 'Jean Carles',
            es: 'Jean Carles',
            de: 'Jean Carles',
          }),
          title: tr(language, {
            ru: 'Метод создания ароматов (A Method of Creation in Perfumery)',
            en: 'A Method of Creation in Perfumery',
            it: 'Un Metodo di Creazione in Profumeria',
            es: 'Un Método de Creación en Perfumería',
            de: 'Eine Methode der Parfümkreation',
          }),
          desc: tr(language, {
            ru: 'Серия статей в журнале Recherches (выпуски 11–12, Roure Bertrand Dupont). Полный разбор тренировки обоняния, таблиц летучести и построения шипровых, фужерных и цветочных баз.',
            en: 'Series of articles in Recherches (issues 11–12, Roure Bertrand Dupont). Complete guide to olfactory training, volatility charts, and constructing chypre, fougère, and floral bases.',
            it: 'Serie di articoli nella rivista Recherches (numeri 11–12, Roure Bertrand Dupont). Guida completa all’allenamento olfattivo, alle tabelle di volatilità e alle basi classiche.',
            es: 'Serie de artículos en Recherches (números 11–12, Roure Bertrand Dupont). Guía completa de entrenamiento olfativo, tablas de volatilidad y bases clásicas.',
            de: 'Artikelserie in Recherches (Ausgaben 11–12, Roure Bertrand Dupont). Vollständiger Leitfaden zu Riechtraining, Flüchtigkeitstabellen und klassischen Basen.',
          }),
          linkLabel: 'icpf.online/method-creation',
          linkUrl: 'https://www.icpf.online/method-creation',
          internalActionLabel: tr(language, {
            ru: 'Изучить курс в Части I',
            en: 'Study Part I in App',
            it: 'Studia la Parte I nell’app',
            es: 'Estudiar Parte I en la app',
            de: 'Teil I in der App öffnen',
          }),
          internalTarget: 'overview' as GuideModuleId,
        },
        {
          meta: tr(language, {
            ru: 'Книга 2 · Практический учебник',
            en: 'Book 2 · Practical Textbook',
            it: 'Libro 2 · Manuale pratico',
            es: 'Libro 2 · Manual práctico',
            de: 'Buch 2 · Praxislehrbuch',
          }),
          author: tr(language, {
            ru: 'Роберт Калкин и Стивен Джеллинек (R. Calkin & J.S. Jellinek)',
            en: 'Robert R. Calkin & J. Stephan Jellinek',
            it: 'Robert R. Calkin & J. Stephan Jellinek',
            es: 'Robert R. Calkin y J. Stephan Jellinek',
            de: 'Robert R. Calkin & J. Stephan Jellinek',
          }),
          title: tr(language, {
            ru: 'Парфюмерия: практика и принципы (Perfumery: Practice and Principles)',
            en: 'Perfumery: Practice and Principles',
            it: 'Profumeria: Pratica e Principi',
            es: 'Perfumería: Práctica y Principios',
            de: 'Parfümerie: Praxis und Prinzipien',
          }),
          desc: tr(language, {
            ru: 'Пошаговое руководство по современной парфюмерии: как устроены цветочные базы (Роза, Жасмин, Ландыш, Сирень), как работают синтетические мускусы и как модифицировать формулы.',
            en: 'Step-by-step textbook on modern perfumery: how classic floral bases (Rose, Jasmine, Muguet, Lilac) are built, how synthetic musks work, and how to balance formulas.',
            it: 'Manuale passo-passo sulla profumeria moderna: basi floreali classiche, muschi sintetici e bilanciamento delle formule.',
            es: 'Manual paso a paso de perfumería moderna: bases florales clásicas, almizcles sintéticos y equilibrio de fórmulas.',
            de: 'Schritt-für-Schritt-Lehrbuch der modernen Parfümerie: Blütenbasen, synthetische Moschusstoffe und Formelbalance.',
          }),
        },
      ],
    },
    {
      stageLabel: tr(language, {
        ru: 'Ступень 2 · Эстетика, стиль и минимализм',
        en: 'Stage 2 · Aesthetics, Voice & Minimalism',
        it: 'Livello 2 · Estetica, stile e minimalismo',
        es: 'Nivel 2 · Estética, estilo y minimalismo',
        de: 'Stufe 2 · Ästhetik, Handschrift & Minimalismus',
      }),
      stageDesc: tr(language, {
        ru: 'Учит отсекать лишнее, мыслить иллюзиями и формулировать краткие выразительные аккорды.',
        en: 'Teaches how to strip away excess ingredients, compose with olfactory illusions, and write concise accords.',
        it: 'Insegna a eliminare il superfluo, pensare per illusioni olfattive e comporre accordi essenziali.',
        es: 'Enseña a eliminar lo superfluo, componer mediante ilusiones olfativas y crear acordes nítidos.',
        de: 'Zeigt, wie man Überflüssiges weglässt, mit Duftillusionen arbeitet und klare Akkorde formuliert.',
      }),
      books: [
        {
          meta: tr(language, {
            ru: 'Книга 3 · Конспект встроен в программу · 2011',
            en: 'Book 3 · Built-in Digest Included · 2011',
            it: 'Libro 3 · Sintesi integrata nell’app · 2011',
            es: 'Libro 3 · Resumen integrado en la app · 2011',
            de: 'Buch 3 · Integrierte Zusammenfassung · 2011',
          }),
          author: ELLENA_BOOK_META.author,
          title: tr(language, {
            ru: `${ELLENA_BOOK_META.titleRu} (${ELLENA_BOOK_META.titleOriginal})`,
            en: ELLENA_BOOK_META.titleOriginal,
            it: ELLENA_BOOK_META.titleOriginal,
            es: ELLENA_BOOK_META.titleOriginal,
            de: ELLENA_BOOK_META.titleOriginal,
          }),
          desc: tr(language, {
            ru: 'Взгляд главного парфюмера Hermès: палитра менее чем из 200 материалов, логарифмическая шкала 1–300, веер фруктовых иллюзий (1+1=3), 9 категорий запахов и устройство индустрии.',
            en: 'Hermès in-house perfumer’s craft: a sub-200 material palette, the 1–300 dosage scale, fruit accord illusions (1+1=3), 9 odor categories, and industry mechanics.',
            it: 'La visione del naso di Hermès: palette da <200 materie, scala 1–300, illusioni olfattive, 9 categorie e filiera produttiva.',
            es: 'La visión del perfumista de Hermès: paleta de <200 materias, escala 1–300, ilusiones olfativas, 9 categorías e industria.',
            de: 'Einblicke des Hermès-Parfümeurs: Palette mit <200 Rohstoffen, 1–300-Skala, Duftillusionen, 9 Kategorien und Markt.',
          }),
          internalActionLabel: tr(language, {
            ru: 'Открыть конспект в Части II',
            en: 'Read Digest in Part II',
            it: 'Apri la sintesi nella Parte II',
            es: 'Abrir resumen en Parte II',
            de: 'Zusammenfassung in Teil II lesen',
          }),
          internalTarget: 'ellena-chapters' as GuideModuleId,
        },
        {
          meta: tr(language, {
            ru: 'Книга 4 · Эстетика композиции',
            en: 'Book 4 · Compositional Aesthetics',
            it: 'Libro 4 · Estetica della composizione',
            es: 'Libro 4 · Estética de la composición',
            de: 'Buch 4 · Kompositionsästhetik',
          }),
          author: tr(language, {
            ru: 'Эдмон Рудницка и Жан-Клод Эллена (E. Roudnitska / J.-C. Ellena)',
            en: 'Edmond Roudnitska & Jean-Claude Ellena',
            it: 'Edmond Roudnitska & Jean-Claude Ellena',
            es: 'Edmond Roudnitska y Jean-Claude Ellena',
            de: 'Edmond Roudnitska & Jean-Claude Ellena',
          }),
          title: tr(language, {
            ru: 'Парфюм и вопросы эстетики / Записки парфюмера',
            en: 'Le Parfum & L’Esthétique en Question / The Diary of a Nose',
            it: 'Il Profumo e l’Estetica in Questione / Diario di un Naso',
            es: 'El Perfume y la Estética en Cuestión / Diario de un Nariz',
            de: 'Das Parfüm und Fragen der Ästhetik / Tagebuch einer Nase',
          }),
          desc: tr(language, {
            ru: 'Развитие идей Жана Карля: как убирать из формулы всё лишнее и создавать читаемые шедевры (Eau Sauvage, Terre d’Hermès) из коротких лаконичных аккордов.',
            en: 'Continuation of Jean Carles’ philosophy: stripping away excess ingredients to craft legible masterpieces (Eau Sauvage, Terre d’Hermès) from concise accords.',
            it: 'Prosecuzione delle idee di Jean Carles: eliminare il superfluo per creare capolavori nitidi (Eau Sauvage, Terre d’Hermès).',
            es: 'Continuación de las ideas de Jean Carles: eliminar lo superfluo para crear obras maestras nítidas (Eau Sauvage, Terre d’Hermès).',
            de: 'Fortführung von Jean Carles’ Ideen: Überflüssiges weglassen, um aus klaren, kurzen Akkorden Meisterwerke zu schaffen.',
          }),
        },
      ],
    },
    {
      stageLabel: tr(language, {
        ru: 'Ступень 3 · Сырьё, химия и архив формул',
        en: 'Stage 3 · Raw Materials, Chemistry & Formula Archives',
        it: 'Livello 3 · Materie prime, chimica e archivi',
        es: 'Nivel 3 · Materias primas, química y archivos',
        de: 'Stufe 3 · Rohstoffe, Chemie & Formelarchive',
      }),
      stageDesc: tr(language, {
        ru: 'Справочники, к которым обращаются во время ежедневной работы за парфюмерным органом.',
        en: 'Reference volumes and formula archives consulted during daily bench work.',
        it: 'Opere di riferimento e archivi di formule da consultare durante il lavoro al banco.',
        es: 'Obras de consulta y archivos de fórmulas para el trabajo diario en laboratorio.',
        de: 'Nachschlagewerke und Formelarchive für die tägliche Arbeit an der Parfümorgel.',
      }),
      books: [
        {
          meta: tr(language, {
            ru: 'Справочник 5 · Энциклопедия душистых веществ',
            en: 'Reference 5 · Raw Materials Encyclopedia',
            it: 'Manuale 5 · Enciclopedia delle materie prime',
            es: 'Manual 5 · Enciclopedia de materias primas',
            de: 'Nachschlagewerk 5 · Rohstoff-Enzyklopädie',
          }),
          author: tr(language, {
            ru: 'Штеффен Арктандер (Steffen Arctander)',
            en: 'Steffen Arctander',
            it: 'Steffen Arctander',
            es: 'Steffen Arctander',
            de: 'Steffen Arctander',
          }),
          title: tr(language, {
            ru: 'Натуральное и синтетическое парфюмерное сырьё (Perfume and Flavor Materials)',
            en: 'Perfume and Flavor Materials of Natural Origin & Chemicals',
            it: 'Materie Prime Naturali e Sintetiche (Perfume and Flavor Materials)',
            es: 'Materias Primas Naturales y Sintéticas (Perfume and Flavor Materials)',
            de: 'Natürliche und synthetische Riechstoffe (Perfume and Flavor Materials)',
          }),
          desc: tr(language, {
            ru: 'Фундаментальный трёхтомник с детальным ольфакторным описанием тысяч эфирных масел, абсолютов, бальзамов и аромахимикатов, их стойкости и сочетаемости.',
            en: 'Monumental three-volume encyclopedia describing thousands of essential oils, absolutes, resins, and aroma chemicals, including substantivity and blending synergies.',
            it: 'Opera in tre volumi con la descrizione olfattiva di migliaia di oli essenziali, assolute, resine e molecole aromatiche.',
            es: 'Obra en tres volúmenes con la descripción olfativa de miles de aceites esenciales, absolutos, resinas y moléculas aromáticas.',
            de: 'Dreiteiliges Standardwerk mit Geruchsbeschreibungen tausender ätherischer Öle, Absolues, Harze und Aromachemikalien.',
          }),
          linkLabel: 'thegoodscentscompany.com',
          linkUrl: 'https://www.thegoodscentscompany.com',
        },
        {
          meta: tr(language, {
            ru: 'Книга 6 · Химия душистых молекул',
            en: 'Book 6 · Fragrance Chemistry',
            it: 'Libro 6 · Chimica dei profumi',
            es: 'Libro 6 · Química del perfume',
            de: 'Buch 6 · Duftstoffchemie',
          }),
          author: tr(language, {
            ru: 'Чарльз Селл (Charles S. Sell · Royal Society of Chemistry)',
            en: 'Charles S. Sell (Royal Society of Chemistry)',
            it: 'Charles S. Sell (Royal Society of Chemistry)',
            es: 'Charles S. Sell (Royal Society of Chemistry)',
            de: 'Charles S. Sell (Royal Society of Chemistry)',
          }),
          title: tr(language, {
            ru: 'Химия ароматов: от парфюмера к потребителю (The Chemistry of Fragrances)',
            en: 'The Chemistry of Fragrances: From Perfumer to Consumer',
            it: 'La Chimica delle Fragranze: dal Profumiere al Consumatore',
            es: 'La Química de las Fragancias: del Perfumista al Consumidor',
            de: 'Die Chemie der Düfte: Vom Parfümeur zum Verbraucher',
          }),
          desc: tr(language, {
            ru: 'Понятное введение в химию душистых веществ: почему спирты, альдегиды, сложные эфиры, лактоны и кетоны пахнут по-разному и как они ведут себя в спиртовом растворе.',
            en: 'Accessible introduction to fragrance chemistry: why alcohols, aldehydes, esters, lactones, and ketones smell different and how they behave in alcoholic solution.',
            it: 'Introduzione chiara alla chimica delle molecole odorose: alcoli, aldeidi, esteri, lattoni, chetoni e stabilità in alcol.',
            es: 'Introducción clara a la química aromática: alcoholes, aldehídos, ésteres, lactonas, cetonas y estabilidad en alcohol.',
            de: 'Verständliche Einführung in die Riechstoffchemie: Alkohole, Aldehyde, Ester, Lactone, Ketone und Verhalten in Ethanol.',
          }),
        },
        {
          meta: tr(language, {
            ru: 'Практикум 7 · Архив учебных формул',
            en: 'Archive 7 · Study Formula Library',
            it: 'Archivio 7 · Formule didattiche aperte',
            es: 'Archivo 7 · Fórmulas didácticas abiertas',
            de: 'Archiv 7 · Offene Lernformeln',
          }),
          author: 'Fraterworks & Basenotes DIY Community',
          title: tr(language, {
            ru: 'Открытый архив учебных формул и заметок Fraterworks',
            en: 'Fraterworks Demo Formulas & Perfumery Notes Archive',
            it: 'Archivio Formule Demo e Note di Profumeria Fraterworks',
            es: 'Archivo de Fórmulas Demo y Notas de Perfumería Fraterworks',
            de: 'Fraterworks Archiv für Demo-Formeln & Parfümerie-Notizen',
          }),
          desc: tr(language, {
            ru: 'Открытый каталог исторических и современных учебных скелетов формул (124 формулы из PDF уже встроены в раздел «Готовые формулы» нашего приложения).',
            en: 'Open library of historical and modern study formula skeletons (all 124 PDF formulas are built directly into the “Starter Formulas” section of this studio).',
            it: 'Catalogo aperto di strutture storiche e moderne (le 124 formule PDF sono già integrate nella sezione «Formule Pronte» dell’app).',
            es: 'Catálogo abierto de estructuras históricas y modernas (las 124 fórmulas PDF ya están integradas en «Fórmulas Listas» de esta app).',
            de: 'Offenes Archiv historischer und moderner Formelskelette (alle 124 PDF-Formeln sind bereits unter „Fertige Formeln“ integriert).',
          }),
          linkLabel: 'fraterworks.com/pages/demo-formulas',
          linkUrl: 'https://fraterworks.com/pages/demo-formulas',
        },
      ],
    },
  ];

  const filteredEllenaChapters = ELLENA_CHAPTERS.filter((chapter) => {
    if (ellenaFilter === 'all') return true;
    if (ellenaFilter === 'foundations') {
      return chapter.id === 'intro' || chapter.id === 'ch1' || chapter.id === 'ch2';
    }
    if (ellenaFilter === 'craft') {
      return chapter.id === 'ch3' || chapter.id === 'ch4' || chapter.id === 'ch5';
    }
    return chapter.id === 'ch6' || chapter.id === 'ch8' || chapter.id === 'ch10';
  });

  return (
    <div ref={contentTopRef} className="space-y-5">
      {/* Editorial Header */}
      <div className="rounded-xl border border-[#E1DFDD] bg-white px-5 py-4 sm:px-6 sm:py-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#605E5C]">
              <span className="font-medium text-[var(--theme-accent)]">
                {tr(language, {
                  ru: 'Курс и библиотека парфюмера',
                  en: 'Perfumer Curriculum & Library',
                  it: 'Percorso e Biblioteca del Profumiere',
                  es: 'Curso y Biblioteca del Perfumista',
                  de: 'Parfümeur-Lehrplan & Bibliothek',
                })}
              </span>
              <span aria-hidden="true">·</span>
              <span>Roure / Givaudan & J.-C. Ellena</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {tr(language, {
                  ru: `${activeIndex + 1} / ${modules.length}`,
                  en: `${activeIndex + 1} / ${modules.length}`,
                  it: `${activeIndex + 1} / ${modules.length}`,
                  es: `${activeIndex + 1} / ${modules.length}`,
                  de: `${activeIndex + 1} / ${modules.length}`,
                })}
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-[#181917] text-balance">
              {tr(language, {
                ru: 'Литература и методика обучения парфюмерии',
                en: 'Perfumery Methodology & Essential Literature',
                it: 'Metodologia Profumiera e Letteratura Essenziale',
                es: 'Metodología de Perfumería y Literatura Esencial',
                de: 'Parfümerie-Methodik & Fachliteratur',
              })}
            </h2>
            <p className="text-xs leading-relaxed text-[#605E5C]">
              {tr(language, {
                ru: 'Последовательная программа изучения: от метода Жана Карля и тренировки носа до конспекта книги Жан-Клода Эллены и структурированного плана чтения.',
                en: 'A sequential study guide: starting with Jean Carles’ olfactory method, continuing through Jean-Claude Ellena’s digest, and ending with a curated reading roadmap.',
                it: 'Un percorso di studio sequenziale: dal metodo olfattivo di Jean Carles alla sintesi di Jean-Claude Ellena fino al piano di lettura.',
                es: 'Una guía de estudio secuencial: desde el método olfativo de Jean Carles y el resumen de Jean-Claude Ellena hasta el plan de lectura ordenado.',
                de: 'Ein strukturierter Lernpfad: von Jean Carles’ Riechmethode über Jean-Claude Ellenas Buchzusammenfassung bis zum geordneten Leseplan.',
              })}
            </p>
          </div>

          <a
            href="https://www.icpf.online/method-creation"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] px-3.5 py-2 text-xs font-semibold text-[#181917] transition-colors hover:bg-[#F3F2F1] hover:text-[var(--theme-accent)] whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            <BookOpen className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
            <span>
              {tr(language, {
                ru: 'Первоисточник ICPF (Jean Carles)',
                en: 'Original ICPF Paper (Jean Carles)',
                it: 'Testo originale ICPF (Jean Carles)',
                es: 'Artículo original ICPF (Jean Carles)',
                de: 'ICPF-Originalartikel (Jean Carles)',
              })}
            </span>
            <ExternalLink className="h-3 w-3 opacity-60" />
          </a>
        </div>
      </div>

      {/* Main 2-Column Sequential Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[290px_minmax(0,1fr)] items-start">
        {/* Left: Sequential Curriculum Outline */}
        <aside className="rounded-xl border border-[#E1DFDD] bg-white p-3.5 lg:sticky lg:top-4 space-y-4">
          {curriculumParts.map((part) => {
            const partModules = modules.filter((m) => m.part === part.id);
            return (
              <div key={part.id} className="space-y-1.5">
                <div className="px-2 pt-1 text-[11px] font-semibold text-[#605E5C]">
                  {part.label}
                </div>
                <nav className="space-y-1" aria-label={part.label}>
                  {partModules.map((mod) => {
                    const active = mod.id === activeModule;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => selectModule(mod.id)}
                        className={`w-full text-left rounded-lg px-2.5 py-2 transition-colors flex items-start gap-2.5 ${
                          active
                            ? 'bg-[var(--theme-accent-soft)] text-[#181917]'
                            : 'text-[#323130] hover:bg-[#FAF9F8]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 font-mono text-xs font-bold tabular-nums shrink-0 ${
                            active ? 'text-[var(--theme-accent)]' : 'text-[#8A8886]'
                          }`}
                        >
                          {mod.number}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            className={`block text-xs leading-snug ${
                              active ? 'font-bold text-[#181917]' : 'font-semibold text-[#323130]'
                            }`}
                          >
                            {mod.title}
                          </span>
                          <span className="mt-0.5 block text-[11px] leading-snug text-[#605E5C] line-clamp-2">
                            {mod.subtitle}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            );
          })}
        </aside>

        {/* Right: Single Focused Reading Sheet + Prev/Next Progression */}
        <section className="rounded-xl border border-[#E1DFDD] bg-white">
          {/* Active Module Content */}
          <div className="p-5 sm:p-6 space-y-6">
            {/* Module Header */}
            <div className="border-b border-[#EDEBE9] pb-4 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#605E5C]">
                <span className="font-mono font-semibold tabular-nums text-[var(--theme-accent)]">
                  {tr(language, {
                    ru: `Раздел ${currentModule.number}`,
                    en: `Module ${currentModule.number}`,
                    it: `Modulo ${currentModule.number}`,
                    es: `Módulo ${currentModule.number}`,
                    de: `Abschnitt ${currentModule.number}`,
                  })}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {curriculumParts.find((p) => p.id === currentModule.part)?.label}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[#181917]">
                {currentModule.title}
              </h3>
              <p className="text-xs leading-relaxed text-[#605E5C]">{currentModule.subtitle}</p>
            </div>

            {/* MODULE 01: OVERVIEW & 5 GOLDEN RULES */}
            {activeModule === 'overview' && (
              <div className="space-y-6">
                <div className="space-y-3 max-w-3xl">
                  <h4 className="text-sm font-bold text-[#181917]">
                    {tr(language, {
                      ru: 'Почему метод Жана Карля считается фундаментом парфюмерии',
                      en: 'Why the Jean Carles Method Is the Foundation of Perfumery',
                      it: 'Perché il Metodo Jean Carles è il Fondamento della Profumeria',
                      es: 'Por qué el Método Jean Carles es la Base de la Perfumería',
                      de: 'Warum die Jean-Carles-Methode das Fundament der Parfümerie ist',
                    })}
                  </h4>
                  <p className="text-sm leading-relaxed text-[#323130]">
                    {tr(language, {
                      ru: 'Жан Карль (1892–1966) — легендарный французский парфюмер, создатель Miss Dior (1947), Ma Griffe (Carven), Tabu (Dana) и основатель знаменитой парфюмерной школы Roure (ныне Givaudan). В конце жизни он полностью потерял обоняние, но продолжал создавать шедевры исключительно по памяти — благодаря строгой системе, которую сам разработал для учеников.',
                      en: 'Jean Carles (1892–1966) was the legendary French perfumer behind Miss Dior (1947), Ma Griffe (Carven), and Tabu (Dana), and the founder of the famed Roure Perfumery School (now Givaudan). Toward the end of his life he lost his sense of smell completely, yet continued composing masterpieces purely from mental memory using the rigorous system he created for his students.',
                      it: 'Jean Carles (1892–1966) è stato il leggendario profumiere francese creatore di Miss Dior (1947), Ma Griffe (Carven) e Tabu (Dana), nonché fondatore della celebre Scuola di Profumeria Roure (oggi Givaudan). Negli ultimi anni perse completamente l’olfatto, ma continuò a creare capolavori a memoria grazie al rigoroso metodo sviluppato per i suoi allievi.',
                      es: 'Jean Carles (1892–1966) fue el legendario perfumista francés creador de Miss Dior (1947), Ma Griffe (Carven) y Tabu (Dana), y fundador de la célebre Escuela de Perfumería Roure (hoy Givaudan). Al final de su vida perdió por completo el olfato, pero siguió creando obras maestras de memoria gracias al riguroso sistema que diseñó para sus alumnos.',
                      de: 'Jean Carles (1892–1966) war der legendäre französische Parfümeur hinter Miss Dior (1947), Ma Griffe (Carven) und Tabu (Dana) sowie Gründer der berühmten Parfümerieschule Roure (heute Givaudan). Gegen Ende seines Lebens verlor er seinen Geruchssinn vollständig, schuf aber dank seines strengen Systems weiterhin Meisterwerke rein aus dem Gedächtnis.',
                    })}
                  </p>
                  <blockquote className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-4 py-3 text-xs italic leading-relaxed text-[#323130]">
                    {tr(language, {
                      ru: '«В парфюмерии не существует привилегированного "дара свыше". Как музыкант учит нотную грамоту и гаммы, так и начинающий парфюмер должен сначала натренировать ольфакторную память и научиться строить чистые простые аккорды из 2–3 веществ.» — Жан Карль',
                      en: '“In perfumery there is no mystical gift reserved for a chosen few. Just as a musician learns scales and harmony, a student perfumer must first train olfactory memory and learn to build clean, simple accords of 2 to 3 materials.” — Jean Carles',
                      it: '«In profumeria non esiste un dono mistico riservato a pochi eletti. Come un musicista studia le scale e l’armonia, così l’apprendista profumiere deve prima allenare la memoria olfattiva e imparare a costruire accordi semplici e puliti di 2 o 3 materie prime.» — Jean Carles',
                      es: '«En perfumería no existe un don místico reservado a unos pocos. Igual que el músico estudia escalas y armonía, el aprendiz de perfumista debe entrenar primero su memoria olfativa y aprender a construir acordes limpios y sencillos de 2 o 3 materias primas.» — Jean Carles',
                      de: '„In der Parfümerie gibt es keine mystische Gabe für wenige Auserwählte. Wie ein Musiker Tonleitern und Harmonielehre übt, muss auch der angehende Parfümeur zuerst sein Geruchsgedächtnis schulen und klare, einfache Akkorde aus 2 bis 3 Rohstoffen aufbauen.“ — Jean Carles',
                    })}
                  </blockquote>
                </div>

                {/* 3 Pillars of the System */}
                <div className="border-t border-[#EDEBE9] pt-5 space-y-3">
                  <h4 className="text-sm font-bold text-[#181917]">
                    {tr(language, {
                      ru: 'Три последовательные опоры метода',
                      en: 'Three Sequential Pillars of the Method',
                      it: 'I tre pilastri sequenziali del metodo',
                      es: 'Los tres pilares secuenciales del método',
                      de: 'Drei aufeinanderfolgende Säulen der Methode',
                    })}
                  </h4>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3 border border-[#EDEBE9] rounded-lg divide-y md:divide-y-0 md:divide-x divide-[#EDEBE9] bg-[#FAF9F8]">
                    <div className="p-4 space-y-1.5">
                      <div className="font-mono text-xs font-bold text-[var(--theme-accent)] tabular-nums">
                        02
                      </div>
                      <div className="text-xs font-bold text-[#181917]">
                        {tr(language, {
                          ru: 'Память носа',
                          en: 'Olfactory Memory',
                          it: 'Memoria Olfattiva',
                          es: 'Memoria Olfativa',
                          de: 'Geruchsgedächtnis',
                        })}
                      </div>
                      <p className="text-xs leading-relaxed text-[#605E5C]">
                        {tr(language, {
                          ru: 'Изучение сырья сначала по принципу контраста (лимон vs пачули), а затем внутри одного семейства (все цитрусы, все розы).',
                          en: 'Study raw materials first by contrast (lemon vs. patchouli), then within each olfactory family (all citruses, all roses).',
                          it: 'Studio delle materie prime prima per contrasto (limone vs patchouli), poi all’interno della stessa famiglia (tutti gli agrumi, tutte le rose).',
                          es: 'Estudio de materias primas primero por contraste (limón vs. pachulí) y luego dentro de cada familia (todos los cítricos, todas las rosas).',
                          de: 'Studium der Rohstoffe zuerst nach Kontrast (Zitrone vs. Patchouli), dann innerhalb einer Familie (alle Zitrusnoten, alle Rosen).',
                        })}
                      </p>
                    </div>
                    <div className="p-4 space-y-1.5">
                      <div className="font-mono text-xs font-bold text-[var(--theme-accent)] tabular-nums">
                        03
                      </div>
                      <div className="text-xs font-bold text-[#181917]">
                        {tr(language, {
                          ru: 'Скорость испарения',
                          en: 'Evaporation Curve',
                          it: 'Curva di Evaporazione',
                          es: 'Curva de Evaporación',
                          de: 'Verdunstungskurve',
                        })}
                      </div>
                      <p className="text-xs leading-relaxed text-[#605E5C]">
                        {tr(language, {
                          ru: 'Деление всех веществ по поведению на блоттере на 3 этажа: Верхние ноты (15–25%), Модификаторы сердца (30–40%) и Базовые ноты (45–55%).',
                          en: 'Classify every material on the blotter into 3 tiers: Top Notes (15–25%), Heart Modifiers (30–40%), and Base Notes (45–55%).',
                          it: 'Classificazione di ogni sostanza su mouillette in 3 livelli: Testa (15–25%), Modificatori di Cuore (30–40%) e Fondo (45–55%).',
                          es: 'Clasificación de cada sustancia en el secante en 3 niveles: Salida (15–25%), Modificadores de Corazón (30–40%) y Fondo (45–55%).',
                          de: 'Einteilung aller Stoffe auf dem Riechstreifen in 3 Ebenen: Kopfnoten (15–25%), Herz-Modifikatoren (30–40%) und Basisnoten (45–55%).',
                        })}
                      </p>
                    </div>
                    <div className="p-4 space-y-1.5">
                      <div className="font-mono text-xs font-bold text-[var(--theme-accent)] tabular-nums">
                        04
                      </div>
                      <div className="text-xs font-bold text-[#181917]">
                        {tr(language, {
                          ru: 'Таблицы 9:1 … 1:9',
                          en: '9:1 … 1:9 Series',
                          it: 'Serie 9:1 … 1:9',
                          es: 'Series 9:1 … 1:9',
                          de: '9:1 … 1:9 Serien',
                        })}
                      </div>
                      <p className="text-xs leading-relaxed text-[#605E5C]">
                        {tr(language, {
                          ru: 'Построение аромата начинается с базового аккорда (2–3 базовых вещества в серии 9:1, 8:2 … 1:9), к которому добавляются модификаторы и верх.',
                          en: 'Every perfume begins with a base accord (2–3 base materials tested in 9:1, 8:2 … 1:9 ratios), then dressed with heart modifiers and top notes.',
                          it: 'Ogni profumo nasce da un accordo di fondo (2–3 basi testate in serie 9:1, 8:2 … 1:9), vestito poi con modificatori di cuore e note di testa.',
                          es: 'Todo perfume nace de un acorde base (2–3 bases probadas en serie 9:1, 8:2 … 1:9), vestido luego con modificadores de corazón y salida.',
                          de: 'Jedes Parfüm beginnt mit einem Basisakkord (2–3 Basisstoffe in der Reihe 9:1, 8:2 … 1:9), ergänzt durch Herz-Modifikatoren und Kopfnoten.',
                        })}
                      </p>
                    </div>
                  </div>
                </div>

                {/* 5 Golden Rules — clean numbered editorial list */}
                <div className="border-t border-[#EDEBE9] pt-5 space-y-3">
                  <h4 className="text-sm font-bold text-[#181917]">
                    {tr(language, {
                      ru: '5 золотых правил для новичка',
                      en: '5 Golden Rules for Beginners',
                      it: '5 Regole d’Oro per Principianti',
                      es: '5 Reglas de Oro para Principiantes',
                      de: '5 Goldene Regeln für Einsteiger',
                    })}
                  </h4>
                  <ol className="divide-y divide-[#EDEBE9] border-t border-b border-[#EDEBE9]">
                    {goldenRules.map((rule, idx) => (
                      <li key={rule.title} className="py-3 flex items-start gap-3">
                        <span className="font-mono text-xs font-bold tabular-nums text-[var(--theme-accent)] pt-0.5 shrink-0">
                          0{idx + 1}.
                        </span>
                        <div className="space-y-0.5 text-xs leading-relaxed">
                          <div className="font-semibold text-[#181917]">{rule.title}</div>
                          <p className="text-[#4B4E49]">{rule.body}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            )}

            {/* MODULE 02: OLFACTORY TRAINING */}
            {activeModule === 'training' && (
              <div className="space-y-5">
                <p className="text-sm leading-relaxed text-[#323130] max-w-3xl">
                  {tr(language, {
                    ru: 'Методика школы Roure / Givaudan: как выстроить в голове безошибочный каталог запахов за 4 последовательных этапа — от грубых различий к тонким нюансам и времени жизни на блоттере.',
                    en: 'The Roure / Givaudan curriculum: how to build an unmistakable mental catalog of scents across 4 sequential stages — from broad contrasts to fine nuances and blotter drydown.',
                    it: 'Il programma della scuola Roure / Givaudan: come costruire un catalogo mentale infallibile in 4 fasi sequenziali.',
                    es: 'El programa de la escuela Roure / Givaudan: cómo construir un catálogo mental infalible en 4 etapas secuenciales.',
                    de: 'Das Lehrprogramm von Roure / Givaudan: wie Sie in 4 aufeinanderfolgenden Stufen ein sicheres Geruchsgedächtnis aufbauen.',
                  })}
                </p>

                <div className="divide-y divide-[#EDEBE9] border-t border-b border-[#EDEBE9]">
                  {trainingStages.map((stage) => (
                    <div
                      key={stage.step}
                      className="py-4 grid grid-cols-1 gap-2 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-5"
                    >
                      <div className="space-y-0.5">
                        <div className="font-mono text-xs font-bold tabular-nums text-[var(--theme-accent)]">
                          {tr(language, {
                            ru: `Этап ${stage.step}`,
                            en: `Stage ${stage.step}`,
                            it: `Fase ${stage.step}`,
                            es: `Etapa ${stage.step}`,
                            de: `Stufe ${stage.step}`,
                          })}
                        </div>
                        <div className="text-[11px] text-[#605E5C]">{stage.timing}</div>
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-[#181917]">{stage.title}</h4>
                        <p className="text-xs leading-relaxed text-[#323130] max-w-3xl">
                          {stage.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* MODULE 03: VOLATILITY & 15:30:55 */}
            {activeModule === 'volatility' && (
              <div className="space-y-6">
                <p className="text-sm leading-relaxed text-[#323130] max-w-3xl">
                  {tr(language, {
                    ru: 'Жан Карль рекомендует начинать сборку полноценных духов с классического баланса: 15–20% Верхние ноты · 30% Модификаторы сердца · 50–55% Базовые ноты.',
                    en: 'Jean Carles recommends structuring balanced perfumes around the classic ratio: 15–20% Top Notes · 30% Heart Modifiers · 50–55% Base Notes.',
                    it: 'Jean Carles consiglia di strutturare un profumo equilibrato secondo il rapporto classico: 15–20% Testa · 30% Modificatori di Cuore · 50–55% Fondo.',
                    es: 'Jean Carles recomienda estructurar un perfume equilibrado según la proporción clásica: 15–20% Salida · 30% Modificadores de Corazón · 50–55% Fondo.',
                    de: 'Jean Carles empfiehlt für ausgewogene Parfüms das klassische Verhältnis: 15–20% Kopfnoten · 30% Herz-Modifikatoren · 50–55% Basisnoten.',
                  })}
                </p>

                {/* Proportion Bar Visualization */}
                <div className="space-y-2">
                  <div className="flex h-3 w-full overflow-hidden rounded-md border border-[#E1DFDD]">
                    <div
                      className="bg-[var(--theme-accent)]/35 border-r border-white"
                      style={{ width: '15%' }}
                    />
                    <div
                      className="bg-[var(--theme-accent)]/65 border-r border-white"
                      style={{ width: '30%' }}
                    />
                    <div className="bg-[#181917]" style={{ width: '55%' }} />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#605E5C] font-mono tabular-nums">
                    <span>
                      15%{' '}
                      <span className="font-sans text-[#323130]">
                        {tr(language, {
                          ru: 'Верх',
                          en: 'Top',
                          it: 'Testa',
                          es: 'Salida',
                          de: 'Kopf',
                        })}
                      </span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      30%{' '}
                      <span className="font-sans text-[#323130]">
                        {tr(language, {
                          ru: 'Модификаторы сердца',
                          en: 'Heart Modifiers',
                          it: 'Modificatori di Cuore',
                          es: 'Modificadores',
                          de: 'Herz-Modifikatoren',
                        })}
                      </span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      55%{' '}
                      <span className="font-sans text-[#323130]">
                        {tr(language, {
                          ru: 'База',
                          en: 'Base',
                          it: 'Fondo',
                          es: 'Fondo',
                          de: 'Basis',
                        })}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Structured 3-Tier Breakdown */}
                <div className="divide-y divide-[#EDEBE9] border-t border-b border-[#EDEBE9]">
                  {volatilityTiers.map((tier) => (
                    <div
                      key={tier.title}
                      className="py-4 grid grid-cols-1 gap-3 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6"
                    >
                      <div className="space-y-1">
                        <div className="flex items-baseline gap-2 text-xs text-[#605E5C] font-mono tabular-nums">
                          <span className="font-bold text-[var(--theme-accent)]">{tier.share}</span>
                          <span aria-hidden="true">·</span>
                          <span>{tier.duration}</span>
                        </div>
                        <h4 className="text-sm font-bold text-[#181917]">{tier.title}</h4>
                        <p className="text-xs leading-relaxed text-[#605E5C]">{tier.role}</p>
                      </div>
                      <ul className="space-y-1.5 text-xs leading-relaxed text-[#323130] list-disc pl-4">
                        {tier.items.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* MODULE 04: ACCORD CHARTS, THREE PENCILS & LIVE FORMULAS */}
            {activeModule === 'accords' && (
              <div className="space-y-7">
                {/* 4A. Binary Accord Series */}
                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-[#181917]">
                    {tr(language, {
                      ru: '4.1. Бинарные и тройные таблицы аккордов (9:1 → 1:9)',
                      en: '4.1. Binary & Ternary Accord Series Charts (9:1 → 1:9)',
                      it: '4.1. Tabelle Binarie e Ternarie degli Accordi (9:1 → 1:9)',
                      es: '4.1. Tablas Binarias y Ternarias de Acordes (9:1 → 1:9)',
                      de: '4.1. Binäre & Ternäre Akkordtabellen (9:1 → 1:9)',
                    })}
                  </h4>
                  <p className="text-xs leading-relaxed text-[#323130] max-w-3xl">
                    {tr(language, {
                      ru: 'Как найти идеальную пропорцию двух веществ A и B? Жан Карль запрещал смешивать «на глаз». Вместо этого создаётся линейка из 9 проб по 10 капель (или 10 частей): от 9A + 1B до 1A + 9B. На практике для экономии времени и сырья Карль советовал сначала смешать только 3 ключевые точки: 8:2, 5:5 и 2:8.',
                      en: 'How do you find the ideal ratio between two materials A and B? Jean Carles forbade guessing by eye. Instead, prepare a series of 9 trials totaling 10 drops (or 10 parts): from 9A + 1B to 1A + 9B. To save time and materials, Carles advised testing the 3 key checkpoints first: 8:2, 5:5, and 2:8.',
                      it: 'Come trovare la proporzione ideale tra due materie prime A e B? Jean Carles vietava di mescolare «a occhio». Si prepara invece una serie di 9 prove da 10 gocce (o 10 parti): da 9A + 1B a 1A + 9B. Per risparmiare tempo e materie prime, Carles consigliava di testare prima i 3 punti chiave: 8:2, 5:5 e 2:8.',
                      es: '¿Cómo encontrar la proporción ideal entre dos materias primas A y B? Jean Carles prohibía mezclar «a ojo». En su lugar, se prepara una serie de 9 pruebas de 10 gotas (o 10 partes): de 9A + 1B a 1A + 9B. Para ahorrar tiempo y material, Carles aconsejaba probar primero los 3 puntos clave: 8:2, 5:5 y 2:8.',
                      de: 'Wie findet man das ideale Verhältnis zweier Rohstoffe A und B? Jean Carles lehnte das Mischen „nach Augenmaß“ ab. Stattdessen wird eine 9er-Reihe zu je 10 Tropfen (oder 10 Teilen) angelegt: von 9A + 1B bis 1A + 9B. Um Zeit und Material zu sparen, empfahl Carles zuerst die 3 Eckpunkte 8:2, 5:5 und 2:8 zu testen.',
                    })}
                  </p>

                  <div className="overflow-x-auto rounded-lg border border-[#E1DFDD]">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#FAF9F8] border-b border-[#E1DFDD] text-[#323130]">
                          <th className="py-2.5 px-3 font-bold">
                            {tr(language, {
                              ru: 'Вещество / Проба',
                              en: 'Material / Trial',
                              it: 'Materia Prima / Prova',
                              es: 'Materia Prima / Prueba',
                              de: 'Rohstoff / Probe',
                            })}
                          </th>
                          {ACCORD_SERIES_2.map((row, idx) => (
                            <th
                              key={idx}
                              className={`py-2.5 px-2.5 text-center font-mono tabular-nums ${
                                row.highlight
                                  ? 'bg-[var(--theme-accent-soft)] text-[var(--theme-accent)] font-bold'
                                  : ''
                              }`}
                            >
                              #{idx + 1}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDEBE9]">
                        <tr>
                          <td className="py-2.5 px-3 font-medium text-[#181917]">
                            {tr(language, {
                              ru: 'Материал A (например, Дубовый мох 10%)',
                              en: 'Material A (e.g., Oakmoss 10%)',
                              it: 'Materiale A (es. Muschio di Quercia 10%)',
                              es: 'Material A (p. ej., Musgo de Roble 10%)',
                              de: 'Rohstoff A (z. B. Eichenmoos 10%)',
                            })}
                          </td>
                          {ACCORD_SERIES_2.map((row, idx) => (
                            <td
                              key={idx}
                              className={`py-2.5 px-2.5 text-center font-mono tabular-nums ${
                                row.highlight
                                  ? 'bg-[var(--theme-accent-soft)] font-bold text-[var(--theme-accent)]'
                                  : 'text-[#323130]'
                              }`}
                            >
                              {row.materialA}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3 font-medium text-[#181917]">
                            {tr(language, {
                              ru: 'Материал B (например, Лабданум / Амбра 10%)',
                              en: 'Material B (e.g., Labdanum / Amber 10%)',
                              it: 'Materiale B (es. Labdano / Ambra 10%)',
                              es: 'Material B (p. ej., Lábdano / Ámbar 10%)',
                              de: 'Rohstoff B (z. B. Labdanum / Amber 10%)',
                            })}
                          </td>
                          {ACCORD_SERIES_2.map((row, idx) => (
                            <td
                              key={idx}
                              className={`py-2.5 px-2.5 text-center font-mono tabular-nums ${
                                row.highlight
                                  ? 'bg-[var(--theme-accent-soft)] font-bold text-[var(--theme-accent)]'
                                  : 'text-[#323130]'
                              }`}
                            >
                              {row.materialB}
                            </td>
                          ))}
                        </tr>
                        <tr className="bg-[#FAF9F8] text-[11px] text-[#605E5C]">
                          <td className="py-2 px-3 font-medium">
                            {tr(language, {
                              ru: 'Приоритет затеста',
                              en: 'Testing Priority',
                              it: 'Priorità di Test',
                              es: 'Prioridad de Prueba',
                              de: 'Test-Priorität',
                            })}
                          </td>
                          {ACCORD_SERIES_2.map((row, idx) => (
                            <td key={idx} className="py-2 px-2 text-center">
                              {row.label ? row.label[language] : '—'}
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 4B. 4 Classic Base Accords */}
                <div className="border-t border-[#EDEBE9] pt-5 space-y-3">
                  <h4 className="text-sm font-bold text-[#181917]">
                    {tr(language, {
                      ru: '4.2. Четыре классических учебных аккорда',
                      en: '4.2. Four Classic Study Accords',
                      it: '4.2. Quattro accordi didattici classici',
                      es: '4.2. Cuatro acordes clásicos de estudio',
                      de: '4.2. Vier klassische Lern-Akkorde',
                    })}
                  </h4>
                  <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
                    {classicAccords.map((acc) => (
                      <div key={acc.title} className="border-b border-[#EDEBE9] pb-3 space-y-1">
                        <div className="text-xs font-bold text-[#181917]">{acc.title}</div>
                        <p className="text-xs leading-relaxed text-[#4B4E49]">{acc.recipe}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4C. Exercise of 3 Pencils */}
                <div className="border-t border-[#EDEBE9] pt-5 space-y-3">
                  <h4 className="text-sm font-bold text-[#181917]">
                    {tr(language, {
                      ru: '4.3. Упражнение «Три цветных карандаша» (Чёрный, Красный, Синий)',
                      en: '4.3. The “Three Colored Pencils” Exercise (Black, Red, Blue)',
                      it: '4.3. L’esercizio delle «Tre Matite Colorate» (Nero, Rosso, Blu)',
                      es: '4.3. El ejercicio de los «Tres Lápices de Colores» (Negro, Rojo, Azul)',
                      de: '4.3. Die Übung der „Drei Farbstifte“ (Schwarz, Rot, Blau)',
                    })}
                  </h4>
                  <p className="text-xs leading-relaxed text-[#323130] max-w-3xl">
                    {tr(language, {
                      ru: 'В школе Roure студенты сдавали формулы на бумаге тремя цветами, чтобы преподаватель с одного взгляда видел архитектуру испарения:',
                      en: 'At the Roure school, students wrote their formulas using three colored pencils so the instructor could verify the evaporation architecture at a glance:',
                      it: 'Alla scuola Roure gli studenti scrivevano le formule con tre matite colorate affinché l’insegnante potesse verificare a colpo d’occhio l’architettura di evaporazione:',
                      es: 'En la escuela Roure los alumnos escribían sus fórmulas con tres lápices de colores para que el profesor viera de un vistazo la arquitectura de evaporación:',
                      de: 'An der Roure-Schule schrieben Studenten ihre Formeln mit drei Farbstiften, damit der Lehrer die Verdunstungsarchitektur auf einen Blick prüfen konnte:',
                    })}
                  </p>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3 border border-[#EDEBE9] rounded-lg divide-y md:divide-y-0 md:divide-x divide-[#EDEBE9] bg-[#FAF9F8]">
                    {pencilSteps.map((p) => (
                      <div key={p.title} className="p-4 space-y-1.5">
                        <div className={`h-1 w-8 rounded-sm ${p.swatchClass}`} />
                        <div className="text-xs font-bold text-[#181917]">{p.title}</div>
                        <p className="text-xs leading-relaxed text-[#605E5C]">{p.text}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4D. Live Bridge to Jean Carles Starter Formulas in App */}
                {jeanCarlesFormulas.length > 0 && onSelectFormulaInCatalog && (
                  <div className="border-t border-[#EDEBE9] pt-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-[#181917]">
                        {tr(language, {
                          ru: '4.4. Практические формулы Жана Карля в каталоге студии',
                          en: '4.4. Jean Carles Practice Formulas in Your Studio Catalog',
                          it: '4.4. Formule pratiche di Jean Carles nel catalogo',
                          es: '4.4. Fórmulas prácticas de Jean Carles en el catálogo',
                          de: '4.4. Jean-Carles-Übungsformeln im Studiokatalog',
                        })}
                      </h4>
                      <span className="font-mono text-xs text-[#605E5C] tabular-nums">
                        {jeanCarlesFormulas.length}
                      </span>
                    </div>
                    <div className="divide-y divide-[#EDEBE9] border-t border-b border-[#EDEBE9]">
                      {jeanCarlesFormulas.map((formula) => (
                        <div
                          key={formula.id}
                          className="py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="text-xs font-bold text-[#181917]">
                              {formula.title[language]}
                            </div>
                            <p className="text-xs text-[#605E5C] line-clamp-2">
                              {formula.description[language]}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#605E5C] font-mono tabular-nums">
                              <span>{formula.targetConcentration}</span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {formula.components.length}{' '}
                                {tr(language, {
                                  ru: 'комп.',
                                  en: 'mat.',
                                  it: 'comp.',
                                  es: 'comp.',
                                  de: 'Komp.',
                                })}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-sans">{formula.sourceDetail}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectFormulaInCatalog(formula.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] px-3 py-1.5 text-xs font-semibold text-[#181917] transition-colors hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] whitespace-nowrap shrink-0 self-start sm:self-center"
                          >
                            <FlaskConical className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
                            <span>
                              {tr(language, {
                                ru: 'Открыть формулу',
                                en: 'Open Formula',
                                it: 'Apri formula',
                                es: 'Abrir fórmula',
                                de: 'Formel öffnen',
                              })}
                            </span>
                            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MODULE 05: J.-C. ELLENA CHAPTERS */}
            {activeModule === 'ellena-chapters' && (
              <div className="space-y-6">
                {/* Book Meta & Intro */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#605E5C]">
                    <span className="font-semibold text-[var(--theme-accent)]">
                      {ELLENA_BOOK_META.author}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{ELLENA_BOOK_META.titleOriginal}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{ELLENA_BOOK_META.publisher}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-[#323130] max-w-3xl">
                    {ELLENA_BOOK_META.introLead[language]}
                  </p>
                </div>

                {/* Key Lab Numbers — unified hairline 4-column bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#EDEBE9] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#EDEBE9] bg-[#FAF9F8]">
                  <div className="px-4 py-3">
                    <div className="text-[11px] text-[#605E5C]">
                      {tr(language, {
                        ru: 'Личная палитра',
                        en: 'Personal Palette',
                        it: 'Palette personale',
                        es: 'Paleta personal',
                        de: 'Eigene Palette',
                      })}
                    </div>
                    <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#181917]">
                      &lt; 200{' '}
                      <span className="text-xs font-normal text-[#605E5C]">
                        {tr(language, {
                          ru: 'веществ',
                          en: 'materials',
                          it: 'materie',
                          es: 'materias',
                          de: 'Stoffe',
                        })}
                      </span>
                    </div>
                  </div>
                  <div className="px-4 py-3">
                    <div className="text-[11px] text-[#605E5C]">
                      {tr(language, {
                        ru: 'Соотношение сырья',
                        en: 'Natural / Synthetic',
                        it: 'Naturale / Sintetico',
                        es: 'Natural / Sintético',
                        de: 'Natur / Synthetik',
                      })}
                    </div>
                    <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#181917]">
                      1/3 · 2/3
                    </div>
                  </div>
                  <div className="px-4 py-3">
                    <div className="text-[11px] text-[#605E5C]">
                      {tr(language, {
                        ru: 'Шаг правки дозы',
                        en: 'Trial Adjustment',
                        it: 'Passo di variazione',
                        es: 'Paso de ajuste',
                        de: 'Änderungsfaktor',
                      })}
                    </div>
                    <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-[var(--theme-accent)]">
                      ×2 / 1:3
                    </div>
                  </div>
                  <div className="px-4 py-3">
                    <div className="text-[11px] text-[#605E5C]">
                      {tr(language, {
                        ru: 'Проверка на блоттере',
                        en: 'Blotter Verdict',
                        it: 'Verifica mouillette',
                        es: 'Veredicto secante',
                        de: 'Riechstreifen-Regel',
                      })}
                    </div>
                    <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#181917]">
                      48{' '}
                      {tr(language, {
                        ru: 'часов',
                        en: 'hours',
                        it: 'ore',
                        es: 'horas',
                        de: 'Std.',
                      })}
                    </div>
                  </div>
                </div>

                {/* Chapter Thematic Filter Bar (Interactive Buttons) */}
                <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F3F2F1] w-fit">
                  {(
                    [
                      {
                        id: 'all',
                        label: tr(language, {
                          ru: 'Все главы (I–XI)',
                          en: 'All Chapters (I–XI)',
                          it: 'Tutti i capitoli (I–XI)',
                          es: 'Todos los capítulos (I–XI)',
                          de: 'Alle Kapitel (I–XI)',
                        }),
                      },
                      {
                        id: 'foundations',
                        label: tr(language, {
                          ru: 'История и физиология (0–II)',
                          en: 'History & Nose (0–II)',
                          it: 'Storia e Olfatto (0–II)',
                          es: 'Historia y Olfato (0–II)',
                          de: 'Geschichte & Nase (0–II)',
                        }),
                      },
                      {
                        id: 'craft',
                        label: tr(language, {
                          ru: 'Сырьё и композиция (III–V)',
                          en: 'Materials & Craft (III–V)',
                          it: 'Materie e Arte (III–V)',
                          es: 'Materias y Oficio (III–V)',
                          de: 'Rohstoffe & Kunst (III–V)',
                        }),
                      },
                      {
                        id: 'industry',
                        label: tr(language, {
                          ru: 'Формы и индустрия (VI–XI)',
                          en: 'Forms & Market (VI–XI)',
                          it: 'Forme e Mercato (VI–XI)',
                          es: 'Formas y Mercado (VI–XI)',
                          de: 'Formen & Markt (VI–XI)',
                        }),
                      },
                    ] as { id: EllenaChapterFilter; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setEllenaFilter(f.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        ellenaFilter === f.id
                          ? 'bg-white text-[#181917] shadow-2xs font-semibold'
                          : 'text-[#605E5C] hover:text-[#181917]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {/* Sequential Chapters List */}
                <div className="divide-y divide-[#EDEBE9] border-t border-b border-[#EDEBE9]">
                  {filteredEllenaChapters.map((chapter) => (
                    <article key={chapter.id} className="py-5 space-y-3">
                      <div className="space-y-1">
                        <div className="text-xs text-[#605E5C]">
                          <span className="font-semibold text-[var(--theme-accent)]">
                            {chapter.roman === '0'
                              ? tr(language, {
                                  ru: 'Введение',
                                  en: 'Introduction',
                                  it: 'Introduzione',
                                  es: 'Introducción',
                                  de: 'Einleitung',
                                })
                              : tr(language, {
                                  ru: `Глава ${chapter.roman}`,
                                  en: `Chapter ${chapter.roman}`,
                                  it: `Capitolo ${chapter.roman}`,
                                  es: `Capítulo ${chapter.roman}`,
                                  de: `Kapitel ${chapter.roman}`,
                                })}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono tabular-nums">{chapter.pages}</span>
                        </div>
                        <h4 className="text-base font-bold text-[#181917]">
                          {chapter.title[language]}
                        </h4>
                        <p className="text-xs text-[#605E5C]">{chapter.subtitle[language]}</p>
                      </div>

                      {chapter.keyQuote && (
                        <blockquote className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-4 py-2.5 text-xs italic text-[#323130] max-w-3xl">
                          {chapter.keyQuote[language]}
                        </blockquote>
                      )}

                      <ul className="space-y-1.5 text-xs leading-relaxed text-[#323130] list-disc pl-4 max-w-3xl">
                        {chapter.takeaways[language].map((point, idx) => (
                          <li key={idx}>{point}</li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* MODULE 06: ELLENA TOOLKIT, ILLUSIONS, CATEGORIES & GLOSSARY */}
            {activeModule === 'ellena-tools' && (
              <div className="space-y-6">
                {/* Interactive Segmented Selector for Toolkit Reference Sections */}
                <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F3F2F1] w-fit">
                  {(
                    [
                      {
                        id: 'scale',
                        label: tr(language, {
                          ru: 'Шкала дозировок 1–300',
                          en: '1–300 Dosage Scale',
                          it: 'Scala 1–300',
                          es: 'Escala 1–300',
                          de: '1–300-Skala',
                        }),
                      },
                      {
                        id: 'illusions',
                        label: tr(language, {
                          ru: 'Иллюзии (1 + 1 = 3)',
                          en: 'Illusions (1 + 1 = 3)',
                          it: 'Illusioni (1 + 1 = 3)',
                          es: 'Ilusiones (1 + 1 = 3)',
                          de: 'Illusionen (1 + 1 = 3)',
                        }),
                      },
                      {
                        id: 'categories',
                        label: tr(language, {
                          ru: '9 категорий и 6 форм',
                          en: '9 Categories & 6 Forms',
                          it: '9 Categorie e 6 Forme',
                          es: '9 Categorías y 6 Formas',
                          de: '9 Kategorien & 6 Formen',
                        }),
                      },
                      {
                        id: 'glossary',
                        label: tr(language, {
                          ru: 'Глоссарий',
                          en: 'Glossary',
                          it: 'Glossario',
                          es: 'Glosario',
                          de: 'Glossar',
                        }),
                      },
                    ] as { id: EllenaToolTab; label: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setEllenaToolTab(tab.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        ellenaToolTab === tab.id
                          ? 'bg-white text-[#181917] shadow-2xs font-semibold'
                          : 'text-[#605E5C] hover:text-[#181917]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* 6.1 Scale 1-300 */}
                {ellenaToolTab === 'scale' && (
                  <div className="space-y-4">
                    <div className="space-y-1 max-w-3xl">
                      <h4 className="text-sm font-bold text-[#181917]">
                        {tr(language, {
                          ru: 'Шкала дозировок Эллены (на 1000 г концентрата)',
                          en: 'Ellena’s Fixed Proportion Scale (per 1000 g Concentrate)',
                          it: 'Scala delle proporzioni di Ellena (su 1000 g)',
                          es: 'Escala de proporciones de Ellena (sobre 1000 g)',
                          de: 'Ellenas feste Dosierskala (auf 1000 g Konzentrat)',
                        })}
                      </h4>
                      <p className="text-xs leading-relaxed text-[#605E5C]">
                        {tr(language, {
                          ru: 'Эллена работает на бланке 30 строк × 6 столбцов и выбирает доли только из этого ряда, сдвигая дозу при правках минимум на шаг ×2:',
                          en: 'Ellena drafts on a 30-row × 6-column sheet and restricts dosages to this logarithmic ladder, moving at least ×2 per revision:',
                          it: 'Ellena usa un foglio 30×6 con questa scala logaritmica, variando almeno ×2 per prova:',
                          es: 'Ellena trabaja en hoja 30×6 con esta escala fija, cambiando al menos ×2 por ensayo:',
                          de: 'Ellena arbeitet auf einem 30×6-Blatt mit dieser Skala und ändert pro Versuch mindestens ×2:',
                        })}
                      </p>
                    </div>
                    <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-15 border border-[#E1DFDD] rounded-lg divide-x divide-y sm:divide-y-0 divide-[#EDEBE9] overflow-hidden bg-[#FAF9F8]">
                      {ELLENA_PROPORTION_SCALE.map((n) => (
                        <div
                          key={n}
                          className="py-3 text-center font-mono text-xs font-bold tabular-nums text-[#181917]"
                        >
                          {n}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 6.2 Olfactory Illusions */}
                {ellenaToolTab === 'illusions' && (
                  <div className="space-y-3">
                    <div className="space-y-1 max-w-3xl">
                      <h4 className="text-sm font-bold text-[#181917]">
                        {tr(language, {
                          ru: 'Ольфакторные иллюзии (1 + 1 = 3): веер фруктовых аккордов (с. 48)',
                          en: 'Olfactory Illusions (1 + 1 = 3): Fruit Accord Blotter Fan (p. 48)',
                          it: 'Illusioni olfattive (1 + 1 = 3): accordi fruttati (p. 48)',
                          es: 'Ilusiones olfativas (1 + 1 = 3): abanico de frutas (p. 48)',
                          de: 'Olfaktorische Illusionen (1 + 1 = 3): Fruchtakkorde (S. 48)',
                        })}
                      </h4>
                      <p className="text-xs text-[#605E5C]">
                        {tr(language, {
                          ru: 'Классическая демонстрация Эллены: добавляя по одной молекуле на веере блоттеров, парфюмер превращает один фрукт в другой.',
                          en: 'Ellena’s signature demonstration: adding one molecule at a time transforms one recognizable fruit illusion into the next.',
                          it: 'Aggiungendo una molecola alla volta si passa da un frutto all’altro.',
                          es: 'Añadiendo una molécula a la vez, una ilusión frutal se transforma en la siguiente.',
                          de: 'Durch Hinzufügen je eines Moleküls verwandelt sich eine Fruchtillusion in die nächste.',
                        })}
                      </p>
                    </div>
                    <div className="overflow-x-auto rounded-lg border border-[#E1DFDD]">
                      <table className="w-full min-w-[580px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#EDEBE9] bg-[#FAF9F8] text-[11px] font-semibold text-[#605E5C]">
                            <th className="py-2.5 px-4">
                              {tr(language, {
                                ru: 'Иллюзия',
                                en: 'Illusion',
                                it: 'Illusione',
                                es: 'Ilusión',
                                de: 'Illusion',
                              })}
                            </th>
                            <th className="py-2.5 px-4">
                              {tr(language, {
                                ru: 'Связка молекул',
                                en: 'Molecule Combination',
                                it: 'Molecole',
                                es: 'Moléculas',
                                de: 'Molekülkombination',
                              })}
                            </th>
                            <th className="py-2.5 px-4">
                              {tr(language, {
                                ru: 'Как работает',
                                en: 'How It Works',
                                it: 'Meccanismo',
                                es: 'Mecanismo',
                                de: 'Wirkprinzip',
                              })}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EDEBE9]">
                          {ELLENA_ILLUSIONS.map((item, idx) => (
                            <tr key={idx} className="hover:bg-[#FAF9F8]">
                              <td className="py-2.5 px-4 font-semibold text-[#181917] whitespace-nowrap">
                                {item.fruit[language]}
                              </td>
                              <td className="py-2.5 px-4 font-mono text-[11.5px] text-[var(--theme-accent)]">
                                {item.formula[language]}
                              </td>
                              <td className="py-2.5 px-4 text-[#4B4E49]">
                                {item.mechanism[language]}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* 6.3 9 Odor Categories & 6 Form Typologies */}
                {ellenaToolTab === 'categories' && (
                  <div className="space-y-6">
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold text-[#181917]">
                        {tr(language, {
                          ru: '9 ольфакторных категорий Жан-Клода Эллены',
                          en: 'Jean-Claude Ellena’s 9 Odor Categories',
                          it: 'Le 9 categorie olfattive di Jean-Claude Ellena',
                          es: 'Las 9 categorías olfativas de Jean-Claude Ellena',
                          de: 'Jean-Claude Ellenas 9 Duftkategorien',
                        })}
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
                        {ELLENA_ODOR_CATEGORIES.map((cat) => (
                          <div key={cat.id} className="border-b border-[#EDEBE9] pb-3 space-y-1">
                            <div className="text-xs font-bold text-[#181917]">
                              {cat.name[language]}
                            </div>
                            <div className="text-xs text-[#4B4E49]">{cat.subgroups[language]}</div>
                            <div className="font-mono text-[11px] text-[#605E5C]">
                              {cat.benchmarks}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="border-t border-[#EDEBE9] pt-5 space-y-3">
                      <h4 className="text-sm font-bold text-[#181917]">
                        {tr(language, {
                          ru: '6 типологий парфюмерной формы (Глава VI)',
                          en: '6 Perfume Form Typologies (Chapter VI)',
                          it: '6 tipologie di forma del profumo (Capitolo VI)',
                          es: '6 tipologías de forma del perfume (Capítulo VI)',
                          de: '6 Typologien der Parfümform (Kapitel VI)',
                        })}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
                        {ELLENA_TYPOLOGIES.map((t) => (
                          <div key={t.id} className="border-b border-[#EDEBE9] pb-3 space-y-1">
                            <div className="text-xs font-bold text-[var(--theme-accent)]">
                              {t.name[language]}
                            </div>
                            <p className="text-xs leading-relaxed text-[#323130]">
                              {t.essence[language]}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* 6.4 Glossary */}
                {ellenaToolTab === 'glossary' && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-[#181917]">
                      {tr(language, {
                        ru: 'Краткий глоссарий из приложения книги (с. 97–103)',
                        en: 'Glossary from the Appendix (pp. 97–103)',
                        it: 'Glossario dall’appendice (pp. 97–103)',
                        es: 'Glosario del apéndice (pp. 97–103)',
                        de: 'Glossar aus dem Anhang (S. 97–103)',
                      })}
                    </h4>
                    <dl className="divide-y divide-[#EDEBE9] border-t border-b border-[#EDEBE9]">
                      {ELLENA_GLOSSARY.map((item, idx) => (
                        <div
                          key={idx}
                          className="py-3 grid grid-cols-1 gap-1 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-4"
                        >
                          <dt className="text-xs font-bold text-[#181917]">
                            {item.term[language]}
                          </dt>
                          <dd className="text-xs leading-relaxed text-[#4B4E49]">
                            {item.definition[language]}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>
            )}

            {/* MODULE 07: ORDERED READING ROADMAP */}
            {activeModule === 'books' && (
              <div className="space-y-6">
                <p className="text-sm leading-relaxed text-[#323130] max-w-3xl">
                  {tr(language, {
                    ru: 'Книги и справочники сгруппированы в том порядке, в котором их эффективнее всего изучать: сначала методология построения формул, затем эстетика композиции, и только после этого — энциклопедии сырья и химия.',
                    en: 'Books and references arranged in optimal study order: start with formula construction methodology, continue to aesthetic restraint, and consult material encyclopedias and chemistry as you formulate.',
                    it: 'Libri e manuali ordinati per sequenza di studio: prima la metodologia delle formule, poi l’estetica e infine enciclopedie e chimica.',
                    es: 'Libros y manuales ordenados por secuencia de estudio: primero metodología, luego estética y después enciclopedias y química.',
                    de: 'Fachbücher in sinnvoller Lernreihenfolge: zuerst Kompositionsmethodik, dann Ästhetik und anschließend Rohstoff-Enzyklopädien und Chemie.',
                  })}
                </p>

                <div className="space-y-6">
                  {readingTracks.map((track) => (
                    <div key={track.stageLabel} className="space-y-3">
                      <div className="border-b border-[#E1DFDD] pb-2">
                        <h4 className="text-sm font-bold text-[#181917]">{track.stageLabel}</h4>
                        <p className="mt-0.5 text-xs text-[#605E5C]">{track.stageDesc}</p>
                      </div>

                      <div className="divide-y divide-[#EDEBE9]">
                        {track.books.map((book) => (
                          <div
                            key={book.title}
                            className="py-3.5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"
                          >
                            <div className="space-y-1 max-w-3xl">
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#605E5C]">
                                <span className="font-semibold text-[var(--theme-accent)]">
                                  {book.meta}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{book.author}</span>
                              </div>
                              <h5 className="text-sm font-bold text-[#181917]">{book.title}</h5>
                              <p className="text-xs leading-relaxed text-[#323130]">{book.desc}</p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0 pt-1 sm:pt-0">
                              {'internalTarget' in book &&
                                book.internalTarget &&
                                book.internalActionLabel && (
                                  <button
                                    type="button"
                                    onClick={() => selectModule(book.internalTarget!)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--theme-accent-hover)] whitespace-nowrap"
                                  >
                                    <BookOpen className="h-3.5 w-3.5" />
                                    <span>{book.internalActionLabel}</span>
                                  </button>
                                )}
                              {'linkUrl' in book && book.linkUrl && book.linkLabel && (
                                <a
                                  href={book.linkUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#D2D0CE] bg-[#FAF9F8] px-3 py-1.5 text-xs font-semibold text-[var(--theme-accent)] transition-colors hover:bg-[#F3F2F1] whitespace-nowrap"
                                >
                                  <span>{book.linkLabel}</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sequential Footer Navigation (Prev / Next Step) */}
          <div className="border-t border-[#EDEBE9] bg-[#FAF9F8] px-5 py-3.5 sm:px-6 rounded-b-xl flex flex-wrap items-center justify-between gap-3">
            {prevModule ? (
              <button
                type="button"
                onClick={() => selectModule(prevModule.id)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#D2D0CE] bg-white px-3.5 py-2 text-xs font-semibold text-[#323130] transition-colors hover:bg-[#F3F2F1]"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#605E5C]" />
                <span>
                  <span className="font-mono tabular-nums text-[#605E5C] mr-1">
                    {prevModule.number}.
                  </span>
                  {prevModule.title}
                </span>
              </button>
            ) : (
              <span className="text-xs text-[#605E5C]">
                {tr(language, {
                  ru: 'Начало курса',
                  en: 'Start of curriculum',
                  it: 'Inizio del percorso',
                  es: 'Inicio del curso',
                  de: 'Beginn des Lehrplans',
                })}
              </span>
            )}

            {nextModule ? (
              <button
                type="button"
                onClick={() => selectModule(nextModule.id)}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--theme-accent-hover)]"
              >
                <span>
                  <span className="font-mono tabular-nums opacity-85 mr-1">
                    {nextModule.number}.
                  </span>
                  {nextModule.title}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => selectModule('overview')}
                className="inline-flex items-center gap-2 rounded-lg border border-[#D2D0CE] bg-white px-3.5 py-2 text-xs font-semibold text-[#181917] transition-colors hover:bg-[#F3F2F1]"
              >
                <span>
                  {tr(language, {
                    ru: 'Вернуться к разделу 01',
                    en: 'Return to Module 01',
                    it: 'Torna al Modulo 01',
                    es: 'Volver al Módulo 01',
                    de: 'Zurück zu Abschnitt 01',
                  })}
                </span>
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
