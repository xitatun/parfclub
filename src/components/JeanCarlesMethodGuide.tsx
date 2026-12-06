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
        
        
        
        
      }),
      subtitle: tr(language, {
        ru: 'Зачем нужна система и с чего начать',
        
        
        
        
      }),
    },
    {
      id: 'training',
      part: 'carles',
      number: '02',
      title: tr(language, {
        ru: 'Тренировка обоняния (4 этапа)',
        
        
        
        
      }),
      subtitle: tr(language, {
        ru: 'От контрастов к слепому утреннему затесту',
        
        
        
        
      }),
    },
    {
      id: 'volatility',
      part: 'carles',
      number: '03',
      title: tr(language, {
        ru: 'Летучесть и баланс 15 : 30 : 55',
        
        
        
        
      }),
      subtitle: tr(language, {
        ru: 'Верх, модификаторы сердца и фундамент',
        
        
        
        
      }),
    },
    {
      id: 'accords',
      part: 'carles',
      number: '04',
      title: tr(language, {
        ru: 'Таблицы аккордов и практика',
        
        
        
        
      }),
      subtitle: tr(language, {
        ru: 'Серии 9:1–1:9, «Три карандаша» и формулы',
        
        
        
        
      }),
    },
    {
      id: 'ellena-chapters',
      part: 'ellena',
      number: '05',
      title: tr(language, {
        ru: 'Эллена: «Алхимия аромата» (Главы)',
        
        
        
        
      }),
      subtitle: tr(language, {
        ru: 'Введение и конспект глав I–XI',
        
        
        
        
      }),
    },
    {
      id: 'ellena-tools',
      part: 'ellena',
      number: '06',
      title: tr(language, {
        ru: 'Инструментарий и глоссарий Эллены',
        
        
        
        
      }),
      subtitle: tr(language, {
        ru: 'Шкала 1–300, иллюзии, категории, термины',
        
        
        
        
      }),
    },
    {
      id: 'books',
      part: 'library',
      number: '07',
      title: tr(language, {
        ru: 'План чтения: книги и справочники',
        
        
        
        
      }),
      subtitle: tr(language, {
        ru: 'Упорядоченная подборка от старта к химии',
        
        
        
        
      }),
    },
  ];

  const curriculumParts: { id: CurriculumPartId; label: string }[] = [
    {
      id: 'carles',
      label: tr(language, {
        ru: 'Часть I · Метод Жана Карля',
        
        
        
        
      }),
    },
    {
      id: 'ellena',
      label: tr(language, {
        ru: 'Часть II · Жан-Клод Эллена',
        
        
        
        
      }),
    },
    {
      id: 'library',
      label: tr(language, {
        ru: 'Часть III · Библиотека и источники',
        
        
        
        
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
        
        
        
        
      }),
      body: tr(language, {
        ru: 'Сначала создайте устойчивый базовый аккорд, затем добавляйте сердце (модификаторы) и только в конце — верхние ноты.',
        
        
        
        
      }),
    },
    {
      title: tr(language, {
        ru: 'Краткость важнее сложности',
        
        
        
        
      }),
      body: tr(language, {
        ru: 'Не смешивайте 30 компонентов сразу. Лучшие учебные формулы состоят из 5–10 точно выверенных веществ.',
        
        
        
        
      }),
    },
    {
      title: tr(language, {
        ru: 'Работайте в разведениях 10% и 1%',
        
        
        
        
      }),
      body: tr(language, {
        ru: 'Мощные вещества (альдегиды, гальбанум, дубовый мох, уд, абсолюты) в чистом виде мгновенно блокируют рецепторы.',
        
        
        
        
      }),
    },
    {
      title: tr(language, {
        ru: 'Меняйте только одну переменную за раз',
        
        
        
        
      }),
      body: tr(language, {
        ru: 'Между пробой №1 и пробой №2 изменяйте дозировку только одного вещества, иначе вы не поймёте причину изменений.',
        
        
        
        
      }),
    },
    {
      title: tr(language, {
        ru: 'Оценивайте блоттер через 24 часа',
        
        
        
        
      }),
      body: tr(language, {
        ru: 'Истинное качество сцепки базы и сердца проявляется только на следующий день после испарения спирта и верхних нот.',
        
        
        
        
      }),
    },
  ];

  const trainingStages = [
    {
      step: '01',
      timing: tr(language, {
        ru: 'Разведение 10% · пары',
        
        
        
        
      }),
      title: tr(language, {
        ru: 'Метод контрастов (9 базовых эталонов)',
        
        
        
        
      }),
      desc: tr(language, {
        ru: 'Начните с максимально непохожих друг на друга веществ в 10% разведении в спирте или DPG: Лимон, Лаванда, Герань, Гвоздика, Иланг-иланг, Пачули, Ветивер, Ванилин, Дубовый мох (Evernyl). Слушайте по парам на подписанных блоттерах, затем угадывайте вслепую.',
        
        
        
        
      }),
    },
    {
      step: '02',
      timing: tr(language, {
        ru: 'Внутри одного семейства',
        
        
        
        
      }),
      title: tr(language, {
        ru: 'Сравнение оттенков внутри группы',
        
        
        
        
      }),
      desc: tr(language, {
        ru: 'Когда вы безошибочно узнаёте контрастные ноты, сравнивайте материалы внутри одной группы: например, все цитрусовые (Лимон, Бергамот, Сладкий апельсин, Горький апельсин, Мандарин, Петитгрейн, Нероли) или все розовые спирты (Гераниол, Цитронеллол, Нерол, Фенилэтиловый спирт).',
        
        
        
        
      }),
    },
    {
      step: '03',
      timing: tr(language, {
        ru: '15 мин · 1 ч · 6 ч · 24 ч · 7 дней',
        
        
        
        
      }),
      title: tr(language, {
        ru: 'Кривая испарения от 0 минут до 7 дней',
        
        
        
        
      }),
      desc: tr(language, {
        ru: 'Никогда не оценивайте вещество только в первые 5 минут. Нанесите каплю на блоттер и записывайте запах через 15 минут, 1 час, 3 часа, 6 часов, 24 часа и через неделю. Именно так Жан Карль разделил все вещества на Верхние, Модификаторы (Сердце) и Базовые ноты.',
        
        
        
        
      }),
    },
    {
      step: '04',
      timing: tr(language, {
        ru: 'Ежедневно утром · 5 блоттеров',
        
        
        
        
      }),
      title: tr(language, {
        ru: 'Ежедневный ритуал «Утренний слепой затест»',
        
        
        
        
      }),
      desc: tr(language, {
        ru: 'Лучшее время для работы носом — утро, когда рецепторы не утомлены. Подготовьте с вечера 5 блоттеров (коды напишите на обороте), а утром определите вещество и стадию его раскрытия.',
        
        
        
        
      }),
    },
  ];

  const volatilityTiers = [
    {
      share: '15–25%',
      duration: tr(language, {
        ru: '1–3 часа',
        
        
        
        
      }),
      title: tr(language, {
        ru: '1. Верхние ноты (Голова)',
        
        
        
        
      }),
      role: tr(language, {
        ru: 'Очень летучие молекулы: создают первое впечатление, искристость и свежесть старта.',
        
        
        
        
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
        
        
        
        
      }),
    },
    {
      share: '30–40%',
      duration: tr(language, {
        ru: '3–12 часов',
        
        
        
        
      }),
      title: tr(language, {
        ru: '2. Модификаторы (Сердце)',
        
        
        
        
      }),
      role: tr(language, {
        ru: 'Средняя летучесть: придают характер базовому аккорду и плавно связывают верх с базой.',
        
        
        
        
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
        
        
        
        
      }),
    },
    {
      share: '45–55%',
      duration: tr(language, {
        ru: '24 часа – 7+ дней',
        
        
        
        
      }),
      title: tr(language, {
        ru: '3. Базовые ноты (Фундамент)',
        
        
        
        
      }),
      role: tr(language, {
        ru: 'Низкая летучесть: задают главную тему, глубину, шлейф и стойкость композиции.',
        
        
        
        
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
        
        
        
        
      }),
    },
  ];

  const classicAccords = [
    {
      title: tr(language, {
        ru: '1. Базовый Шипровый аккорд (по Жану Карлю)',
        
        
        
        
      }),
      recipe: tr(language, {
        ru: 'База: 6 частей Дубового мха (Evernyl 10%) + 4 части Лабданума (Амбра) + 1–2 части Пачули / Ветивера. Модификаторы: Роза, Жасмин, Метилионон. Верх: много Бергамота.',
        
        
        
        
      }),
    },
    {
      title: tr(language, {
        ru: '2. Базовый Фужерный аккорд (Fougère)',
        
        
        
        
      }),
      recipe: tr(language, {
        ru: 'База: 5 частей Кумарина (10%) + 3 части Дубового мха (Evernyl 10%) + 2 части Ветивера или Мускуса. Модификаторы: Герань + Амилсалицилат (клевер). Верх: Лаванда + Бергамот.',
        
        
        
        
      }),
    },
    {
      title: tr(language, {
        ru: '3. Классический Амбровый аккорд (Ambre 83)',
        
        
        
        
      }),
      recipe: tr(language, {
        ru: 'Бинарная серия Лабданум резиноид + Ванилин (в пропорции 5:5 или 6:4) с добавлением Бензоина Сиам. Даёт тёплый смолисто-бальзамический фундамент для восточных духов.',
        
        
        
        
      }),
    },
    {
      title: tr(language, {
        ru: '4. Современный аккорд «Объятия» (Grojsman Accord)',
        
        
        
        
      }),
      recipe: tr(language, {
        ru: 'Наследие табличного метода Карля в современной парфюмерии (София Гройсман): равные части (по 25%) Iso E Super, Галаксолида, Метилионона Гамма и Гедиона.',
        
        
        
        
      }),
    },
  ];

  const pencilSteps = [
    {
      swatchClass: 'bg-[#181917]',
      title: tr(language, {
        ru: '1. Чёрный карандаш — Базовый аккорд (~55%)',
        
        
        
        
      }),
      text: tr(language, {
        ru: 'Запишите 2–4 базовых материала в пропорции из вашей лучшей пробы таблицы (например: 6 частей Дубового мха + 4 части Амбры/Лабданума + 2 части Ветивера).',
        
        
        
        
      }),
    },
    {
      swatchClass: 'bg-[#B45309]',
      title: tr(language, {
        ru: '2. Красный карандаш — Модификаторы сердца (~30%)',
        
        
        
        
      }),
      text: tr(language, {
        ru: 'Добавьте цветочные и пряные ноты средней летучести, которые скруглят базу и придадут ей индивидуальность (Роза, Жасмин, Гедион, Изобутилхинолин, Гвоздика).',
        
        
        
        
      }),
    },
    {
      swatchClass: 'bg-[var(--theme-accent)]',
      title: tr(language, {
        ru: '3. Синий карандаш — Верхние ноты (~15%)',
        
        
        
        
      }),
      text: tr(language, {
        ru: 'Завершите формулу летучими цитрусами, травами или альдегидами (Бергамот, Сладкий апельсин, Лаванда, Альдегид C-11), чтобы аромат искрился с первых секунд.',
        
        
        
        
      }),
    },
  ];

  const readingTracks = [
    {
      stageLabel: tr(language, {
        ru: 'Ступень 1 · Метод и основы композиции',
        
        
        
        
      }),
      stageDesc: tr(language, {
        ru: 'Изучаются в первую очередь, чтобы освоить тренировку носа, пропорции 15:30:55 и сборку простых аккордов.',
        
        
        
        
      }),
      books: [
        {
          meta: tr(language, {
            ru: 'Книга 1 · Обязательный фундамент · Recherches, 1961–1962',
            
            
            
            
          }),
          author: tr(language, {
            ru: 'Жан Карль (Jean Carles)',
            
            
            
            
          }),
          title: tr(language, {
            ru: 'Метод создания ароматов (A Method of Creation in Perfumery)',
            
            
            
            
          }),
          desc: tr(language, {
            ru: 'Серия статей в журнале Recherches (выпуски 11–12, Roure Bertrand Dupont). Полный разбор тренировки обоняния, таблиц летучести и построения шипровых, фужерных и цветочных баз.',
            
            
            
            
          }),
          linkLabel: 'icpf.online/method-creation',
          linkUrl: 'https://www.icpf.online/method-creation',
          internalActionLabel: tr(language, {
            ru: 'Изучить курс в Части I',
            
            
            
            
          }),
          internalTarget: 'overview' as GuideModuleId,
        },
        {
          meta: tr(language, {
            ru: 'Книга 2 · Практический учебник',
            
            
            
            
          }),
          author: tr(language, {
            ru: 'Роберт Калкин и Стивен Джеллинек (R. Calkin & J.S. Jellinek)',
            
            
            
            
          }),
          title: tr(language, {
            ru: 'Парфюмерия: практика и принципы (Perfumery: Practice and Principles)',
            
            
            
            
          }),
          desc: tr(language, {
            ru: 'Пошаговое руководство по современной парфюмерии: как устроены цветочные базы (Роза, Жасмин, Ландыш, Сирень), как работают синтетические мускусы и как модифицировать формулы.',
            
            
            
            
          }),
        },
      ],
    },
    {
      stageLabel: tr(language, {
        ru: 'Ступень 2 · Эстетика, стиль и минимализм',
        
        
        
        
      }),
      stageDesc: tr(language, {
        ru: 'Учит отсекать лишнее, мыслить иллюзиями и формулировать краткие выразительные аккорды.',
        
        
        
        
      }),
      books: [
        {
          meta: tr(language, {
            ru: 'Книга 3 · Конспект встроен в программу · 2011',
            
            
            
            
          }),
          author: ELLENA_BOOK_META.author,
          title: tr(language, {
            ru: `${ELLENA_BOOK_META.titleRu} (${ELLENA_BOOK_META.titleOriginal})`,
            
            
            
            
          }),
          desc: tr(language, {
            ru: 'Взгляд главного парфюмера Hermès: палитра менее чем из 200 материалов, логарифмическая шкала 1–300, веер фруктовых иллюзий (1+1=3), 9 категорий запахов и устройство индустрии.',
            
            
            
            
          }),
          internalActionLabel: tr(language, {
            ru: 'Открыть конспект в Части II',
            
            
            
            
          }),
          internalTarget: 'ellena-chapters' as GuideModuleId,
        },
        {
          meta: tr(language, {
            ru: 'Книга 4 · Эстетика композиции',
            
            
            
            
          }),
          author: tr(language, {
            ru: 'Эдмон Рудницка и Жан-Клод Эллена (E. Roudnitska / J.-C. Ellena)',
            
            
            
            
          }),
          title: tr(language, {
            ru: 'Парфюм и вопросы эстетики / Записки парфюмера',
            
            
            
            
          }),
          desc: tr(language, {
            ru: 'Развитие идей Жана Карля: как убирать из формулы всё лишнее и создавать читаемые шедевры (Eau Sauvage, Terre d’Hermès) из коротких лаконичных аккордов.',
            
            
            
            
          }),
        },
      ],
    },
    {
      stageLabel: tr(language, {
        ru: 'Ступень 3 · Сырьё, химия и архив формул',
        
        
        
        
      }),
      stageDesc: tr(language, {
        ru: 'Справочники, к которым обращаются во время ежедневной работы за парфюмерным органом.',
        
        
        
        
      }),
      books: [
        {
          meta: tr(language, {
            ru: 'Справочник 5 · Энциклопедия душистых веществ',
            
            
            
            
          }),
          author: tr(language, {
            ru: 'Штеффен Арктандер (Steffen Arctander)',
            
            
            
            
          }),
          title: tr(language, {
            ru: 'Натуральное и синтетическое парфюмерное сырьё (Perfume and Flavor Materials)',
            
            
            
            
          }),
          desc: tr(language, {
            ru: 'Фундаментальный трёхтомник с детальным ольфакторным описанием тысяч эфирных масел, абсолютов, бальзамов и аромахимикатов, их стойкости и сочетаемости.',
            
            
            
            
          }),
          linkLabel: 'thegoodscentscompany.com',
          linkUrl: 'https://www.thegoodscentscompany.com',
        },
        {
          meta: tr(language, {
            ru: 'Книга 6 · Химия душистых молекул',
            
            
            
            
          }),
          author: tr(language, {
            ru: 'Чарльз Селл (Charles S. Sell · Royal Society of Chemistry)',
            
            
            
            
          }),
          title: tr(language, {
            ru: 'Химия ароматов: от парфюмера к потребителю (The Chemistry of Fragrances)',
            
            
            
            
          }),
          desc: tr(language, {
            ru: 'Понятное введение в химию душистых веществ: почему спирты, альдегиды, сложные эфиры, лактоны и кетоны пахнут по-разному и как они ведут себя в спиртовом растворе.',
            
            
            
            
          }),
        },
        {
          meta: tr(language, {
            ru: 'Практикум 7 · Архив учебных формул',
            
            
            
            
          }),
          author: 'Fraterworks & Basenotes DIY Community',
          title: tr(language, {
            ru: 'Открытый архив учебных формул и заметок Fraterworks',
            
            
            
            
          }),
          desc: tr(language, {
            ru: 'Открытый каталог исторических и современных учебных скелетов формул (124 формулы из PDF уже встроены в раздел «Готовые формулы» нашего приложения).',
            
            
            
            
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
                  
                  
                  
                  
                })}
              </span>
              <span aria-hidden="true">·</span>
              <span>Roure / Givaudan & J.-C. Ellena</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {tr(language, {
                  ru: `${activeIndex + 1} / ${modules.length}`,
                  
                  
                  
                  
                })}
              </span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-[#181917] text-balance">
              {tr(language, {
                ru: 'Литература и методика обучения парфюмерии',
                
                
                
                
              })}
            </h2>
            <p className="text-xs leading-relaxed text-[#605E5C]">
              {tr(language, {
                ru: 'Последовательная программа изучения: от метода Жана Карля и тренировки носа до конспекта книги Жан-Клода Эллены и структурированного плана чтения.',
                
                
                
                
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
                      
                      
                      
                      
                    })}
                  </h4>
                  <p className="text-sm leading-relaxed text-[#323130]">
                    {tr(language, {
                      ru: 'Жан Карль (1892–1966) — легендарный французский парфюмер, создатель Miss Dior (1947), Ma Griffe (Carven), Tabu (Dana) и основатель знаменитой парфюмерной школы Roure (ныне Givaudan). В конце жизни он полностью потерял обоняние, но продолжал создавать шедевры исключительно по памяти — благодаря строгой системе, которую сам разработал для учеников.',
                      
                      
                      
                      
                    })}
                  </p>
                  <blockquote className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] px-4 py-3 text-xs italic leading-relaxed text-[#323130]">
                    {tr(language, {
                      ru: '«В парфюмерии не существует привилегированного "дара свыше". Как музыкант учит нотную грамоту и гаммы, так и начинающий парфюмер должен сначала натренировать ольфакторную память и научиться строить чистые простые аккорды из 2–3 веществ.» — Жан Карль',
                      
                      
                      
                      
                    })}
                  </blockquote>
                </div>

                {/* 3 Pillars of the System */}
                <div className="border-t border-[#EDEBE9] pt-5 space-y-3">
                  <h4 className="text-sm font-bold text-[#181917]">
                    {tr(language, {
                      ru: 'Три последовательные опоры метода',
                      
                      
                      
                      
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
                          
                          
                          
                          
                        })}
                      </div>
                      <p className="text-xs leading-relaxed text-[#605E5C]">
                        {tr(language, {
                          ru: 'Изучение сырья сначала по принципу контраста (лимон vs пачули), а затем внутри одного семейства (все цитрусы, все розы).',
                          
                          
                          
                          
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
                          
                          
                          
                          
                        })}
                      </div>
                      <p className="text-xs leading-relaxed text-[#605E5C]">
                        {tr(language, {
                          ru: 'Деление всех веществ по поведению на блоттере на 3 этажа: Верхние ноты (15–25%), Модификаторы сердца (30–40%) и Базовые ноты (45–55%).',
                          
                          
                          
                          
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
                          
                          
                          
                          
                        })}
                      </div>
                      <p className="text-xs leading-relaxed text-[#605E5C]">
                        {tr(language, {
                          ru: 'Построение аромата начинается с базового аккорда (2–3 базовых вещества в серии 9:1, 8:2 … 1:9), к которому добавляются модификаторы и верх.',
                          
                          
                          
                          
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
                          
                          
                          
                          
                        })}
                      </span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      30%{' '}
                      <span className="font-sans text-[#323130]">
                        {tr(language, {
                          ru: 'Модификаторы сердца',
                          
                          
                          
                          
                        })}
                      </span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      55%{' '}
                      <span className="font-sans text-[#323130]">
                        {tr(language, {
                          ru: 'База',
                          
                          
                          
                          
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
                      
                      
                      
                      
                    })}
                  </h4>
                  <p className="text-xs leading-relaxed text-[#323130] max-w-3xl">
                    {tr(language, {
                      ru: 'Как найти идеальную пропорцию двух веществ A и B? Жан Карль запрещал смешивать «на глаз». Вместо этого создаётся линейка из 9 проб по 10 капель (или 10 частей): от 9A + 1B до 1A + 9B. На практике для экономии времени и сырья Карль советовал сначала смешать только 3 ключевые точки: 8:2, 5:5 и 2:8.',
                      
                      
                      
                      
                    })}
                  </p>

                  <div className="overflow-x-auto rounded-lg border border-[#E1DFDD]">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#FAF9F8] border-b border-[#E1DFDD] text-[#323130]">
                          <th className="py-2.5 px-3 font-bold">
                            {tr(language, {
                              ru: 'Вещество / Проба',
                              
                              
                              
                              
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
                      
                      
                      
                      
                    })}
                  </h4>
                  <p className="text-xs leading-relaxed text-[#323130] max-w-3xl">
                    {tr(language, {
                      ru: 'В школе Roure студенты сдавали формулы на бумаге тремя цветами, чтобы преподаватель с одного взгляда видел архитектуру испарения:',
                      
                      
                      
                      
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
                        
                        
                        
                        
                      })}
                    </div>
                    <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#181917]">
                      &lt; 200{' '}
                      <span className="text-xs font-normal text-[#605E5C]">
                        {tr(language, {
                          ru: 'веществ',
                          
                          
                          
                          
                        })}
                      </span>
                    </div>
                  </div>
                  <div className="px-4 py-3">
                    <div className="text-[11px] text-[#605E5C]">
                      {tr(language, {
                        ru: 'Соотношение сырья',
                        
                        
                        
                        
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
                        
                        
                        
                        
                      })}
                    </div>
                    <div className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#181917]">
                      48{' '}
                      {tr(language, {
                        ru: 'часов',
                        
                        
                        
                        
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
                          
                          
                          
                          
                        }),
                      },
                      {
                        id: 'foundations',
                        label: tr(language, {
                          ru: 'История и физиология (0–II)',
                          
                          
                          
                          
                        }),
                      },
                      {
                        id: 'craft',
                        label: tr(language, {
                          ru: 'Сырьё и композиция (III–V)',
                          
                          
                          
                          
                        }),
                      },
                      {
                        id: 'industry',
                        label: tr(language, {
                          ru: 'Формы и индустрия (VI–XI)',
                          
                          
                          
                          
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
                                  
                                  
                                  
                                  
                                })
                              : tr(language, {
                                  ru: `Глава ${chapter.roman}`,
                                  
                                  
                                  
                                  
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
                          
                          
                          
                          
                        }),
                      },
                      {
                        id: 'illusions',
                        label: tr(language, {
                          ru: 'Иллюзии (1 + 1 = 3)',
                          
                          
                          
                          
                        }),
                      },
                      {
                        id: 'categories',
                        label: tr(language, {
                          ru: '9 категорий и 6 форм',
                          
                          
                          
                          
                        }),
                      },
                      {
                        id: 'glossary',
                        label: tr(language, {
                          ru: 'Глоссарий',
                          
                          
                          
                          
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
                          
                          
                          
                          
                        })}
                      </h4>
                      <p className="text-xs leading-relaxed text-[#605E5C]">
                        {tr(language, {
                          ru: 'Эллена работает на бланке 30 строк × 6 столбцов и выбирает доли только из этого ряда, сдвигая дозу при правках минимум на шаг ×2:',
                          
                          
                          
                          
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
                          
                          
                          
                          
                        })}
                      </h4>
                      <p className="text-xs text-[#605E5C]">
                        {tr(language, {
                          ru: 'Классическая демонстрация Эллены: добавляя по одной молекуле на веере блоттеров, парфюмер превращает один фрукт в другой.',
                          
                          
                          
                          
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
                                
                                
                                
                                
                              })}
                            </th>
                            <th className="py-2.5 px-4">
                              {tr(language, {
                                ru: 'Связка молекул',
                                
                                
                                
                                
                              })}
                            </th>
                            <th className="py-2.5 px-4">
                              {tr(language, {
                                ru: 'Как работает',
                                
                                
                                
                                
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
