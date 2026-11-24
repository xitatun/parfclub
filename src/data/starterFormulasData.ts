import { CONCENTRATION_TARGET_PERCENT, EMPTY_PROFILE } from './constants';
import { tr } from './i18n';
import type {
  AppLanguage,
  ConcentrationType,
  FormulaComponent,
  Ingredient,
  LibraryIngredient,
  NoteTier,
  OlfactoryFamilyKey,
  PerfumeProject,
} from '../types/perfume';
import { generateId } from '../utils/storage';
import { FRATERWORKS_PDF_FORMULAS } from './fraterworksPdfFormulas';
import { PARFCLUB_SKETCHES } from './parfclubSketches';
import { TGSC_DM1015272_FORMULAS } from './tgscDm1015272Formulas';

export type StarterFormulaSource =
  | 'ParfClub'
  | 'Fraterworks'
  | 'TGSC'
  | 'Jean Carles'
  | 'Givaudan / IFF'
  | 'Basenotes / Reddit';

export type StarterFormulaDifficulty = 'beginner' | 'intermediate';
export type StarterFormulaKind = 'accord' | 'perfume';

export interface StarterFormulaComponentSpec {
  name: string;
  aliases?: string[];
  tier: NoteTier;
  family: OlfactoryFamilyKey;
  dilutionPercent: number;
  partsPerThousand: number;
  costPerGram: number;
  note: Record<AppLanguage, string>;
}

export interface StarterFormulaSpec {
  id: string;
  title: Record<AppLanguage, string>;
  source: StarterFormulaSource;
  sourceDetail: string;
  sourceUrl: string;
  difficulty: StarterFormulaDifficulty;
  kind: StarterFormulaKind;
  family: OlfactoryFamilyKey;
  targetConcentration: ConcentrationType;
  longevityHours: number;
  sillageLevel: 'intimate' | 'moderate' | 'strong';
  description: Record<AppLanguage, string>;
  studyTip: Record<AppLanguage, string>;
  profile: Record<OlfactoryFamilyKey, number>;
  components: StarterFormulaComponentSpec[];
}

export function getFormulaSourceLabel(
  source: StarterFormulaSource,
  language: AppLanguage
): string {
  if (source === 'ParfClub') {
    return tr(language, {
      ru: 'Скетчи',
      en: 'Sketches',
      it: 'Bozze',
      es: 'Bocetos',
      de: 'Skizzen',
    });
  }
  return source;
}

export const STARTER_SOURCE_LINKS: {
  source: StarterFormulaSource;
  label: string;
  labels: Record<AppLanguage, string>;
  url: string;
}[] = [
  {
    source: 'ParfClub',
    label: 'Скетчи (Формуляр)',
    labels: {
      ru: 'Скетчи (516 формул-набросков)',
      en: 'Sketches (516 accord sketches)',
      it: 'Bozze (516 formule)',
      es: 'Bocetos (516 fórmulas)',
      de: 'Skizzen (516 Formeln)',
    },
    url: 'https://parfclub.shop/formuly/?tab=sketches',
  },
  {
    source: 'Fraterworks',
    label: 'Fraterworks Demo Formulas',
    labels: {
      ru: 'Демо-формулы Fraterworks',
      en: 'Fraterworks Demo Formulas',
      it: 'Formule Demo Fraterworks',
      es: 'Fórmulas Demo Fraterworks',
      de: 'Fraterworks Demo-Formeln',
    },
    url: 'https://fraterworks.com/pages/demo-formulas',
  },
  {
    source: 'TGSC',
    label: 'The Good Scents Company (TGSC)',
    labels: {
      ru: 'База The Good Scents Company (TGSC)',
      en: 'The Good Scents Company (TGSC)',
      it: 'The Good Scents Company (TGSC)',
      es: 'The Good Scents Company (TGSC)',
      de: 'The Good Scents Company (TGSC)',
    },
    url: 'https://www.thegoodscentscompany.com/',
  },
  {
    source: 'Jean Carles',
    label: 'Метод Жана Карля (ICPF)',
    labels: {
      ru: 'Метод Жана Карля (ICPF)',
      en: 'Jean Carles Method (ICPF)',
      it: 'Metodo Jean Carles (ICPF)',
      es: 'Método Jean Carles (ICPF)',
      de: 'Jean-Carles-Methode (ICPF)',
    },
    url: 'https://www.icpf.online/method-creation',
  },
  {
    source: 'Givaudan / IFF',
    label: 'Givaudan · Firmenich · IFF',
    labels: {
      ru: 'Архивы Givaudan · Firmenich · IFF',
      en: 'Givaudan · Firmenich · IFF',
      it: 'Archivi Givaudan · Firmenich · IFF',
      es: 'Archivos Givaudan · Firmenich · IFF',
      de: 'Givaudan · Firmenich · IFF',
    },
    url: 'https://www.givaudan.com/fragrance-beauty/fine-fragrance',
  },
  {
    source: 'Basenotes / Reddit',
    label: 'Basenotes & r/DIYfragrance',
    labels: {
      ru: 'Сообщество Basenotes и r/DIYfragrance',
      en: 'Basenotes & r/DIYfragrance',
      it: 'Comunità Basenotes e r/DIYfragrance',
      es: 'Comunidad Basenotes y r/DIYfragrance',
      de: 'Basenotes & r/DIYfragrance',
    },
    url: 'https://www.reddit.com/r/DIYfragrance/',
  },
];

export const CURATED_STARTER_FORMULAS: StarterFormulaSpec[] = [
  // =========================================================================
  // FRATERWORKS DEMO FORMULAS
  // =========================================================================
  {
    id: 'sf-grojsman-fraterworks',
    title: {
      ru: 'Аккорд Гройсман (исторический баланс Trésor)',
      en: 'Grojsman Accord (Analytical Trésor Balance)',
      it: 'Accordo Grojsman (Bilanciamento Analitico)',
      es: 'Acorde Grojsman (Balance Analítico)',
      de: 'Grojsman-Akkord (Klassische Balance)',
    },
    source: 'Fraterworks',
    sourceDetail: 'Fraterworks Demo Formulas · Trésor Core',
    sourceUrl: 'https://fraterworks.com/pages/demo-formulas',
    difficulty: 'beginner',
    kind: 'accord',
    family: 'floral',
    targetConcentration: 'EDP',
    longevityHours: 12,
    sillageLevel: 'strong',
    description: {
      ru: 'Аналитическая версия аккорда Гройсман с преобладанием Galaxolide (~50%) и меньшей долей Hedione. Показывает, как реальные коммерческие формулы смещают баланс от «равных долей».',
      en: 'Analytical proportioning of the Grojsman Accord led by Galaxolide (~50%), demonstrating how commercial formulas shift away from strict 1:1:1:1 ratios.',
      it: 'Proporzione analitica guidata dal Galaxolide (~50%), tipica delle formule commerciali.',
      es: 'Proporción analítica liderada por Galaxolide (~50%), típica de perfumería comercial.',
      de: 'Analytische Gewichtung mit Galaxolide (~50%) als dominante Fixierbasis.',
    },
    studyTip: {
      ru: 'Сравните на двух блоттерах с версией 1:1:1:1: вы сразу почувствуете, насколько плотнее и сливочнее становится шлейф.',
      en: 'Compare on blotters side-by-side with the 1:1:1:1 version to hear how Galaxolide deepens creaminess.',
      it: 'Confronta su mouillette con la versione 1:1:1:1 per notare la maggiore cremosità.',
      es: 'Compara en tira olfativa con la versión 1:1:1:1 para notar la cremosidad extra.',
      de: 'Auf Duftstreifen direkt mit der 1:1:1:1-Version vergleichen.',
    },
    profile: { ...EMPTY_PROFILE, musk: 50, floral: 30, woody: 20 },
    components: [
      {
        name: 'Galaxolide (50% в IPM)',
        aliases: ['galaxolide', 'галаксолид'],
        tier: 'base',
        family: 'musk',
        dilutionPercent: 50,
        partsPerThousand: 505,
        costPerGram: 35,
        note: {
          ru: 'Доминирующий мускусный кокон',
          en: 'Dominant musky cocoon',
          it: 'Bozzolo muschiato dominante',
          es: 'Base almizclada envolvente',
          de: 'Dominierender Moschus-Kokon',
        },
      },
      {
        name: 'Iso E Super (IFF)',
        aliases: ['iso e super'],
        tier: 'heart',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 212,
        costPerGram: 32,
        note: {
          ru: 'Древесный каркас и переход в базу',
          en: 'Woody structure and base bridge',
          it: 'Struttura legnosa di raccordo',
          es: 'Estructura amaderada de enlace',
          de: 'Holzstruktur und Basis-Brücke',
        },
      },
      {
        name: 'Methyl Ionone Gamma (Iralia)',
        aliases: ['methyl ionone', 'irone'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 212,
        costPerGram: 44,
        note: {
          ru: 'Фиалково-ирисовая пудровая ось',
          en: 'Violet-orris powdery axis',
          it: 'Asse cipriato viola-iris',
          es: 'Eje empolvado violeta-iris',
          de: 'Pudrige Veilchen-Iris-Achse',
        },
      },
      {
        name: 'Hedione (Methyl Dihydrojasmonate)',
        aliases: ['hedione', 'гедион'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 71,
        costPerGram: 38,
        note: {
          ru: 'Аккуратный цветочный диффузор',
          en: 'Controlled floral diffuser',
          it: 'Diffusore floreale calibrato',
          es: 'Difusor floral controlado',
          de: 'Dosierter floraler Diffusor',
        },
      },
    ],
  },
  {
    id: 'sf-fw-modern-barber',
    title: {
      ru: 'Современный барбершоп-фужер (в стиле At The Barber’s)',
      en: 'Modern Barbershop Fougère (At The Barber’s style)',
      it: 'Fougère Barbershop Moderno',
      es: 'Fougère Barbería Moderno',
      de: 'Modernes Barbershop-Fougère',
    },
    source: 'Fraterworks',
    sourceDetail: 'Fraterworks Demo Formulas · 2010s Fougère Architecture',
    sourceUrl: 'https://fraterworks.com/pages/demo-formulas',
    difficulty: 'intermediate',
    kind: 'perfume',
    family: 'green',
    targetConcentration: 'EDT',
    longevityHours: 8,
    sillageLevel: 'moderate',
    description: {
      ru: 'Современное прочтение барбершоп-фужера по мотивам демонстрационных формул Fraterworks: свежий дигидромирценол, лаванда, базилик, герань и чистая мускусно-сандаловая база (Iso E Super + Evernyl + Helvetolide).',
      en: 'Contemporary barbershop fougère inspired by Fraterworks 2010s demo formulas: sparkling dihydromyrcenol, lavender, basil, geranium, Iso E Super, Evernyl, and clean musks.',
      it: 'Fougère contemporaneo ispirato alle formule demo Fraterworks anni 2010.',
      es: 'Fougère contemporáneo inspirado en fórmulas demo Fraterworks de los 2010.',
      de: 'Zeitgenössisches Barbershop-Fougère nach Fraterworks-Demo-Architektur.',
    },
    studyTip: {
      ru: 'Посмотрите, как белый мускус и сандаловые молекулы заменяют тяжёлую винтажную сладость, оставляя ощущение свежего мыла и пены для бритья.',
      en: 'Observe how white musks and clean sandalwood chemicals replace heavy vintage sweetness with a crisp shaving-cream aura.',
      it: 'Nota come i muschi bianchi sostituiscono la dolcezza vintage con freschezza pulita.',
      es: 'Observa cómo los almizcles blancos sustituyen el dulzor clásico por frescor limpio.',
      de: 'Weißer Moschus und Sandel-Moleküle ersetzen klassische Süße durch saubere Frische.',
    },
    profile: { ...EMPTY_PROFILE, green: 34, woody: 24, citrus: 20, musk: 14, spicy: 8 },
    components: [
      {
        name: 'Iso E Super (IFF)',
        aliases: ['iso e super'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 220,
        costPerGram: 32,
        note: {
          ru: 'Современный прозрачный древесный каркас',
          en: 'Modern transparent woody scaffold',
          it: 'Struttura legnosa trasparente',
          es: 'Soporte amaderado transparente',
          de: 'Transparentes Holzgerüst',
        },
      },
      {
        name: 'Лаванда / Lavandin Grosso ЭМ',
        aliases: ['лаванда', 'lavandin', 'lavender'],
        tier: 'heart',
        family: 'green',
        dilutionPercent: 100,
        partsPerThousand: 170,
        costPerGram: 68,
        note: {
          ru: 'Чистое ароматическое сердце',
          en: 'Clean aromatic heart',
          it: 'Cuore aromatico pulito',
          es: 'Corazón aromático limpio',
          de: 'Sauberes Lavendelherz',
        },
      },
      {
        name: 'Dihydromyrcenol',
        aliases: ['dihydromyrcenol', 'дигидромирценол'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 140,
        costPerGram: 26,
        note: {
          ru: 'Свежесть мыльной пены и лайма',
          en: 'Crisp shaving-foam lime lift',
          it: 'Freschezza schiuma da barba',
          es: 'Frescor limpio de espuma de afeitar',
          de: 'Rasierschaum-Frische',
        },
      },
      {
        name: 'Hedione',
        aliases: ['hedione', 'гедион'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 120,
        costPerGram: 38,
        note: {
          ru: 'Воздушная прозрачность сердца',
          en: 'Airy heart transparency',
          it: 'Trasparenza del cuore',
          es: 'Transparencia floral en corazón',
          de: 'Luftige Herz-Transparenz',
        },
      },
      {
        name: 'Helvetolide / Galaxolide (50%)',
        aliases: ['helvetolide', 'galaxolide', 'галаксолид'],
        tier: 'base',
        family: 'musk',
        dilutionPercent: 50,
        partsPerThousand: 110,
        costPerGram: 45,
        note: {
          ru: 'Шёлковый чистый мускус с грушевым оттенком',
          en: 'Silky clean musk with pear nuance',
          it: 'Muschio pulito effetto pera',
          es: 'Almizcle limpio con matiz de pera',
          de: 'Seidiger Moschus mit Birnen-Nuance',
        },
      },
      {
        name: 'Бергамот Калабрия FCF',
        aliases: ['бергамот', 'bergamot'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 90,
        costPerGram: 115,
        note: {
          ru: 'Яркий цитрусовый старт',
          en: 'Bright citrus opening',
          it: 'Apertura agrumata brillante',
          es: 'Salida cítrica luminosa',
          de: 'Spritziger Zitrus-Auftakt',
        },
      },
      {
        name: 'Герань Египет ЭМ',
        aliases: ['герань', 'geranium'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 50,
        costPerGram: 120,
        note: {
          ru: 'Мятно-розовый барбершоп-штрих',
          en: 'Minty-rosy barbershop facet',
          it: 'Sfaccettatura menta-rosa',
          es: 'Faceta menta-rosa clásica',
          de: 'Minzig-rosige Note',
        },
      },
      {
        name: 'Sandalore / Javanol (10% в DPG)',
        aliases: ['sandalore', 'javanol', 'сандалор', 'сандал'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 10,
        partsPerThousand: 40,
        costPerGram: 60,
        note: {
          ru: 'Кремовая древесная гладкость',
          en: 'Creamy sandalwood smoothness',
          it: 'Morbidezza cremosa di sandalo',
          es: 'Suavidad cremosa de sándalo',
          de: 'Cremige Sandelholz-Weichheit',
        },
      },
      {
        name: 'Базилик / Розмарин ЭМ',
        aliases: ['базилик', 'розмарин', 'basil', 'rosemary'],
        tier: 'top',
        family: 'spicy',
        dilutionPercent: 100,
        partsPerThousand: 30,
        costPerGram: 55,
        note: {
          ru: 'Пряная зелёная трава на старте',
          en: 'Crisp green herbal top accent',
          it: 'Tocco verde erbaceo iniziale',
          es: 'Toque verde herbáceo inicial',
          de: 'Grün-würziger Kräuterakzent',
        },
      },
      {
        name: 'Evernyl (10% в DPG)',
        aliases: ['evernyl', 'veramoss', 'мох'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 10,
        partsPerThousand: 30,
        costPerGram: 55,
        note: {
          ru: 'Чистый дубовый мох без землистости',
          en: 'Clean modern oakmoss',
          it: 'Muschio di quercia pulito',
          es: 'Musgo de roble limpio',
          de: 'Sauberes Eichenmoos',
        },
      },
    ],
  },
  {
    id: 'sf-fw-vintage-spiced',
    title: {
      ru: 'Винтажный пряный одеколон 1970-х (в стиле Old Spice)',
      en: 'Vintage Spiced Cologne 1970s (Old Spice style)',
      it: 'Colonia Speziata Vintage Anni ’70',
      es: 'Colonia Especiada Vintage Años 70',
      de: 'Vintage Gewürz-Cologne 1970er',
    },
    source: 'Fraterworks',
    sourceDetail: 'Fraterworks Demo Formulas · 1970s Classic Barbershop',
    sourceUrl: 'https://fraterworks.com/pages/demo-formulas',
    difficulty: 'intermediate',
    kind: 'perfume',
    family: 'spicy',
    targetConcentration: 'Cologne',
    longevityHours: 9,
    sillageLevel: 'moderate',
    description: {
      ru: 'Классический американский пряно-гвоздичный одеколон 1970-х по архитектуре Fraterworks: альдегидно-цитрусовый старт, гвоздика (Eugenol + Isoeugenol), корица, мускатный орех, стиракс и сладкая база тонка-ваниль.',
      en: 'Classic 1970s American spiced barbershop profile inspired by Fraterworks archive: bright citrus-aldehydes, carnation spices (eugenol, nutmeg), styrax, tonka, and warm vanilla.',
      it: 'Profilo speziato classico anni ’70 con garofano, noce moscata, storace e vaniglia.',
      es: 'Perfil especiado clásico de los años 70 con clavo, nuez moscada, estoraque y vainilla.',
      de: 'Klassisches 70er-Gewürzprofil mit Nelke, Muskat, Styrax, Tonka und Vanille.',
    },
    studyTip: {
      ru: 'Обратите внимание на дозировку Eugenol и Cinnamic Aldehyde — используйте 10% разведение и учитывайте жёсткие лимиты IFRA на пряности.',
      en: 'Watch IFRA limits closely for Eugenol and Cinnamic Aldehyde; pre-dilute at 10% before testing.',
      it: 'Attenzione ai limiti IFRA per Eugenolo e Aldeide Cinnamica.',
      es: 'Vigila los límites IFRA de Eugenol y Aldehído Cinámico.',
      de: 'IFRA-Grenzwerte für Eugenol und Zimtaldehyd beachten (10%-Lösung nutzen).',
    },
    profile: { ...EMPTY_PROFILE, spicy: 36, amber: 24, citrus: 20, floral: 12, gourmand: 8 },
    components: [
      {
        name: 'Бензилсалицилат / Benzyl Benzoate',
        aliases: ['benzyl salicylate', 'бензилсалицилат'],
        tier: 'base',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 210,
        costPerGram: 28,
        note: {
          ru: 'Бальзамический цветочный растворитель-каркас',
          en: 'Balsamic floral structural base',
          it: 'Base floreale balsamica',
          es: 'Base floral balsámica',
          de: 'Balsamisch-florale Strukturbasis',
        },
      },
      {
        name: 'Апельсин сладкий + Лимон ЭМ',
        aliases: ['апельсин', 'лимон', 'orange', 'lemon'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 180,
        costPerGram: 35,
        note: {
          ru: 'Сочный цитрусовый взрыв старта',
          en: 'Juicy classic citrus top',
          it: 'Esplosione agrumata iniziale',
          es: 'Explosión cítrica inicial',
          de: 'Spritziger Zitrus-Auftakt',
        },
      },
      {
        name: 'Гвоздика / Eugenol (10% в DPG)',
        aliases: ['eugenol', 'эвгенол', 'гвоздика'],
        tier: 'heart',
        family: 'spicy',
        dilutionPercent: 10,
        partsPerThousand: 150,
        costPerGram: 45,
        note: {
          ru: 'Тёплое пряно-гвоздичное сердце',
          en: 'Warm carnation clove heart',
          it: 'Cuore caldo di garofano',
          es: 'Corazón cálido de clavel y clavo',
          de: 'Warmes Nelken-Herz',
        },
      },
      {
        name: 'Герань + Гераниол',
        aliases: ['герань', 'geraniol', 'geranium'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 120,
        costPerGram: 80,
        note: {
          ru: 'Классическая роза-герань в сердце',
          en: 'Classic rose-geranium body',
          it: 'Corpo classico rosa-geranio',
          es: 'Cuerpo clásico rosa-geranio',
          de: 'Klassischer Rosen-Geranien-Körper',
        },
      },
      {
        name: 'Coumarin (10% в DPG)',
        aliases: ['coumarin', 'кумарин'],
        tier: 'base',
        family: 'gourmand',
        dilutionPercent: 10,
        partsPerThousand: 110,
        costPerGram: 42,
        note: {
          ru: 'Пудровый боб тонка в базе',
          en: 'Powdery tonka bean base',
          it: 'Fondo talcato di fava tonka',
          es: 'Fondo empolvado de haba tonka',
          de: 'Pudrige Tonkabohnen-Basis',
        },
      },
      {
        name: 'Бензоин + Vanillin (10%)',
        aliases: ['бензоин', 'vanillin', 'ванилин', 'benzoin'],
        tier: 'base',
        family: 'amber',
        dilutionPercent: 10,
        partsPerThousand: 100,
        costPerGram: 55,
        note: {
          ru: 'Смолистая ванильная теплота',
          en: 'Resinous vanilla warmth',
          it: 'Calore resinoso alla vaniglia',
          es: 'Calidez resinosa de vainilla',
          de: 'Harzige Vanille-Wärme',
        },
      },
      {
        name: 'Мускатный орех ЭМ (10%)',
        aliases: ['мускатный орех', 'nutmeg'],
        tier: 'heart',
        family: 'spicy',
        dilutionPercent: 10,
        partsPerThousand: 70,
        costPerGram: 65,
        note: {
          ru: 'Сухая пряная теплота специй',
          en: 'Dry nutmeg spice bridge',
          it: 'Speziatura secca di noce moscata',
          es: 'Especia seca de nuez moscada',
          de: 'Trockene Muskat-Würze',
        },
      },
      {
        name: 'Галаксолид / Musk Ketone replacer (50%)',
        aliases: ['галаксолид', 'galaxolide'],
        tier: 'base',
        family: 'musk',
        dilutionPercent: 50,
        partsPerThousand: 40,
        costPerGram: 35,
        note: {
          ru: 'Чистый пудрово-мускусный шлейф',
          en: 'Clean powdery musk drydown',
          it: 'Fondo muschiato pulito',
          es: 'Fondo almizclado limpio',
          de: 'Sauberer Moschus-Ausklang',
        },
      },
      {
        name: 'Aldehyde C-10 / C-12 (1% в этаноле)',
        aliases: ['aldehyde c-10', 'aldehyde c-12', 'альдегид'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 1,
        partsPerThousand: 20,
        costPerGram: 35,
        note: {
          ru: 'Винтажный мыльный подъём верха',
          en: 'Classic soapy aldehyde sparkle',
          it: 'Scintilla aldeidica classica',
          es: 'Chispa aldehídica clásica',
          de: 'Klassisches Aldehyd-Funkeln',
        },
      },
    ],
  },
  {
    id: 'sf-fw-fruity-chypre',
    title: {
      ru: 'Ягодный шипр 2020-х (в стиле Rouge Trafalgar)',
      en: '2020s Fruity Berry Chypre (Red Trafalgar style)',
      it: 'Chypre Fruttato 2020 (Stile Red Trafalgar)',
      es: 'Chipre Frutal 2020 (Estilo Red Trafalgar)',
      de: 'Fruchtiger Berry-Chypre 2020er',
    },
    source: 'Fraterworks',
    sourceDetail: 'Fraterworks Demo Formulas · Modern 2020s Fruity Chypre',
    sourceUrl: 'https://fraterworks.com/pages/demo-formulas',
    difficulty: 'intermediate',
    kind: 'perfume',
    family: 'floral',
    targetConcentration: 'EDP',
    longevityHours: 10,
    sillageLevel: 'moderate',
    description: {
      ru: 'Современный фруктово-ягодный шипр по мотивам демо-формул 2020-х годов на Fraterworks: малина (Raspberry Ketone), клубника (C-16), чёрная смородина, Hedione, чистые пачули и каскад современных мускусов.',
      en: 'Modern 2020s berry chypre inspired by Fraterworks demo formulations: Raspberry Ketone, Strawberry aldehyde C-16, blackcurrant cassis, Hedione, clean patchouli, and sheer musks.',
      it: 'Chypre moderno ai frutti rossi con lampone, ribes nero, Hedione, patchouli e muschi.',
      es: 'Chipre frutal moderno con frambuesa, grosella negra, Hedione, pachulí y almizcles.',
      de: 'Moderner Frucht-Chypre aus Himbeer-Keton, Cassis, Hedione, Patchouli und Moschus.',
    },
    studyTip: {
      ru: 'Сравните со старым шипром Жана Карля: в современных шипрах дубовый мох почти полностью вытеснен светлым фракционированным пачули и ягодными лактонами/кетонами.',
      en: 'Compare with Jean Carles’ vintage chypre: modern fruity chypres replace heavy oakmoss with crisp patchouli heart and bright berry esters.',
      it: 'Confronta con il chypre classico: qui il patchouli pulito e i frutti rossi sostituiscono il muschio pesante.',
      es: 'Compara con el chipre clásico: aquí el pachulí limpio y las bayas reemplazan el musgo pesado.',
      de: 'Im Vergleich zum Vintage-Chypre ersetzt helles Patchouli mit Beeren das schwere Eichenmoos.',
    },
    profile: { ...EMPTY_PROFILE, floral: 32, gourmand: 26, musk: 20, woody: 14, citrus: 8 },
    components: [
      {
        name: 'Галаксолид (50% в IPM)',
        aliases: ['галаксолид', 'galaxolide'],
        tier: 'base',
        family: 'musk',
        dilutionPercent: 50,
        partsPerThousand: 260,
        costPerGram: 35,
        note: {
          ru: 'Воздушная мускусная база',
          en: 'Sheer modern musk canvas',
          it: 'Base muschiata leggera',
          es: 'Base almizclada ligera',
          de: 'Luftige Moschus-Basis',
        },
      },
      {
        name: 'Hedione',
        aliases: ['hedione', 'гедион'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 210,
        costPerGram: 38,
        note: {
          ru: 'Сочный прозрачный объём ягод и цветов',
          en: 'Radiant floral-berry transparency',
          it: 'Trasparenza radiosa di fiori e frutti',
          es: 'Transparencia luminosa floral-frutal',
          de: 'Strahlende Blüten-Beeren-Transparenz',
        },
      },
      {
        name: 'Iso E Super (IFF)',
        aliases: ['iso e super'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 150,
        costPerGram: 32,
        note: {
          ru: 'Чистый древесный шлейф',
          en: 'Clean woody diffusion',
          it: 'Diffusione legnosa pulita',
          es: 'Difusión amaderada limpia',
          de: 'Saubere Holz-Diffusion',
        },
      },
      {
        name: 'Бергамот Калабрия FCF',
        aliases: ['бергамот', 'bergamot'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 110,
        costPerGram: 115,
        note: {
          ru: 'Искристый шипровый старт',
          en: 'Bright chypre top',
          it: 'Apertura agrumata brillante',
          es: 'Salida cítrica chispeante',
          de: 'Spritziger Chypre-Auftakt',
        },
      },
      {
        name: 'Пачули (светлая фракция / ЭМ)',
        aliases: ['пачули', 'patchouli'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 80,
        costPerGram: 95,
        note: {
          ru: 'Современная чистая шипровая опора',
          en: 'Clean modern chypre patchouli',
          it: 'Patchouli pulito moderno',
          es: 'Pachulí limpio moderno',
          de: 'Modernes klares Patchouli',
        },
      },
      {
        name: 'Citronellol + PEA (50/50)',
        aliases: ['citronellol', 'phenylethyl'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 80,
        costPerGram: 34,
        note: {
          ru: 'Розово-пионовое сердце',
          en: 'Fresh peony-rose heart',
          it: 'Cuore fresco peonia-rosa',
          es: 'Corazón fresco de peonía y rosa',
          de: 'Frisches Pfingstrosen-Rosen-Herz',
        },
      },
      {
        name: 'Raspberry Ketone (10% в DPG)',
        aliases: ['raspberry ketone', 'малиновый кетон'],
        tier: 'heart',
        family: 'gourmand',
        dilutionPercent: 10,
        partsPerThousand: 60,
        costPerGram: 45,
        note: {
          ru: 'Спелая сочная малина',
          en: 'Juicy ripe raspberry note',
          it: 'Nota succosa di lampone maturo',
          es: 'Nota jugosa de frambuesa madura',
          de: 'Saftige reife Himbeere',
        },
      },
      {
        name: 'Aldehyde C-16 Strawberry (10% в DPG)',
        aliases: ['aldehyde c-16', 'альдегид с-16'],
        tier: 'top',
        family: 'gourmand',
        dilutionPercent: 10,
        partsPerThousand: 30,
        costPerGram: 40,
        note: {
          ru: 'Ягодная сладость земляники и вишни',
          en: 'Red strawberry-cherry sparkle',
          it: 'Dolcezza rossa di fragola',
          es: 'Dulzor rojo de fresa y cereza',
          de: 'Rote Erdbeer-Kirsch-Note',
        },
      },
      {
        name: 'Амброксан (10% в этаноле)',
        aliases: ['амброксан', 'ambroxan'],
        tier: 'base',
        family: 'amber',
        dilutionPercent: 10,
        partsPerThousand: 20,
        costPerGram: 70,
        note: {
          ru: 'Кристальный амбровый фиксатор',
          en: 'Crisp mineral amber fixative',
          it: 'Fissativo minerale ambrato',
          es: 'Fijador mineral ambarino',
          de: 'Kristalliner Amber-Fixateur',
        },
      },
    ],
  },
  {
    id: 'sf-smoky-suede-vetiver',
    title: {
      ru: 'Дымная замша и ветивер',
      en: 'Smoky Suede & Vetiver (Beginner Leather)',
      it: 'Pelle Scamosciata e Vetiver',
      es: 'Ante Ahumado y Vetiver',
      de: 'Rauchiges Wildleder & Vetiver',
    },
    source: 'Fraterworks',
    sourceDetail: 'Fraterworks / Basenotes · Intro Suede-Leather Structure',
    sourceUrl: 'https://fraterworks.com/pages/demo-formulas',
    difficulty: 'intermediate',
    kind: 'perfume',
    family: 'leathery',
    targetConcentration: 'EDP',
    longevityHours: 14,
    sillageLevel: 'moderate',
    description: {
      ru: 'Учебная кожаная композиция без перегруза: мягкая замша на Isobutyl Quinoline (1%), гаитянский ветивер, атласский кедр, тёплый лабданум и Iso E Super.',
      en: 'Approachable leather-suede composition pairing 1% Isobutyl Quinoline with Haitian Vetiver, Atlas Cedar, Labdanum, and Iso E Super.',
      it: 'Composizione cuoio-scamosciato con Isobutyl Quinoline all’1%, vetiver e cedro.',
      es: 'Composición de ante y cuero con Isobutyl Quinoline al 1%, vetiver y cedro.',
      de: 'Einsteigerfreundlicher Leder-Akkord mit 1% Isobutylchinolin, Vetiver und Zeder.',
    },
    studyTip: {
      ru: 'Isobutyl Quinoline (IBQ) и гваякол берите строго в 1% разведении — именно они дают эффект тёмной перчатки и дыма.',
      en: 'Keep IBQ and Guaiacol at 1% dilution; even small percentages create rich suede and smoky glove character.',
      it: 'Usa IBQ e Guaiacolo rigorosamente all’1%.',
      es: 'Usa IBQ y Guayacol estrictamente al 1%.',
      de: 'IBQ und Guajakol streng auf 1% verdünnt dosieren.',
    },
    profile: { ...EMPTY_PROFILE, leathery: 38, woody: 36, amber: 16, citrus: 10 },
    components: [
      {
        name: 'Iso E Super (IFF)',
        aliases: ['iso e super'],
        tier: 'heart',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 290,
        costPerGram: 32,
        note: {
          ru: 'Воздушная древесная опора для кожи',
          en: 'Airy woody scaffold for suede',
          it: 'Impalcatura legnosa per il cuoio',
          es: 'Soporte amaderado para el ante',
          de: 'Luftiges Holzgerüst für Leder',
        },
      },
      {
        name: 'Ветивер Гаити ЭМ',
        aliases: ['ветивер', 'vetiver'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 200,
        costPerGram: 135,
        note: {
          ru: 'Сухие корни и лёгкий дым',
          en: 'Dry earthy roots & natural smoke',
          it: 'Radici secche e fumo naturale',
          es: 'Raíces secas y humo natural',
          de: 'Trockene Wurzeln & natürlicher Rauch',
        },
      },
      {
        name: 'Кедр Атласский ЭМ',
        aliases: ['кедр', 'cedar'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 140,
        costPerGram: 52,
        note: {
          ru: 'Тёплая древесная плотность',
          en: 'Warm dry cedar solidity',
          it: 'Solidità calda del cedro',
          es: 'Solidez cálida del cedro',
          de: 'Warme Zedernholz-Dichte',
        },
      },
      {
        name: 'Лабданум резиноид (50% в DPG)',
        aliases: ['лабданум', 'labdanum'],
        tier: 'base',
        family: 'amber',
        dilutionPercent: 50,
        partsPerThousand: 140,
        costPerGram: 85,
        note: {
          ru: 'Кожано-смолистая мягкость',
          en: 'Supple resinous leather richness',
          it: 'Morbidezza resinosa del cuoio',
          es: 'Riqueza resinosa de cuero suave',
          de: 'Geschmeidige Harz-Ledernote',
        },
      },
      {
        name: 'Бергамот Калабрия FCF',
        aliases: ['бергамот', 'bergamot'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 100,
        costPerGram: 115,
        note: {
          ru: 'Прозрачный старт перед тёмной базой',
          en: 'Crisp opening before dark base',
          it: 'Apertura nitida sulla base scura',
          es: 'Salida nítida antes del fondo oscuro',
          de: 'Klarer Auftakt vor dunkler Basis',
        },
      },
      {
        name: 'Isobutyl Quinoline (1% в DPG)',
        aliases: ['isobutyl quinoline', 'ibq', 'изобутилхинолин'],
        tier: 'base',
        family: 'leathery',
        dilutionPercent: 1,
        partsPerThousand: 80,
        costPerGram: 45,
        note: {
          ru: 'Классический зеленовато-кожаный акцент',
          en: 'Classic green-suede leather signature',
          it: 'Firma classica di pelle scamosciata',
          es: 'Firma clásica de ante y cuero verde',
          de: 'Klassische Wildleder-Signatur',
        },
      },
      {
        name: 'Guaiacol / Дёготь берёзовый (1% в DPG)',
        aliases: ['guaiacol', 'birch tar', 'гваякол', 'дёготь'],
        tier: 'base',
        family: 'leathery',
        dilutionPercent: 1,
        partsPerThousand: 50,
        costPerGram: 40,
        note: {
          ru: 'Дым костра и копчёная нота',
          en: 'Campfire smoky whisper',
          it: 'Sussurro affumicato',
          es: 'Susurro ahumado de hoguera',
          de: 'Rauchiger Lagerfeuer-Akzent',
        },
      },
    ],
  },

  // =========================================================================
  // THE GOOD SCENTS COMPANY (TGSC)
  // =========================================================================
  {
    id: 'sf-beginner-fougere',
    title: {
      ru: 'Учебный классический Фужер (TGSC)',
      en: 'Beginner Classic Fougère (TGSC Demo)',
      it: 'Fougère Classico (Demo TGSC)',
      es: 'Fougère Clásico (Demo TGSC)',
      de: 'Klassisches Fougère (TGSC Demo)',
    },
    source: 'TGSC',
    sourceDetail: 'TGSC Demo Formulas · Classic Fougère Structure',
    sourceUrl: 'https://www.thegoodscentscompany.com/demos/dm1002531.html',
    difficulty: 'beginner',
    kind: 'perfume',
    family: 'green',
    targetConcentration: 'EDT',
    longevityHours: 8,
    sillageLevel: 'moderate',
    description: {
      ru: 'Эталонный фужерный треугольник «лаванда + кумарин + дубовый мох (Evernyl)» с геранью, бергамотом, дигидромирценолом и салицилатом из демо-архива TGSC.',
      en: 'Textbook fougère triangle of Lavender + Coumarin + Moss (Evernyl), supported by Bergamot, Geranium, Dihydromyrcenol, and Amyl Salicylate from TGSC demo archives.',
      it: 'Triangolo classico fougère: lavanda, cumarina e muschio di quercia (Evernyl).',
      es: 'Triángulo clásico fougère: lavanda, cumarina y musgo de roble (Evernyl).',
      de: 'Klassisches Fougère-Dreieck aus Lavendel, Cumarin und Eichenmoos (Evernyl).',
    },
    studyTip: {
      ru: 'Обратите внимание, как Linalyl Acetate сглаживает переход между бергамотом и лавандой, а Coumarin связывает зелень с мхом.',
      en: 'Notice how Linalyl Acetate bridges Bergamot and Lavender while Coumarin warms the transition into mossy Patchouli.',
      it: 'Nota come Linalyl Acetate collega bergamotto e lavanda mentre la cumarina scalda la base.',
      es: 'Observa cómo el acetato de linalilo une bergamota y lavanda mientras la cumarina da calidez.',
      de: 'Linalylacetat verbindet Bergamotte und Lavendel nahtlos mit der Cumarin-Basis.',
    },
    profile: { ...EMPTY_PROFILE, green: 35, citrus: 20, woody: 25, floral: 10, amber: 10 },
    components: [
      {
        name: 'Lavandin Grosso (или Лаванда ЭМ)',
        aliases: ['лаванда', 'lavandin', 'lavender'],
        tier: 'heart',
        family: 'green',
        dilutionPercent: 100,
        partsPerThousand: 200,
        costPerGram: 68,
        note: {
          ru: 'Травянистое фужерное сердце',
          en: 'Aromatic herbal fougère heart',
          it: 'Cuore erbaceo aromatico',
          es: 'Corazón aromático herbáceo',
          de: 'Aromatisches Lavendel-Herz',
        },
      },
      {
        name: 'Бергамот Калабрия FCF',
        aliases: ['бергамот', 'bergamot'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 150,
        costPerGram: 115,
        note: {
          ru: 'Классический цитрусовый старт',
          en: 'Traditional citrus top',
          it: 'Apertura agrumata tradizionale',
          es: 'Salida cítrica tradicional',
          de: 'Traditionelle Zitrus-Kopfnote',
        },
      },
      {
        name: 'Linalyl Acetate',
        aliases: ['linalyl acetate', 'линалилацетат'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 100,
        costPerGram: 34,
        note: {
          ru: 'Свежий цветочный мостик бергамот–лаванда',
          en: 'Fresh bergamot-lavender bridge',
          it: 'Ponte fresco bergamotto-lavanda',
          es: 'Puente fresco bergamota-lavanda',
          de: 'Brücke zwischen Bergamotte und Lavendel',
        },
      },
      {
        name: 'Iso E Super (IFF)',
        aliases: ['iso e super'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 100,
        costPerGram: 32,
        note: {
          ru: 'Современный древесный объём',
          en: 'Modern woody diffusion',
          it: 'Diffusione legnosa moderna',
          es: 'Difusión amaderada moderna',
          de: 'Moderne Holz-Diffusion',
        },
      },
      {
        name: 'Coumarin (10% в DPG)',
        aliases: ['coumarin', 'кумарин'],
        tier: 'base',
        family: 'gourmand',
        dilutionPercent: 10,
        partsPerThousand: 80,
        costPerGram: 42,
        note: {
          ru: 'Тёплое сено, бобы тонка и миндаль',
          en: 'Sweet hay & tonka warmth',
          it: 'Calore di fieno e fava tonka',
          es: 'Calidez de heno dulce y haba tonka',
          de: 'Süßes Heu & Tonka-Wärme',
        },
      },
      {
        name: 'Amyl Salicylate (или Benzyl Salicylate)',
        aliases: ['amyl salicylate', 'benzyl salicylate', 'салицилат'],
        tier: 'heart',
        family: 'green',
        dilutionPercent: 100,
        partsPerThousand: 80,
        costPerGram: 28,
        note: {
          ru: 'Травянисто-бальзамическое тело',
          en: 'Herbal floral-balsamic body',
          it: 'Corpo erbaceo-balsamico',
          es: 'Cuerpo herbáceo-balsámico',
          de: 'Kräuterig-balsamische Fülle',
        },
      },
      {
        name: 'Герань Египет ЭМ',
        aliases: ['герань', 'geranium'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 60,
        costPerGram: 120,
        note: {
          ru: 'Зелёно-розовый цветочный контраст',
          en: 'Rosy-minty floral contrast',
          it: 'Contrasto fiorito verde-rosato',
          es: 'Contraste floral verde-rosado',
          de: 'Grün-rosiger Kontrast',
        },
      },
      {
        name: 'Лимон ЭМ',
        aliases: ['лимон', 'lemon'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 50,
        costPerGram: 45,
        note: {
          ru: 'Бодрая искра в верхах',
          en: 'Extra zesty sparkle',
          it: 'Scintilla agrumata iniziale',
          es: 'Chispa cítrica extra',
          de: 'Zusätzliche Zitrusfrische',
        },
      },
      {
        name: 'Dihydromyrcenol',
        aliases: ['dihydromyrcenol', 'дигидромирценол'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 50,
        costPerGram: 26,
        note: {
          ru: 'Озоново-лаймовая свежесть барбершопа',
          en: 'Crisp barbershop lime-ozone lift',
          it: 'Freschezza ozonica stile barbershop',
          es: 'Frescor ozónico estilo barbería',
          de: 'Frische Barbershop-Note',
        },
      },
      {
        name: 'Галаксолид (50% в IPM)',
        aliases: ['галаксолид', 'galaxolide'],
        tier: 'base',
        family: 'musk',
        dilutionPercent: 50,
        partsPerThousand: 50,
        costPerGram: 35,
        note: {
          ru: 'Чистый сглаживающий мускус',
          en: 'Clean rounding musk',
          it: 'Muschio pulito arrotondante',
          es: 'Almizcle limpio redondeador',
          de: 'Abrundender Moschus',
        },
      },
      {
        name: 'Evernyl / Veramoss (10% в DPG)',
        aliases: ['evernyl', 'veramoss', 'oakmoss', 'дубовый мох'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 10,
        partsPerThousand: 40,
        costPerGram: 55,
        note: {
          ru: 'IFRA-безопасный дубовый мох',
          en: 'IFRA-friendly oakmoss forest depth',
          it: 'Muschio di quercia moderno',
          es: 'Musgo de roble seguro IFRA',
          de: 'IFRA-konformes Eichenmoos',
        },
      },
      {
        name: 'Пачули (Индонезия) ЭМ',
        aliases: ['пачули', 'patchouli'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 40,
        costPerGram: 95,
        note: {
          ru: 'Землисто-древесный якорь',
          en: 'Earthy woody anchor',
          it: 'Ancora legnosa terrosa',
          es: 'Ancla amaderada terrosa',
          de: 'Erdig-holzige Basis',
        },
      },
    ],
  },
  {
    id: 'sf-tgsc-lilac-demo',
    title: {
      ru: 'Аккорд Сирени (TGSC · 1000 частей)',
      en: 'Lilac Accord (TGSC Demo Formula · 1000 Parts)',
      it: 'Accordo Lillà (Demo TGSC)',
      es: 'Acorde Lila (Demo TGSC)',
      de: 'Flieder-Akkord (TGSC Demo)',
    },
    source: 'TGSC',
    sourceDetail: 'TGSC Demo Formulas · Lilac Floral Accord',
    sourceUrl: 'https://www.thegoodscentscompany.com/demos/dm1005701.html',
    difficulty: 'beginner',
    kind: 'accord',
    family: 'floral',
    targetConcentration: 'EDP',
    longevityHours: 7,
    sillageLevel: 'moderate',
    description: {
      ru: 'Точная учебная 1000-частная формула сирени из базы TGSC: альфа-терпинеол задаёт влажную зелёную свежесть цветка, гелиотропин и анисовый альдегид — миндально-пудровую сладость, а бензилацетат — жасминовый объём.',
      en: 'Exact 1000-part Lilac accord from TGSC demo formulary: Alpha-Terpineol provides dewy petal structure, Heliotropin & p-Anisaldehyde add almond-powdery sweetness, lifted by Benzyl Acetate.',
      it: 'Formula esatta di Lillà dall’archivio TGSC con alfa-terpineolo, eliotropina e acetato di benzile.',
      es: 'Fórmula exacta de Lila de TGSC con alfa-terpineol, heliotropina y acetato de bencilo.',
      de: 'Exakte 1000-Teile-Fliederformel aus TGSC mit Alpha-Terpineol, Heliotropin und Benzylacetat.',
    },
    studyTip: {
      ru: 'Классический пример, как натуральный аромат сирени (из которой невозможно получить абсолют) собирается целиком из простых доступных молекул.',
      en: 'A classic demonstration of reconstructing a flower (lilac yields no natural absolute) purely from accessible aroma chemicals.',
      it: 'Esempio classico di ricostruzione di un fiore muto (lillà) con molecole accessibili.',
      es: 'Ejemplo clásico de reconstrucción de una flor muda (lila) con moléculas accesibles.',
      de: 'Klassisches Beispiel einer stummen Blüte (Flieder), rein aus Aromachemikalien aufgebaut.',
    },
    profile: { ...EMPTY_PROFILE, floral: 72, green: 18, gourmand: 10 },
    components: [
      {
        name: 'Alpha-Terpineol',
        aliases: ['alpha-terpineol', 'terpineol', 'терпинеол'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 448,
        costPerGram: 24,
        note: {
          ru: 'Основной каркас цветка сирени',
          en: 'Primary lilac blossom backbone',
          it: 'Struttura principale del fiore di lillà',
          es: 'Esqueleto principal de la flor de lila',
          de: 'Hauptgerüst der Fliederblüte',
        },
      },
      {
        name: 'Heliotropin (10% в DPG / кристаллы)',
        aliases: ['heliotropin', 'гелиотропин'],
        tier: 'base',
        family: 'gourmand',
        dilutionPercent: 100,
        partsPerThousand: 160,
        costPerGram: 45,
        note: {
          ru: 'Пудрово-миндальный оттенок весенних соцветий',
          en: 'Powdery almond-vanilla floral softness',
          it: 'Morbidezza cipriata di mandorla',
          es: 'Suavidad empolvada de almendra',
          de: 'Pudrig-mandelige Weichheit',
        },
      },
      {
        name: 'Hydroxycitronellal',
        aliases: ['hydroxycitronellal', 'гидроксицитронеллаль'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 132,
        costPerGram: 36,
        note: {
          ru: 'Влажная роса ландыша и сирени',
          en: 'Dewy lily-of-the-valley moisture',
          it: 'Rugiada floreale di mughetto',
          es: 'Rocío húmedo de muguet',
          de: 'Taufrische Maiglöckchen-Note',
        },
      },
      {
        name: 'Para-Anisaldehyde (10% в DPG)',
        aliases: ['anisaldehyde', 'анисовый альдегид'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 95,
        costPerGram: 38,
        note: {
          ru: 'Тёплая пыльца цветков боярышника и сирени',
          en: 'Warm hawthorn-lilac pollen nuance',
          it: 'Polline caldo di biancospino e lillà',
          es: 'Polen cálido de espino y lila',
          de: 'Warme Weißdorn-Pollen-Nuance',
        },
      },
      {
        name: 'Benzyl Acetate',
        aliases: ['benzyl acetate', 'бензилацетат'],
        tier: 'top',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 82,
        costPerGram: 22,
        note: {
          ru: 'Свежий белоцветочный фруктовый взлёт',
          en: 'Bright fruity-jasmine top lift',
          it: 'Slancio fruttato di gelsomino',
          es: 'Impulso frutal de jazmín',
          de: 'Frischer fruchtiger Jasmin-Auftakt',
        },
      },
      {
        name: 'Phenylethyl Alcohol (PEA)',
        aliases: ['phenylethyl alcohol', 'pea'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 50,
        costPerGram: 28,
        note: {
          ru: 'Нежная медовая мягкость лепестков',
          en: 'Gentle honeyed petal roundness',
          it: 'Morbidezza di petali mielati',
          es: 'Suavidad de pétalos melosos',
          de: 'Sanfte Blütenblatt-Rundung',
        },
      },
      {
        name: 'Methyl Jasmonate / Hedione',
        aliases: ['methyl jasmonate', 'hedione'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 18,
        costPerGram: 55,
        note: {
          ru: 'Сияющая цветочность и объём',
          en: 'Radiant jasmine floral lift',
          it: 'Luminosità floreale',
          es: 'Luminosidad floral',
          de: 'Strahlende Blütenfülle',
        },
      },
      {
        name: 'Alpha-Ionone',
        aliases: ['alpha-ionone', 'ionone', 'ионон'],
        tier: 'base',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 15,
        costPerGram: 46,
        note: {
          ru: 'Зеленовато-фиалковый древесный шлейф',
          en: 'Woody violet finishing veil',
          it: 'Velo legnoso alla violetta',
          es: 'Velo amaderado de violeta',
          de: 'Holziger Veilchen-Ausklang',
        },
      },
    ],
  },
  {
    id: 'sf-tgsc-jasmin-20',
    title: {
      ru: 'Жасмин база «Jasmin 20» (Louis Appel / TGSC)',
      en: 'Jasmine Base “Jasmin 20” (Louis Appel / TGSC)',
      it: 'Base Gelsomino “Jasmin 20” (TGSC)',
      es: 'Base Jazmín “Jasmin 20” (TGSC)',
      de: 'Jasmin-Basis „Jasmin 20“ (TGSC)',
    },
    source: 'TGSC',
    sourceDetail: 'TGSC · Louis Appel “Cosmetic, Fragrances and Flavors”',
    sourceUrl: 'https://www.thegoodscentscompany.com/demos/dm1024801.html',
    difficulty: 'intermediate',
    kind: 'accord',
    family: 'floral',
    targetConcentration: 'EDP',
    longevityHours: 10,
    sillageLevel: 'strong',
    description: {
      ru: 'Историческая база жасмина из справочника Луи Аппеля (архив TGSC): 40% бензилацетата, бензилбензоат, гидроксицитронеллаль, линалилацетат, амилкоричный альдегид, иланг-иланг и персиковый лактон C-14.',
      en: 'Classic compounded Jasmine base from Louis Appel’s formulary (TGSC): 40% Benzyl Acetate anchored by Benzyl Benzoate, Hydroxycitronellal, Amyl Cinnamaldehyde, Ylang-Ylang, and C-14.',
      it: 'Base storica di gelsomino dall’archivio TGSC / Louis Appel.',
      es: 'Base histórica de jazmín del formulario de Louis Appel (TGSC).',
      de: 'Klassische Jasmin-Basis nach Louis Appel (TGSC-Archiv).',
    },
    studyTip: {
      ru: 'Готовый цветочный блок: 5–15% такой базы жасмина сразу оживляют шипры, амбровые и восточные композиции.',
      en: 'Use this compounded Jasmine block at 5–15% inside chypre, amber, or woody perfumes for lush floral depth.',
      it: 'Usa questo blocco al 5–15% nei tuoi chypre o orientali.',
      es: 'Usa este bloque al 5–15% en tus chipres u orientales.',
      de: 'Ideal als 5–15% Baustein in Chypre- oder Amber-Kompositionen.',
    },
    profile: { ...EMPTY_PROFILE, floral: 80, woody: 10, citrus: 10 },
    components: [
      {
        name: 'Benzyl Acetate',
        aliases: ['benzyl acetate', 'бензилацетат'],
        tier: 'top',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 400,
        costPerGram: 22,
        note: {
          ru: 'Главный эфир цветка жасмина',
          en: 'Primary jasmine floral ester',
          it: 'Estere principale del gelsomino',
          es: 'Éster principal del jazmín',
          de: 'Hauptester der Jasminblüte',
        },
      },
      {
        name: 'Benzyl Benzoate',
        aliases: ['benzyl benzoate', 'бензилбензоат'],
        tier: 'base',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 110,
        costPerGram: 20,
        note: {
          ru: 'Фиксатор и округление базы',
          en: 'Balsamic floral fixative',
          it: 'Fissativo floreale balsamico',
          es: 'Fijador floral balsámico',
          de: 'Balsamischer Blüten-Fixateur',
        },
      },
      {
        name: 'Hydroxycitronellal',
        aliases: ['hydroxycitronellal'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 60,
        costPerGram: 36,
        note: {
          ru: 'Росистый белоцветочный объём',
          en: 'Dewy white-floral fullness',
          it: 'Pienezza rugiadosa di fiori bianchi',
          es: 'Plenitud húmeda de flor blanca',
          de: 'Taufrische weiße Blütenfülle',
        },
      },
      {
        name: 'Linalyl Acetate + Linalool (60/40)',
        aliases: ['linalyl acetate', 'linalool'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 80,
        costPerGram: 32,
        note: {
          ru: 'Свежая цветочная летучесть',
          en: 'Fresh floral top lift',
          it: 'Freschezza floreale iniziale',
          es: 'Frescor floral de salida',
          de: 'Frischer floraler Auftakt',
        },
      },
      {
        name: 'Alpha-Amyl Cinnamaldehyde',
        aliases: ['amyl cinnamaldehyde', 'амилкоричный'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 60,
        costPerGram: 30,
        note: {
          ru: 'Классическая восковая глубина жасмина',
          en: 'Classic waxy jasmine tenacity',
          it: 'Tenacia cerosa classica del gelsomino',
          es: 'Tenacidad cerosa clásica del jazmín',
          de: 'Wachsige Jasmin-Tenazität',
        },
      },
      {
        name: 'Benzyl Salicylate + Benzyl Propionate',
        aliases: ['benzyl salicylate', 'бензилсалицилат'],
        tier: 'base',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 80,
        costPerGram: 28,
        note: {
          ru: 'Солнечная бальзамическая гладкость',
          en: 'Solar balsamic floral body',
          it: 'Corpo floreale solare',
          es: 'Cuerpo floral solar balsámico',
          de: 'Sonniger Balsam-Körper',
        },
      },
      {
        name: 'Cinnamic Alcohol + PEA',
        aliases: ['cinnamic alcohol', 'phenylethyl'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 70,
        costPerGram: 35,
        note: {
          ru: 'Тёплый медово-пряный лепесток',
          en: 'Warm honeyed floral petal',
          it: 'Petalo caldo e mielato',
          es: 'Pétalo cálido y meloso',
          de: 'Warmes honigartiges Blütenblatt',
        },
      },
      {
        name: 'Ylang-Ylang Extra ЭМ',
        aliases: ['ylang', 'иланг'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 40,
        costPerGram: 140,
        note: {
          ru: 'Экзотическая кремовая цветочность',
          en: 'Exotic creamy floral richness',
          it: 'Ricchezza floreale esotica',
          es: 'Riqueza floral exótica',
          de: 'Exotische Blütenfülle',
        },
      },
      {
        name: 'Aldehyde C-14 Peach (10% в DPG)',
        aliases: ['aldehyde c-14', 'альдегид с-14', 'undecalactone'],
        tier: 'base',
        family: 'gourmand',
        dilutionPercent: 10,
        partsPerThousand: 40,
        costPerGram: 42,
        note: {
          ru: 'Фруктово-лактонная бархатистость',
          en: 'Velvety peach-lactonic nuance',
          it: 'Velluto fruttato alla pesca',
          es: 'Terciopelo frutal de melocotón',
          de: 'Samtige Pfirsich-Lakton-Nuance',
        },
      },
      {
        name: 'Alpha-Isomethyl Ionone',
        aliases: ['methyl ionone', 'isomethyl ionone'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 60,
        costPerGram: 44,
        note: {
          ru: 'Пудровый древесный шлейф',
          en: 'Powdery woody drydown',
          it: 'Fondo legnoso cipriato',
          es: 'Fondo amaderado empolvado',
          de: 'Pudriger Holz-Ausklang',
        },
      },
    ],
  },
  {
    id: 'sf-tgsc-marine-demo',
    title: {
      ru: 'Фруктово-морской аккорд (TGSC)',
      en: 'Fruity Marine Accord (TGSC Patent Demo)',
      it: 'Accordo Marino Fruttato (Demo TGSC)',
      es: 'Acorde Marino Frutal (Demo TGSC)',
      de: 'Fruchtig-Maritimer Akkord (TGSC Demo)',
    },
    source: 'TGSC',
    sourceDetail: 'TGSC Demo Formulas · Marine Aquatic Pattern',
    sourceUrl: 'https://www.thegoodscentscompany.com/demos/dm1101181.html',
    difficulty: 'beginner',
    kind: 'accord',
    family: 'aquatic',
    targetConcentration: 'EDT',
    longevityHours: 7,
    sillageLevel: 'moderate',
    description: {
      ru: 'Современный морской аккорд из базы TGSC на базе Calone (1%), Dihydromyrcenol, зелени Cis-3-Hexenol, Florol, Hedione, Iso E Super и пачули.',
      en: 'Modern aquatic-marine accord from TGSC demos pairing trace Calone (1%), Dihydromyrcenol, Cis-3-Hexenol, Florol, Hedione, Iso E Super, and Patchouli.',
      it: 'Accordo marino moderno con Calone (1%), Dihydromyrcenol, Hedione e Iso E Super.',
      es: 'Acorde marino moderno con Calone (1%), Dihydromyrcenol, Hedione e Iso E Super.',
      de: 'Moderner maritimer Akkord aus Calone (1%), Dihydromyrcenol, Hedione und Iso E Super.',
    },
    studyTip: {
      ru: 'Calone (или Azurone) очень интенсивный: в 1% растворе он даёт чистый бриз арбузной прохлады и моря, а в избытке может звучать «рыбно».',
      en: 'Dose Calone strictly at 1% dilution: tiny amounts evoke crisp ocean spray and melon freshness without metallic excess.',
      it: 'Usa Calone sempre all’1% per ottenere brezza marina cristallina.',
      es: 'Usa Calone siempre al 1% para una brisa marina cristalina.',
      de: 'Calone immer 1%ig dosieren für kristallklare Meeresbrise.',
    },
    profile: { ...EMPTY_PROFILE, aquatic: 46, green: 20, woody: 18, citrus: 16 },
    components: [
      {
        name: 'Hedione',
        aliases: ['hedione', 'гедион'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 240,
        costPerGram: 38,
        note: {
          ru: 'Прозрачный воздух морского берега',
          en: 'Transparent coastal air',
          it: 'Aria trasparente marina',
          es: 'Aire transparente costero',
          de: 'Transparente Küstenluft',
        },
      },
      {
        name: 'Iso E Super (IFF)',
        aliases: ['iso e super'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 210,
        costPerGram: 32,
        note: {
          ru: 'Древесина, выбеленная солёным морем',
          en: 'Sun-bleached driftwood scaffold',
          it: 'Legno schiarito dal mare',
          es: 'Madera flotante salina',
          de: 'Treibholz-Struktur',
        },
      },
      {
        name: 'Dihydromyrcenol',
        aliases: ['dihydromyrcenol', 'дигидромирценол'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 170,
        costPerGram: 26,
        note: {
          ru: 'Бодрая озоновая свежесть',
          en: 'Crisp ozone freshness',
          it: 'Freschezza ozonica vivace',
          es: 'Frescor ozónico vibrante',
          de: 'Frische Ozon-Brise',
        },
      },
      {
        name: 'Florol / Phenylethyl Alcohol',
        aliases: ['florol', 'phenylethyl'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 140,
        costPerGram: 36,
        note: {
          ru: 'Ландышево-росистая влажность',
          en: 'Dewy muguet moisture',
          it: 'Umidità fiorita di mughetto',
          es: 'Humedad floral de muguet',
          de: 'Taufrische Feuchtigkeit',
        },
      },
      {
        name: 'Calone 1951 (1% в DPG)',
        aliases: ['calone', 'калон', 'azurone'],
        tier: 'heart',
        family: 'aquatic',
        dilutionPercent: 1,
        partsPerThousand: 90,
        costPerGram: 55,
        note: {
          ru: 'Солёный морской бриз и арбузная прохлада',
          en: 'Signature ocean spray & watermelon breeze',
          it: 'Brezza marina e nota acquatica',
          es: 'Brisa marina y frescor acuático',
          de: 'Typische Meeresbrise',
        },
      },
      {
        name: 'Cis-3-Hexenyl Salicylate',
        aliases: ['hexenyl salicylate', 'гексенилсалицилат'],
        tier: 'heart',
        family: 'green',
        dilutionPercent: 100,
        partsPerThousand: 80,
        costPerGram: 42,
        note: {
          ru: 'Свежая зелёная сладость листа',
          en: 'Crisp green leafy sheen',
          it: 'Verde foglia brillante',
          es: 'Verdor brillante de hoja',
          de: 'Frischer grüner Glanz',
        },
      },
      {
        name: 'Пачули (Индонезия) ЭМ',
        aliases: ['пачули', 'patchouli'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 40,
        costPerGram: 95,
        note: {
          ru: 'Небольшой тёмный якорь под акватикой',
          en: 'Subtle grounding depth',
          it: 'Profondità di fondo',
          es: 'Profundidad sutil de fondo',
          de: 'Subtile Erdung',
        },
      },
      {
        name: 'Cis-3-Hexenol (10% в DPG)',
        aliases: ['cis-3-hexenol', 'цис-3-гексенол'],
        tier: 'top',
        family: 'green',
        dilutionPercent: 10,
        partsPerThousand: 30,
        costPerGram: 55,
        note: {
          ru: 'Свежесть прибрежной травы',
          en: 'Fresh green coastal grass snap',
          it: 'Erba verde fresca',
          es: 'Hierba verde fresca',
          de: 'Frisches grünes Gras',
        },
      },
    ],
  },
  {
    id: 'sf-warm-amber-accord',
    title: {
      ru: 'Классический аккорд Тёплой Амбры (Лабданум + Ванилин)',
      en: 'Classic Warm Amber Accord (Labdanum + Vanillin)',
      it: 'Accordo Ambra Calda Classico',
      es: 'Acorde Ámbar Cálido Clásico',
      de: 'Klassischer Warmer Amber-Akkord',
    },
    source: 'TGSC',
    sourceDetail: 'TGSC / Classic Ambre 83 Fantasy Base',
    sourceUrl: 'https://www.thegoodscentscompany.com/',
    difficulty: 'beginner',
    kind: 'accord',
    family: 'amber',
    targetConcentration: 'EDP',
    longevityHours: 18,
    sillageLevel: 'strong',
    description: {
      ru: 'Фундаментальный амбровый аккорд: в парфюмерии «амбра» — это фантазийный союз смолы лабданума, сладкого бензоина, ванилина и кумарина/пачули.',
      en: 'Foundational fantasy amber accord built on resinous Labdanum, Benzoin Siam, Vanillin, Coumarin, and a grounding touch of Patchouli.',
      it: 'Accordo ambrato classico basato su labdano, benzoino e vanillina.',
      es: 'Acorde ámbar clásico basado en ládano, benjuí y vainillina.',
      de: 'Klassischer Fantasy-Amber-Akkord aus Labdanum, Benzoe und Vanillin.',
    },
    studyTip: {
      ru: 'Этот готовый блок можно добавить в любой цветочный, древесный или кожаный проект кнопкой «В проект».',
      en: 'Use “Add to project” to drop this amber block straight into floral, woody, or leather formulas.',
      it: 'Puoi aggiungere questo blocco direttamente a un progetto floreale o legnoso.',
      es: 'Puedes añadir este bloque directamente a un proyecto floral o amaderado.',
      de: 'Diesen Baustein per Klick direkt in florale oder holzige Projekte einfügen.',
    },
    profile: { ...EMPTY_PROFILE, amber: 55, gourmand: 25, woody: 12, citrus: 8 },
    components: [
      {
        name: 'Лабданум резиноид (50% в DPG)',
        aliases: ['лабданум', 'labdanum'],
        tier: 'base',
        family: 'amber',
        dilutionPercent: 50,
        partsPerThousand: 340,
        costPerGram: 85,
        note: {
          ru: 'Глубокая бальзамическая смола — сердце амбры',
          en: 'Deep resinous amber backbone',
          it: 'Resina ambrata profonda',
          es: 'Resina ambarina profunda',
          de: 'Tiefes Amber-Harz',
        },
      },
      {
        name: 'Бензоин Сиам (50% в DPG)',
        aliases: ['бензоин', 'benzoin'],
        tier: 'base',
        family: 'amber',
        dilutionPercent: 50,
        partsPerThousand: 260,
        costPerGram: 78,
        note: {
          ru: 'Карамельно-смолистая теплота',
          en: 'Sweet resinous warmth',
          it: 'Calore balsamico dolce',
          es: 'Calidez resinosa dulce',
          de: 'Süß-harzige Wärme',
        },
      },
      {
        name: 'Vanillin (10% в этаноле)',
        aliases: ['vanillin', 'ванилин', 'ethyl vanillin'],
        tier: 'base',
        family: 'gourmand',
        dilutionPercent: 10,
        partsPerThousand: 180,
        costPerGram: 30,
        note: {
          ru: 'Сливочная ванильная сладость',
          en: 'Creamy vanilla sweetness',
          it: 'Dolcezza cremosa alla vaniglia',
          es: 'Dulzor cremoso de vainilla',
          de: 'Cremige Vanille-Süße',
        },
      },
      {
        name: 'Coumarin (10% в DPG)',
        aliases: ['coumarin', 'кумарин'],
        tier: 'base',
        family: 'gourmand',
        dilutionPercent: 10,
        partsPerThousand: 90,
        costPerGram: 42,
        note: {
          ru: 'Смягчает смолы оттенком тонка',
          en: 'Rounds resins with tonka softness',
          it: 'Arrotonda con note di tonka',
          es: 'Suaviza con notas de tonka',
          de: 'Rundet mit Tonka-Note ab',
        },
      },
      {
        name: 'Пачули (Индонезия) ЭМ',
        aliases: ['пачули', 'patchouli'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 70,
        costPerGram: 95,
        note: {
          ru: 'Не даёт амбре стать приторной',
          en: 'Prevents excessive sweetness',
          it: 'Bilancia la dolcezza delle resine',
          es: 'Equilibra el dulzor de las resinas',
          de: 'Erdet und balanciert die Süße',
        },
      },
      {
        name: 'Бергамот Калабрия FCF',
        aliases: ['бергамот', 'bergamot'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 60,
        costPerGram: 115,
        note: {
          ru: 'Лёгкий свет на старте',
          en: 'Bright top opening lift',
          it: 'Luce agrumata iniziale',
          es: 'Apertura luminosa',
          de: 'Heller Auftakt',
        },
      },
    ],
  },
  {
    id: 'sf-tea-rose-accord',
    title: {
      ru: 'Учебный аккорд Чайной Розы (TGSC)',
      en: 'Beginner Tea Rose Accord (TGSC)',
      it: 'Accordo Rosa Tea (TGSC)',
      es: 'Acorde Rosa de Té (TGSC)',
      de: 'Einsteiger-Teerosen-Akkord (TGSC)',
    },
    source: 'TGSC',
    sourceDetail: 'TGSC / Perfumer’s Apprentice · Classic 6-Part Rose',
    sourceUrl: 'https://www.thegoodscentscompany.com/',
    difficulty: 'beginner',
    kind: 'accord',
    family: 'floral',
    targetConcentration: 'EDP',
    longevityHours: 8,
    sillageLevel: 'moderate',
    description: {
      ru: 'Живой аккорд садовой чайной розы на классических «розовых спиртах» (PEA, Цитронеллол, Гераниол) с каплей Дамаскона для медовой глубины и Hedione для лепестковой лёгкости.',
      en: 'Lifelike garden rose accord built from classic rose alcohols (PEA, Citronellol, Geraniol), lifted by Hedione and deepened by Damascone Alpha.',
      it: 'Accordo rosa da giardino costruito sugli alcoli classici della rosa e Damascone.',
      es: 'Acorde de rosa natural construido con alcoholes rosados clásicos y Damascona.',
      de: 'Realistischer Teerosen-Akkord aus klassischen Rosenalkoholen und Damascone.',
    },
    studyTip: {
      ru: 'Осторожно с Alpha Damascone: он невероятно сильный и добавляется в разведении 10% (или 1%) буквально в следах.',
      en: 'Keep Alpha Damascone strictly diluted (10% or 1%): tiny fractions give fruity plum-honey richness without overpowering.',
      it: 'Usa Damascone rigorosamente diluito al 10% o 1%.',
      es: 'Usa Damascona estrictamente diluida al 10% o 1%.',
      de: 'Alpha Damascone nur verdünnt (10% oder 1%) einsetzen.',
    },
    profile: { ...EMPTY_PROFILE, floral: 75, green: 15, musk: 10 },
    components: [
      {
        name: 'Phenylethyl Alcohol (PEA)',
        aliases: ['phenylethyl alcohol', 'pea', 'фенилэтиловый спирт'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 340,
        costPerGram: 28,
        note: {
          ru: 'Мягкие медово-розовые лепестки',
          en: 'Soft honeyed rose petals',
          it: 'Petali di rosa morbidi e mielati',
          es: 'Pétalos de rosa suaves y melosos',
          de: 'Weiche honigartige Rosenblätter',
        },
      },
      {
        name: 'Citronellol',
        aliases: ['citronellol', 'цитронеллол'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 260,
        costPerGram: 38,
        note: {
          ru: 'Свежая цитрусово-цветочная ясность розы',
          en: 'Fresh rosy-citrus clarity',
          it: 'Chiarezza fresca di rosa',
          es: 'Claridad fresca rosada',
          de: 'Frische Rosen-Klarheit',
        },
      },
      {
        name: 'Geraniol',
        aliases: ['geraniol', 'гераниол'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 170,
        costPerGram: 40,
        note: {
          ru: 'Зелёная чайно-лепестковая грань',
          en: 'Sweet green rose leaf nuance',
          it: 'Sfumatura verde dolce di rosa',
          es: 'Matiz verde dulce de rosa',
          de: 'Grün-süße Rosenfacette',
        },
      },
      {
        name: 'Hedione',
        aliases: ['hedione', 'гедион'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 120,
        costPerGram: 38,
        note: {
          ru: 'Воздух и сияние цветка',
          en: 'Blooming petal radiance',
          it: 'Luce e ariosità ai petali',
          es: 'Luminosidad de pétalos',
          de: 'Luftige Blüten-Ausstrahlung',
        },
      },
      {
        name: 'Alpha Damascone (10% в DPG)',
        aliases: ['damascone', 'дамаскон'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 10,
        partsPerThousand: 50,
        costPerGram: 90,
        note: {
          ru: 'Медово-ягодная глубина лепестков',
          en: 'Plum-honey rose richness',
          it: 'Profondità fruttata e mielata',
          es: 'Riqueza melosa y frutal',
          de: 'Fruchtig-honigartige Rosentiefe',
        },
      },
      {
        name: 'Галаксолид (50% в IPM)',
        aliases: ['галаксолид', 'galaxolide'],
        tier: 'base',
        family: 'musk',
        dilutionPercent: 50,
        partsPerThousand: 60,
        costPerGram: 35,
        note: {
          ru: 'Мускусная фиксация розы',
          en: 'Soft musky fixation',
          it: 'Fissazione muschiata morbida',
          es: 'Fijación almizclada suave',
          de: 'Weiche Moschus-Fixierung',
        },
      },
    ],
  },

  // =========================================================================
  // JEAN CARLES ("A Method of Creation in Perfumery")
  // =========================================================================
  {
    id: 'sf-jean-carles-cologne',
    title: {
      ru: 'Классический одеколон (учебник Жана Карля)',
      en: 'Classic Eau de Cologne (Jean Carles)',
      it: 'Eau de Cologne Classica (Jean Carles)',
      es: 'Eau de Cologne Clásica (Jean Carles)',
      de: 'Klassisches Eau de Cologne (Jean Carles)',
    },
    source: 'Jean Carles',
    sourceDetail: 'Jean Carles — A Method of Creation in Perfumery (1961)',
    sourceUrl: 'https://shop.perfumersapprentice.com/Images/JeanCarles.pdf',
    difficulty: 'beginner',
    kind: 'perfume',
    family: 'citrus',
    targetConcentration: 'Cologne',
    longevityHours: 4,
    sillageLevel: 'moderate',
    description: {
      ru: 'Классическая учебная структура средиземноморского одеколона из курса Жана Карля: трио бергамота, лимона и сладкого апельсина, петитгрейн, нероли и пряно-травяная лаванда с розмарином.',
      en: 'Traditional Mediterranean cologne architecture from Jean Carles’ curriculum combining citrus peel trio, petitgrain, neroli, lavender, and rosemary.',
      it: 'Architettura classica mediterranea secondo Jean Carles.',
      es: 'Arquitectura clásica de colonia mediterránea según Jean Carles.',
      de: 'Traditionelle mediterrane Cologne-Struktur nach Jean Carles.',
    },
    studyTip: {
      ru: 'Разводите концентрат до 5–8% в спирте (формат Cologne) и дайте настояться 7–10 дней, чтобы терпены цитрусов сгладились.',
      en: 'Dilute to 5–8% in ethanol (Cologne strength) and rest for 7–10 days so sharp citrus terpenes round out.',
      it: 'Diluisci al 5–8% in alcol e lascia maturare 7–10 giorni.',
      es: 'Diluye al 5–8% en etanol y deja macerar 7–10 días.',
      de: 'Auf 5–8% in Ethanol verdünnen und 7–10 Tage ruhen lassen.',
    },
    profile: { ...EMPTY_PROFILE, citrus: 62, floral: 20, green: 12, spicy: 6 },
    components: [
      {
        name: 'Бергамот Калабрия FCF',
        aliases: ['бергамот', 'bergamot'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 320,
        costPerGram: 115,
        note: {
          ru: 'Сердце цитрусового старта',
          en: 'Core citrus sparkle',
          it: 'Cuore agrumato brillante',
          es: 'Núcleo cítrico luminoso',
          de: 'Kern der Zitrusfrische',
        },
      },
      {
        name: 'Лимон (Сицилия) ЭМ',
        aliases: ['лимон', 'lemon'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 220,
        costPerGram: 45,
        note: {
          ru: 'Сочная кислинка цедры',
          en: 'Zesty peel brightness',
          it: 'Vivacità di scorza di limone',
          es: 'Brillo ácido de cáscara',
          de: 'Frische Zitronenschale',
        },
      },
      {
        name: 'Апельсин сладкий ЭМ',
        aliases: ['апельсин', 'sweet orange'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 140,
        costPerGram: 28,
        note: {
          ru: 'Мягкая сочная сладость',
          en: 'Juicy sweet citrus warmth',
          it: 'Dolcezza agrumata succosa',
          es: 'Dulzor cítrico jugoso',
          de: 'Saftige Orangensüße',
        },
      },
      {
        name: 'Петитгрейн Парагвай ЭМ',
        aliases: ['петитгрейн', 'petitgrain'],
        tier: 'heart',
        family: 'green',
        dilutionPercent: 100,
        partsPerThousand: 110,
        costPerGram: 62,
        note: {
          ru: 'Лиственно-древесная зелень цитрусового дерева',
          en: 'Leafy woody orange-twig bridge',
          it: 'Verde legnoso di foglie d’arancio',
          es: 'Verdor amaderado de hoja de naranjo',
          de: 'Grün-holzige Bitterorangenblätter',
        },
      },
      {
        name: 'Нероли (10% в этаноле)',
        aliases: ['нероли', 'neroli', 'orange blossom'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 10,
        partsPerThousand: 90,
        costPerGram: 180,
        note: {
          ru: 'Белоцветочная элегантность флёрдоранжа',
          en: 'Elegant orange blossom heart',
          it: 'Eleganza floreale di fiori d’arancio',
          es: 'Elegancia floral de azahar',
          de: 'Elegante Orangenblüte',
        },
      },
      {
        name: 'Лаванда (Франция) ЭМ',
        aliases: ['лаванда', 'lavender', 'lavandin'],
        tier: 'heart',
        family: 'green',
        dilutionPercent: 100,
        partsPerThousand: 70,
        costPerGram: 75,
        note: {
          ru: 'Ароматическая чистота',
          en: 'Clean herbal aromatic body',
          it: 'Pulizia aromatica erbacea',
          es: 'Cuerpo aromático herbáceo',
          de: 'Saubere Kräuternote',
        },
      },
      {
        name: 'Розмарин ЭМ',
        aliases: ['розмарин', 'rosemary'],
        tier: 'top',
        family: 'spicy',
        dilutionPercent: 100,
        partsPerThousand: 30,
        costPerGram: 52,
        note: {
          ru: 'Бодрящий камфорный штрих',
          en: 'Crisp camphoraceous lift',
          it: 'Tocco aromatico balsamico',
          es: 'Toque aromático fresco',
          de: 'Frischer Rosmarin-Akzent',
        },
      },
      {
        name: 'Галаксолид (50% в IPM)',
        aliases: ['галаксолид', 'galaxolide'],
        tier: 'base',
        family: 'musk',
        dilutionPercent: 50,
        partsPerThousand: 20,
        costPerGram: 35,
        note: {
          ru: 'Лёгкий современный фиксатор',
          en: 'Light clean modern fixative',
          it: 'Leggero fissativo moderno',
          es: 'Fijador limpio moderno',
          de: 'Leichter moderner Fixateur',
        },
      },
    ],
  },
  {
    id: 'sf-jean-carles-chypre',
    title: {
      ru: 'Шипр-Амбра-Роза (метод Жана Карля)',
      en: 'Chypre-Amber Rose (Jean Carles Method)',
      it: 'Chypre-Ambra Rosa (Metodo Jean Carles)',
      es: 'Chipre-Ámbar Rosa (Método Jean Carles)',
      de: 'Chypre-Amber-Rose (Jean-Carles-Methode)',
    },
    source: 'Jean Carles',
    sourceDetail: 'Jean Carles Structural Ratios · 500 Base / 260 Heart / 210 Top',
    sourceUrl: 'https://shop.perfumersapprentice.com/Images/JeanCarles.pdf',
    difficulty: 'intermediate',
    kind: 'perfume',
    family: 'amber',
    targetConcentration: 'EDP',
    longevityHours: 14,
    sillageLevel: 'strong',
    description: {
      ru: 'Учебная шипровая архитектура по методике Жана Карля: мощная база (~50%: мох, лабданум, пачули, бензоин, мускус), розовое сердце (~26%) и цитрусовый верх (~21%).',
      en: 'Jean Carles’ classic teaching architecture: 50% tenacious chypre-amber base, 26% rose-ionone modifier heart, and 21% sparkling citrus top.',
      it: 'Architettura didattica chypre: 50% base tenace, 26% cuore di rosa e 21% testa agrumata.',
      es: 'Arquitectura didáctica chipre: 50% base tenaz, 26% corazón de rosa y 21% salida cítrica.',
      de: 'Klassische Chypre-Lehrformel: ~50% Basis, 26% Herz-Modifikatoren, 21% Kopfnote.',
    },
    studyTip: {
      ru: 'Попробуйте сначала смешать только Базу (первые 5 строк) и понюхать на блоттере — так учил Жан Карль понимать фундамент аромата.',
      en: 'Mix the Base section separately first and evaluate on a blotter, exactly as Jean Carles taught.',
      it: 'Prova prima a miscelare solo la Base per capire le fondamenta del chypre.',
      es: 'Prueba mezclar primero solo la Base para comprender la estructura chipre.',
      de: 'Mische zuerst nur die Basis-Komponenten separat zum Studium auf dem Duftstreifen.',
    },
    profile: { ...EMPTY_PROFILE, woody: 32, amber: 26, floral: 24, citrus: 18 },
    components: [
      {
        name: 'Evernyl / Дубовый мох (10%)',
        aliases: ['evernyl', 'veramoss', 'oakmoss', 'мох'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 10,
        partsPerThousand: 180,
        costPerGram: 55,
        note: {
          ru: 'Шипровый мшистый скелет',
          en: 'Core chypre mossy skeleton',
          it: 'Scheletro muschiato chypre',
          es: 'Esqueleto musgoso chipre',
          de: 'Moosiges Chypre-Gerüst',
        },
      },
      {
        name: 'Бергамот Калабрия FCF',
        aliases: ['бергамот', 'bergamot'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 150,
        costPerGram: 115,
        note: {
          ru: 'Свежий контраст к тёплому мху',
          en: 'Sparkling citrus top contrast',
          it: 'Contrasto agrumato iniziale',
          es: 'Contraste cítrico brillante',
          de: 'Strahlender Zitrus-Kontrast',
        },
      },
      {
        name: 'Лабданум резиноид (50% в DPG)',
        aliases: ['лабданум', 'labdanum', 'cistus'],
        tier: 'base',
        family: 'amber',
        dilutionPercent: 50,
        partsPerThousand: 120,
        costPerGram: 85,
        note: {
          ru: 'Смолистая амбровая глубина',
          en: 'Resinous amber depth & tenacity',
          it: 'Profondità resinosa ambrata',
          es: 'Profundidad resinosa ambarina',
          de: 'Harzige Amber-Tiefe',
        },
      },
      {
        name: 'Роза база / Абсолют (10%)',
        aliases: ['роза', 'rose', 'phenylethyl'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 10,
        partsPerThousand: 120,
        costPerGram: 140,
        note: {
          ru: 'Цветочное сердце шипра',
          en: 'Rich rosy heart modifier',
          it: 'Cuore fiorito di rosa',
          es: 'Corazón floral de rosa',
          de: 'Florales Rosenherz',
        },
      },
      {
        name: 'Пачули (Индонезия) ЭМ',
        aliases: ['пачули', 'patchouli'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 80,
        costPerGram: 95,
        note: {
          ru: 'Древесный мост между мхом и смолами',
          en: 'Woody earthiness bridging moss & resins',
          it: 'Ponte legnoso terroso',
          es: 'Puente amaderado terroso',
          de: 'Holzige Verbindung',
        },
      },
      {
        name: 'Citronellol + Geraniol (50/50)',
        aliases: ['citronellol', 'geraniol', 'цитронеллол', 'гераниол'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 80,
        costPerGram: 42,
        note: {
          ru: 'Усилитель и свежесть розового аккорда',
          en: 'Fresh rosy lift and projection',
          it: 'Slancio fresco di rosa',
          es: 'Proyección fresca de rosa',
          de: 'Frischer Rosen-Booster',
        },
      },
      {
        name: 'Бензоин Сиам (50% в DPG)',
        aliases: ['бензоин', 'benzoin', 'vanillin'],
        tier: 'base',
        family: 'amber',
        dilutionPercent: 50,
        partsPerThousand: 60,
        costPerGram: 78,
        note: {
          ru: 'Сладкий бальзамический якорь',
          en: 'Sweet balsamic amber anchor',
          it: 'Ancora balsamica dolce',
          es: 'Ancla balsámica dulce',
          de: 'Süß-balsamischer Anker',
        },
      },
      {
        name: 'Methyl Ionone Gamma (или Iso E Super)',
        aliases: ['methyl ionone', 'iso e super'],
        tier: 'heart',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 60,
        costPerGram: 44,
        note: {
          ru: 'Бархатный переход к базе',
          en: 'Velvety woody-floral transition',
          it: 'Transizione vellutata',
          es: 'Transición aterciopelada',
          de: 'Samtiger Übergang',
        },
      },
      {
        name: 'Галаксолид / Ethylene Brassylate',
        aliases: ['галаксолид', 'galaxolide', 'musk', 'ethylene brassylate'],
        tier: 'base',
        family: 'musk',
        dilutionPercent: 50,
        partsPerThousand: 50,
        costPerGram: 35,
        note: {
          ru: 'Мягкий сглаживающий мускус',
          en: 'Soft background musk',
          it: 'Muschio di fondo morbido',
          es: 'Almizcle suave de fondo',
          de: 'Weicher Hintergrund-Moschus',
        },
      },
      {
        name: 'Апельсин сладкий ЭМ',
        aliases: ['апельсин', 'orange'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 60,
        costPerGram: 28,
        note: {
          ru: 'Тёплая фруктовая верхушка',
          en: 'Juicy warm citrus lift',
          it: 'Tocco agrumato succoso',
          es: 'Salida frutal cálida',
          de: 'Saftige Zitrus-Ergänzung',
        },
      },
    ],
  },
  {
    id: 'sf-jean-carles-fougere',
    title: {
      ru: 'Скелет классического Фужера (учебник Жана Карля)',
      en: 'Classic Fougère Skeleton (Jean Carles Method)',
      it: 'Scheletro Fougère Classico (Jean Carles)',
      es: 'Esqueleto Fougère Clásico (Jean Carles)',
      de: 'Klassisches Fougère-Gerüst (Jean Carles)',
    },
    source: 'Jean Carles',
    sourceDetail: 'Jean Carles — Top / Modifier / Base Lesson',
    sourceUrl: 'https://shop.perfumersapprentice.com/Images/JeanCarles.pdf',
    difficulty: 'beginner',
    kind: 'accord',
    family: 'green',
    targetConcentration: 'EDT',
    longevityHours: 10,
    sillageLevel: 'moderate',
    description: {
      ru: 'Учебный контраст Жана Карля: чем Фужер отличается от Шипра. База (мох + кумарин + ветивер + сандал), модификатор (герань + шалфей + жасмин) и обильный верх из лаванды и бергамота.',
      en: 'Jean Carles’ classic comparison lesson contrasting Fougère against Chypre via Lavender + Bergamot + Geranium + Coumarin + Vetiver + Moss.',
      it: 'Lezione classica di Jean Carles sul confronto tra struttura Fougère e Chypre.',
      es: 'Lección clásica de Jean Carles que contrasta la estructura Fougère frente al Chipre.',
      de: 'Jean Carles’ klassischer Vergleich zwischen Fougère- und Chypre-Struktur.',
    },
    studyTip: {
      ru: 'Сначала испытайте на блоттере трио «Лаванда : Кумарин : Дубовый мох» в равных долях — это минимальный скелет любого фужера.',
      en: 'First blotter-test Lavender + Coumarin + Oakmoss alone to hear the irreducible 3-part Fougère core.',
      it: 'Testa prima su mouillette il trio Lavanda + Cumarina + Muschio di Quercia.',
      es: 'Prueba primero en tira el trío Lavanda + Cumarina + Musgo de Roble.',
      de: 'Zuerst das Trio Lavendel + Cumarin + Eichenmoos separat testen.',
    },
    profile: { ...EMPTY_PROFILE, green: 38, woody: 26, citrus: 18, gourmand: 18 },
    components: [
      {
        name: 'Лаванда (Франция) ЭМ',
        aliases: ['лаванда', 'lavender'],
        tier: 'top',
        family: 'green',
        dilutionPercent: 100,
        partsPerThousand: 240,
        costPerGram: 75,
        note: {
          ru: 'Свежий травяной старт фужера',
          en: 'Signature herbal lavender top',
          it: 'Apertura erbacea alla lavanda',
          es: 'Salida herbácea de lavanda',
          de: 'Charakteristische Lavendel-Kopfnote',
        },
      },
      {
        name: 'Бергамот Калабрия FCF',
        aliases: ['бергамот', 'bergamot'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 170,
        costPerGram: 115,
        note: {
          ru: 'Цитрусовая лёгкость верха',
          en: 'Citrus top lightness',
          it: 'Leggerezza agrumata iniziale',
          es: 'Ligereza cítrica de salida',
          de: 'Leichte Zitrus-Kopfnote',
        },
      },
      {
        name: 'Coumarin (10% в DPG)',
        aliases: ['coumarin', 'кумарин'],
        tier: 'base',
        family: 'gourmand',
        dilutionPercent: 10,
        partsPerThousand: 160,
        costPerGram: 42,
        note: {
          ru: 'Сладкое сено и теплота тонка',
          en: 'Sweet hay & tonka warmth',
          it: 'Fieno dolce e fava tonka',
          es: 'Heno dulce y haba tonka',
          de: 'Süßes Heu & Tonka-Wärme',
        },
      },
      {
        name: 'Evernyl / Дубовый мох (10%)',
        aliases: ['evernyl', 'veramoss', 'oakmoss', 'мох'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 10,
        partsPerThousand: 140,
        costPerGram: 55,
        note: {
          ru: 'Лесная мшистая опора',
          en: 'Forest moss anchor',
          it: 'Ancora di muschio boschivo',
          es: 'Ancla de musgo de bosque',
          de: 'Waldmoos-Verankerung',
        },
      },
      {
        name: 'Герань Египет ЭМ',
        aliases: ['герань', 'geranium'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 110,
        costPerGram: 120,
        note: {
          ru: 'Цветочно-зелёный модификатор сердца',
          en: 'Floral-green heart modifier',
          it: 'Modificatore floreale-verde',
          es: 'Modificador floral-verde',
          de: 'Blumig-grüner Herz-Modifikator',
        },
      },
      {
        name: 'Ветивер Гаити ЭМ',
        aliases: ['ветивер', 'vetiver'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 100,
        costPerGram: 135,
        note: {
          ru: 'Сухая древесно-корневая база',
          en: 'Dry earthy root tenacity',
          it: 'Tenacia terrosa di radici',
          es: 'Tenacidad seca de raíces',
          de: 'Trockene Vetiver-Tiefe',
        },
      },
      {
        name: 'Шалфей мускатный ЭМ',
        aliases: ['шалфей', 'clary sage'],
        tier: 'heart',
        family: 'green',
        dilutionPercent: 100,
        partsPerThousand: 80,
        costPerGram: 95,
        note: {
          ru: 'Ароматически-амбровая трава',
          en: 'Ambergris-herbal clary sage lift',
          it: 'Nota erbacea ambrata di salvia',
          es: 'Nota herbácea ambarina de salvia',
          de: 'Kräuterig-ambriger Muskatellersalbei',
        },
      },
    ],
  },

  // =========================================================================
  // MANUFACTURER STARTING FORMULAS (Givaudan / Firmenich / IFF / Symrise)
  // =========================================================================
  {
    id: 'sf-mfr-hedione-isoe-skeleton',
    title: {
      ru: 'Современный каркас Hedione + Iso E + Ambrofix (Firmenich / Givaudan)',
      en: 'Modern Fine Fragrance Skeleton (Hedione + Iso E + Ambrofix)',
      it: 'Scheletro Moderno (Hedione + Iso E + Ambrofix)',
      es: 'Esqueleto Moderno (Hedione + Iso E + Ambrofix)',
      de: 'Modernes Feinparfüm-Gerüst (Hedione + Iso E + Ambrofix)',
    },
    source: 'Givaudan / IFF',
    sourceDetail: 'Givaudan / Firmenich / IFF Demonstration Pattern',
    sourceUrl: 'https://www.givaudan.com/fragrance-beauty/fine-fragrance',
    difficulty: 'beginner',
    kind: 'accord',
    family: 'woody',
    targetConcentration: 'EDP',
    longevityHours: 14,
    sillageLevel: 'strong',
    description: {
      ru: 'Стартовый промышленный «скелет» современной люксовой и нишевой парфюмерии на молекулах-гигантах: Hedione, Iso E Super, Galaxolide, Ambrettolide и Ambrofix (Ambroxan) с мягким бергамотом.',
      en: 'Industry-standard modern fine-fragrance skeleton built around diffusive powerhouses: Hedione, Iso E Super, Galaxolide, Ambrettolide, and Ambrofix / Ambroxan.',
      it: 'Scheletro industriale moderno basato su Hedione, Iso E Super, Galaxolide e Ambrofix.',
      es: 'Esqueleto industrial moderno basado en Hedione, Iso E Super, Galaxolide y Ambrofix.',
      de: 'Industrie-Standardgerüst aus Hedione, Iso E Super, Galaxolide, Ambrettolid und Ambrofix.',
    },
    studyTip: {
      ru: 'Этот каркас даёт 60–80% объёма и стойкости современного аромата. Попробуйте добавить поверх него всего 5–10% любой ноты (кожа, кофе, роза, кедр) — вы сразу получите полноценный парфюм.',
      en: 'This canvas provides 60–80% of modern projection; drop just 5–10% of any focal accord (rose, leather, cedar, fruit) on top.',
      it: 'Aggiungi solo il 5–10% di una nota focale sopra questa base per creare un profumo completo.',
      es: 'Añade solo un 5–10% de cualquier nota focal sobre esta base para crear un perfume completo.',
      de: 'Bereits 5–10% eines Fokus-Akkords auf diesem Gerüst ergeben ein fertiges Parfüm.',
    },
    profile: { ...EMPTY_PROFILE, woody: 32, floral: 28, musk: 24, amber: 10, citrus: 6 },
    components: [
      {
        name: 'Hedione (Firmenich)',
        aliases: ['hedione', 'гедион'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 290,
        costPerGram: 38,
        note: {
          ru: 'Кристальная диффузия и воздух',
          en: 'Dewy floral diffusion & air',
          it: 'Diffusione floreale trasparente',
          es: 'Difusión floral transparente',
          de: 'Transparente Blüten-Diffusion',
        },
      },
      {
        name: 'Iso E Super (IFF)',
        aliases: ['iso e super'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 270,
        costPerGram: 32,
        note: {
          ru: 'Бархатный шлейф «второй кожи»',
          en: 'Velvety second-skin woody halo',
          it: 'Alone legnoso effetto seconda pelle',
          es: 'Halo amaderado de segunda piel',
          de: 'Samtiger Second-Skin-Effekt',
        },
      },
      {
        name: 'Галаксолид (50% в IPM)',
        aliases: ['галаксолид', 'galaxolide'],
        tier: 'base',
        family: 'musk',
        dilutionPercent: 50,
        partsPerThousand: 200,
        costPerGram: 35,
        note: {
          ru: 'Мягкая мускусная подушка',
          en: 'Soft rounding musk cushion',
          it: 'Cuscino muschiato morbido',
          es: 'Colchón almizclado suave',
          de: 'Weiches Moschus-Kissen',
        },
      },
      {
        name: 'Linalool + Bergamot FCF (50/50)',
        aliases: ['linalool', 'bergamot', 'бергамот', 'линалоол'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 110,
        costPerGram: 70,
        note: {
          ru: 'Свежее сияние старта',
          en: 'Crisp radiant opening',
          it: 'Apertura fresca luminosa',
          es: 'Salida fresca radiante',
          de: 'Strahlender frischer Auftakt',
        },
      },
      {
        name: 'Ambrettolide (IFF)',
        aliases: ['ambrettolide', 'амбреттолид'],
        tier: 'base',
        family: 'musk',
        dilutionPercent: 100,
        partsPerThousand: 70,
        costPerGram: 95,
        note: {
          ru: 'Долгоживущий шёлковый макроциклический мускус',
          en: 'Ultra-tenacious silky macrocyclic musk',
          it: 'Muschio macrociclico setoso',
          es: 'Almizcle macrocíclico sedoso',
          de: 'Seidiger makrozyklischer Moschus',
        },
      },
      {
        name: 'Ambrofix / Амброксан (10% в этаноле)',
        aliases: ['ambrofix', 'амброксан', 'ambroxan'],
        tier: 'base',
        family: 'amber',
        dilutionPercent: 10,
        partsPerThousand: 60,
        costPerGram: 70,
        note: {
          ru: 'Тёплая амброво-минеральная тяга',
          en: 'Warm mineral ambergris pull',
          it: 'Trazione minerale ambrata',
          es: 'Estela mineral ambarina',
          de: 'Warmer mineralischer Amber-Zug',
        },
      },
    ],
  },
  {
    id: 'sf-clean-aldehydic-musk',
    title: {
      ru: 'Мускус и Альдегиды «Чистое бельё» (профиль Givaudan / IFF)',
      en: 'Clean Aldehydic Musk (Fresh Linen Starting Formula)',
      it: 'Muschio Aldeidico Pulito',
      es: 'Almizcle Aldehídico Limpio',
      de: 'Sauberer Aldehyd-Moschus',
    },
    source: 'Givaudan / IFF',
    sourceDetail: 'Manufacturer Starting Formula Pattern · Clean Linen',
    sourceUrl: 'https://www.givaudan.com/fragrance-beauty/fine-fragrance',
    difficulty: 'beginner',
    kind: 'perfume',
    family: 'musk',
    targetConcentration: 'EDP',
    longevityHours: 11,
    sillageLevel: 'moderate',
    description: {
      ru: 'Образец стартовой формулы чистоты на базе производителей сырья: белые альдегиды C-12 в 1% растворе, прозрачный Hedione и каскад чистых мускусов.',
      en: 'Clean-laundry starting formula pattern: trace 1% Aldehyde C-12 MNA, airy Hedione, and layered clean musks.',
      it: 'Formula base effetto bucato pulito con aldeide C-12 all’1% e muschi moderni.',
      es: 'Fórmula base efecto ropa limpia con aldehído C-12 al 1% y almizcles modernos.',
      de: 'Saubere Wäsche-Basisformel mit Aldehyd C-12 (1%) und modernen Moschusnoten.',
    },
    studyTip: {
      ru: 'Альдегид C-12 MNA берите строго в 1% разведении — в чистом виде он полностью перебьёт весь мускус.',
      en: 'Always dose Aldehyde C-12 MNA at 1% dilution; neat aldehydes immediately overwhelm delicate musks.',
      it: 'Usa sempre Aldeide C-12 MNA diluita all’1%.',
      es: 'Usa siempre Aldehído C-12 MNA diluido al 1%.',
      de: 'Aldehyd C-12 MNA unbedingt auf 1% vorverdünnen.',
    },
    profile: { ...EMPTY_PROFILE, musk: 45, floral: 25, aquatic: 15, woody: 15 },
    components: [
      {
        name: 'Галаксолид (50% в IPM)',
        aliases: ['галаксолид', 'galaxolide'],
        tier: 'base',
        family: 'musk',
        dilutionPercent: 50,
        partsPerThousand: 320,
        costPerGram: 35,
        note: {
          ru: 'Округлый мыльно-белый мускус',
          en: 'Soft soapy-clean musk',
          it: 'Muschio pulito e saponoso',
          es: 'Almizcle limpio y jabonoso',
          de: 'Sauberer Seifenmoschus',
        },
      },
      {
        name: 'Hedione',
        aliases: ['hedione', 'гедион'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 220,
        costPerGram: 38,
        note: {
          ru: 'Воздушная прозрачность',
          en: 'Fresh floral transparency',
          it: 'Trasparenza floreale fresca',
          es: 'Transparencia floral fresca',
          de: 'Luftige Transparenz',
        },
      },
      {
        name: 'Ambrettolide (или Habanolide)',
        aliases: ['ambrettolide', 'habanolide', 'амбреттолид', 'габанолид'],
        tier: 'base',
        family: 'musk',
        dilutionPercent: 100,
        partsPerThousand: 170,
        costPerGram: 95,
        note: {
          ru: 'Шёлковый мускус с тонкой чистотой',
          en: 'Silky laundry-fresh musk',
          it: 'Muschio setoso di alta tenuta',
          es: 'Almizcle sedoso de alta tenacidad',
          de: 'Seidiger Langzeit-Moschus',
        },
      },
      {
        name: 'Iso E Super (IFF)',
        aliases: ['iso e super'],
        tier: 'heart',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 140,
        costPerGram: 32,
        note: {
          ru: 'Чистый древесный каркас',
          en: 'Clean cedar-wood lift',
          it: 'Struttura legnosa pulita',
          es: 'Soporte amaderado limpio',
          de: 'Sauberes Holzgerüst',
        },
      },
      {
        name: 'Бергамот Калабрия FCF',
        aliases: ['бергамот', 'bergamot'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 90,
        costPerGram: 115,
        note: {
          ru: 'Чистый утренний старт',
          en: 'Crisp morning citrus lift',
          it: 'Apertura fresca mattutina',
          es: 'Salida cítrica limpia',
          de: 'Frischer Auftakt',
        },
      },
      {
        name: 'Aldehyde C-12 MNA (1% в этаноле)',
        aliases: ['aldehyde c-12', 'альдегид с-12', 'c-12 mna'],
        tier: 'top',
        family: 'aquatic',
        dilutionPercent: 1,
        partsPerThousand: 60,
        costPerGram: 35,
        note: {
          ru: 'Ощущение свежевыглаженного белья',
          en: 'Freshly ironed linen ozone spark',
          it: 'Effetto bucato appena stirato',
          es: 'Sensación de lino recién planchado',
          de: 'Frisch gebügelte Wäsche-Note',
        },
      },
    ],
  },
  {
    id: 'sf-spiced-rose-amberwood',
    title: {
      ru: 'Пряная роза и амбродерево (профиль Symrise / Givaudan)',
      en: 'Spiced Rose & Amberwood (Manufacturer Niche Demo)',
      it: 'Rosa Speziata e Legno Ambrato',
      es: 'Rosa Especiada y Madera Ambarada',
      de: 'Würzige Rose & Amberholz',
    },
    source: 'Givaudan / IFF',
    sourceDetail: 'Manufacturer Niche Pattern · Rose-Pepper-Amberwood',
    sourceUrl: 'https://www.givaudan.com/fragrance-beauty/fine-fragrance',
    difficulty: 'intermediate',
    kind: 'perfume',
    family: 'spicy',
    targetConcentration: 'EDP',
    longevityHours: 16,
    sillageLevel: 'strong',
    description: {
      ru: 'Популярная современная нишевая конструкция на базе суперамбр и розы: PEA + Цитронеллол + Дамаскон, розовый перец, пачули и высокодиффузный амброво-древесный шлейф.',
      en: 'Modern niche pattern pairing spiced rosy florals (PEA, Citronellol, Damascone, Pink Pepper) with Patchouli and radiant Amberwood.',
      it: 'Struttura moderna di nicchia: rosa speziata, pepe rosa, patchouli e legni ambrati.',
      es: 'Estructura nicho moderna: rosa especiada, pimienta rosa, pachulí y maderas ambaradas.',
      de: 'Moderne Nischen-Architektur: würzige Rose, rosa Pfeffer, Patchouli und Amberhölzer.',
    },
    studyTip: {
      ru: 'Суперамбра (Amberwood / Ambrocenide 10%) очень громкая — сравните 10 частей и 30 частей на блоттерах, чтобы не забить розу.',
      en: 'Super-ambers are intensely diffusive; test 1% vs 3% of the 10% dilution so the rose heart remains luminous.',
      it: 'Le super-ambre sono molto potenti: dosa con cautela per non coprire la rosa.',
      es: 'Las super-ámbar son muy potentes: dosifica con cuidado para respetar la rosa.',
      de: 'Super-Amber sparsam dosieren, damit die Rose nicht überdeckt wird.',
    },
    profile: { ...EMPTY_PROFILE, floral: 35, amber: 25, woody: 22, spicy: 18 },
    components: [
      {
        name: 'Phenylethyl Alcohol (PEA)',
        aliases: ['phenylethyl alcohol', 'pea', 'фенилэтиловый спирт'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 240,
        costPerGram: 28,
        note: {
          ru: 'Бархатное тело розы',
          en: 'Velvety rose body',
          it: 'Corpo vellutato di rosa',
          es: 'Cuerpo aterciopelado de rosa',
          de: 'Samtiger Rosenkörper',
        },
      },
      {
        name: 'Iso E Super (IFF)',
        aliases: ['iso e super'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 220,
        costPerGram: 32,
        note: {
          ru: 'Шлейфовый древесный объём',
          en: 'Radiant woody volume',
          it: 'Volume legnoso in scia',
          es: 'Volumen amaderado en estela',
          de: 'Strahlendes Holzvolumen',
        },
      },
      {
        name: 'Citronellol',
        aliases: ['citronellol', 'цитронеллол'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 170,
        costPerGram: 38,
        note: {
          ru: 'Свежие лепестки розы',
          en: 'Crisp rosy petals',
          it: 'Petali freschi di rosa',
          es: 'Pétalos frescos de rosa',
          de: 'Frische Rosenblätter',
        },
      },
      {
        name: 'Пачули (Индонезия) ЭМ',
        aliases: ['пачули', 'patchouli'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 120,
        costPerGram: 95,
        note: {
          ru: 'Тёмная восточная опора',
          en: 'Dark earthy anchor',
          it: 'Ancora scura e profonda',
          es: 'Ancla oscura y terrosa',
          de: 'Dunkle Patchouli-Basis',
        },
      },
      {
        name: 'Розовый перец CO2-экстракт',
        aliases: ['розовый перец', 'pink pepper'],
        tier: 'top',
        family: 'spicy',
        dilutionPercent: 100,
        partsPerThousand: 90,
        costPerGram: 165,
        note: {
          ru: 'Пряная верхушка',
          en: 'Spicy vibrant opening',
          it: 'Apertura speziata vibrante',
          es: 'Salida especiada vibrante',
          de: 'Würziger Auftakt',
        },
      },
      {
        name: 'Амброксан (10% в этаноле)',
        aliases: ['амброксан', 'ambroxan'],
        tier: 'base',
        family: 'amber',
        dilutionPercent: 10,
        partsPerThousand: 80,
        costPerGram: 70,
        note: {
          ru: 'Чистый минеральный блеск',
          en: 'Clean mineral amber sheen',
          it: 'Lucentezza ambrata minerale',
          es: 'Brillo ambarino mineral',
          de: 'Mineralischer Amber-Glanz',
        },
      },
      {
        name: 'Ambrocenide / Amberwood (10% в DPG)',
        aliases: ['ambrocenide', 'amberwood', 'amber xtreme', 'амброценид'],
        tier: 'base',
        family: 'amber',
        dilutionPercent: 10,
        partsPerThousand: 50,
        costPerGram: 110,
        note: {
          ru: 'Мощный современный амбродеревянный буст',
          en: 'Radiant modern amberwood boost',
          it: 'Spinta legnosa-ambrata moderna',
          es: 'Impulso ambarado-amaderado moderno',
          de: 'Moderner Amberholz-Booster',
        },
      },
      {
        name: 'Alpha Damascone (10% в DPG)',
        aliases: ['damascone', 'дамаскон'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 10,
        partsPerThousand: 30,
        costPerGram: 90,
        note: {
          ru: 'Густой рубиновый тон розы',
          en: 'Deep jammy ruby-rose nuance',
          it: 'Sfumatura di rosa intensa',
          es: 'Matiz profundo de rosa confitada',
          de: 'Tiefe Rubinen-Rosennote',
        },
      },
    ],
  },

  // =========================================================================
  // BASENOTES / r/DIYFRAGRANCE
  // =========================================================================
  {
    id: 'sf-grojsman-student',
    title: {
      ru: 'Аккорд Гройсман (1:1:1:1, учебный)',
      en: 'Grojsman Accord (1:1:1:1 Student)',
      it: 'Accordo Grojsman (1:1:1:1 Base)',
      es: 'Acorde Grojsman (1:1:1:1 Base)',
      de: 'Grojsman-Akkord (1:1:1:1 Basis)',
    },
    source: 'Basenotes / Reddit',
    sourceDetail: 'Basenotes / r/DIYfragrance · Sophia Grojsman Canvas',
    sourceUrl: 'https://www.reddit.com/r/DIYfragrance/',
    difficulty: 'beginner',
    kind: 'accord',
    family: 'musk',
    targetConcentration: 'EDP',
    longevityHours: 10,
    sillageLevel: 'moderate',
    description: {
      ru: 'Знаменитый четырёхкомпонентный «обволакивающий» каркас Софии Гройсман (также известен как «Hug Me»). Создаёт мягкий косметически-цветочный шлейф и служит идеальным фоном для розы, персика или ванили.',
      en: 'Sophia Grojsman’s famous 4-material “Hug Me” structural canvas. Builds a radiant, cosmetic, velvety-floral aura ideal for rose, peach, or amber additions.',
      it: 'Il celebre schema a 4 materiali di Sophia Grojsman (“Hug Me”). Crea un’aura radiosa e vellutata ideale per rosa o pesca.',
      es: 'El famoso lienzo estructural de 4 materiales de Sophia Grojsman (“Hug Me”). Aporta un aura radiante y aterciopelada ideal para rosa o melocotón.',
      de: 'Sophia Grojsmans berühmtes 4-Komponenten-Gerüst („Hug Me“). Schafft eine strahlende, samtig-pudrige Basis für florale und fruchtige Themen.',
    },
    studyTip: {
      ru: 'Сначала смешайте равные доли (по 2.5 г для партии 10 г), затем попробуйте сдвигать Galaxolide вверх, как в классическом Trésor.',
      en: 'Blend equal parts first (2.5 g each for a 10 g trial), then experiment by raising Galaxolide for a classic Trésor-like softness.',
      it: 'Miscela prima in parti uguali, poi prova ad aumentare Galaxolide per maggiore morbidezza.',
      es: 'Mezcla primero a partes iguales y luego prueba subir Galaxolide para mayor suavidad.',
      de: 'Zuerst zu gleichen Teilen mischen, danach Galaxolide für weichere Rundung erhöhen.',
    },
    profile: { ...EMPTY_PROFILE, musk: 45, floral: 35, woody: 20 },
    components: [
      {
        name: 'Galaxolide (50% в IPM)',
        aliases: ['galaxolide', 'галаксолид'],
        tier: 'base',
        family: 'musk',
        dilutionPercent: 50,
        partsPerThousand: 250,
        costPerGram: 35,
        note: {
          ru: 'Чистый мускусный каркас и фиксатор',
          en: 'Clean sweet musk backbone & fixative',
          it: 'Struttura muschiata pulita e fissativo',
          es: 'Base almizclada limpia y fijador',
          de: 'Sauberes Moschus-Rückgrat & Fixateur',
        },
      },
      {
        name: 'Iso E Super (IFF)',
        aliases: ['iso e super', 'timbersilk'],
        tier: 'heart',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 250,
        costPerGram: 32,
        note: {
          ru: 'Бархатный древесный объём и диффузия',
          en: 'Velvety woody radiance and lift',
          it: 'Diffusione legnosa vellutata',
          es: 'Radiación amaderada aterciopelada',
          de: 'Samtiges Holzvolumen und Projektion',
        },
      },
      {
        name: 'Methyl Ionone Gamma (Iralia)',
        aliases: ['methyl ionone', 'irone', 'метилион', 'иралия'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 250,
        costPerGram: 44,
        note: {
          ru: 'Пудрово-фиалковый ирисовый акцент',
          en: 'Powdery violet-orris cosmetic nuance',
          it: 'Sfumatura cipriata violetta-iris',
          es: 'Matiz empolvado violeta-iris',
          de: 'Pudrige Veilchen-Iris-Facette',
        },
      },
      {
        name: 'Hedione (Methyl Dihydrojasmonate)',
        aliases: ['hedione', 'гедион'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 250,
        costPerGram: 38,
        note: {
          ru: 'Прозрачный жасминовый воздух и сияние',
          en: 'Transparent jasmine air and spatial lift',
          it: 'Luce floreale trasparente al gelsomino',
          es: 'Luz floral transparente de jazmín',
          de: 'Transparente Jasmin-Leichtigkeit',
        },
      },
    ],
  },
  {
    id: 'sf-minimalist-molecular',
    title: {
      ru: 'Молекулярный скин-аромат (Стартовый набор 6 комп.)',
      en: 'Minimalist Skin Scent (6-Material Starter Kit)',
      it: 'Skin Scent Molecolare (Kit 6 Materiali)',
      es: 'Aroma de Piel Molecular (Kit 6 Materiales)',
      de: 'Molekularer Skin-Scent (6-Stoff-Basis)',
    },
    source: 'Basenotes / Reddit',
    sourceDetail: 'r/DIYfragrance Starter Kit Formula',
    sourceUrl: 'https://www.reddit.com/r/DIYfragrance/',
    difficulty: 'beginner',
    kind: 'perfume',
    family: 'woody',
    targetConcentration: 'EDP',
    longevityHours: 9,
    sillageLevel: 'moderate',
    description: {
      ru: 'Современный носибельный унисекс-аромат из 6 базовых компонентов стартового набора: искристый бергамот, розовый перец, Hedione, бархатный Iso E Super, Амброксан и Galaxolide.',
      en: 'Modern wearable unisex composition built from 6 essential starter-kit materials: Bergamot FCF, Pink Pepper, Hedione, Iso E Super, Ambroxan, and Galaxolide.',
      it: 'Fragranza moderna unisex da 6 materiali essenziali di base.',
      es: 'Composición unisex moderna creada con 6 materiales básicos de iniciación.',
      de: 'Moderner Unisex-Duft aus 6 grundlegenden Starter-Rohstoffen.',
    },
    studyTip: {
      ru: 'Компоненты пересекаются с базовым складом студии — можно смешать сразу и проверить баланс верха и молекулярной базы.',
      en: 'Uses core studio stock materials for immediate blending practice.',
      it: 'Ottimo esercizio pratico con materiali facilmente reperibili.',
      es: 'Excelente ejercicio práctico con materias primas básicas de estudio.',
      de: 'Ideale erste Mischübung mit klassischen Basis-Rohstoffen.',
    },
    profile: { ...EMPTY_PROFILE, woody: 42, citrus: 20, amber: 18, musk: 12, spicy: 8 },
    components: [
      {
        name: 'Iso E Super (IFF)',
        aliases: ['iso e super'],
        tier: 'heart',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 360,
        costPerGram: 32,
        note: {
          ru: 'Кедрово-бархатный объём сердца и базы',
          en: 'Cedar-velvet core volume',
          it: 'Volume legnoso vellutato',
          es: 'Volumen amaderado aterciopelado',
          de: 'Samtiges Zedernholz-Volumen',
        },
      },
      {
        name: 'Бергамот Калабрия FCF',
        aliases: ['бергамот', 'bergamot'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 180,
        costPerGram: 115,
        note: {
          ru: 'Свежий цитрусовый старт',
          en: 'Bright citrus opening',
          it: 'Apertura agrumata brillante',
          es: 'Salida cítrica luminosa',
          de: 'Spritziger Zitrus-Auftakt',
        },
      },
      {
        name: 'Hedione (Methyl Dihydrojasmonate)',
        aliases: ['hedione', 'гедион'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 160,
        costPerGram: 38,
        note: {
          ru: 'Воздушная прозрачная связка',
          en: 'Airy transparent bridge',
          it: 'Ponte arioso e trasparente',
          es: 'Puente floral aéreo',
          de: 'Luftige florale Brücke',
        },
      },
      {
        name: 'Амброксан (10% в этаноле)',
        aliases: ['амброксан', 'ambroxan'],
        tier: 'base',
        family: 'amber',
        dilutionPercent: 10,
        partsPerThousand: 140,
        costPerGram: 70,
        note: {
          ru: 'Минерально-амбровый шлейф',
          en: 'Mineral ambergris trail',
          it: 'Scia minerale ambrata',
          es: 'Estela ambarina mineral',
          de: 'Mineralische Ambergris-Sillage',
        },
      },
      {
        name: 'Галаксолид (50% в IPM)',
        aliases: ['галаксолид', 'galaxolide'],
        tier: 'base',
        family: 'musk',
        dilutionPercent: 50,
        partsPerThousand: 110,
        costPerGram: 35,
        note: {
          ru: 'Мягкий мускус «чистой кожи»',
          en: 'Soft clean-skin musk',
          it: 'Muschio morbido effetto pelle',
          es: 'Almizcle suave de piel limpia',
          de: 'Weicher Hautmoschus',
        },
      },
      {
        name: 'Розовый перец CO2-экстракт',
        aliases: ['розовый перец', 'pink pepper'],
        tier: 'top',
        family: 'spicy',
        dilutionPercent: 100,
        partsPerThousand: 50,
        costPerGram: 165,
        note: {
          ru: 'Искристая пряная вспышка на старте',
          en: 'Sparkling spicy top lift',
          it: 'Scintilla speziata di testa',
          es: 'Chispa especiada de salida',
          de: 'Prickelnde pfeffrige Kopfnote',
        },
      },
    ],
  },
  {
    id: 'sf-fig-green-wood',
    title: {
      ru: 'Инжирный лист и сливочное дерево',
      en: 'Fig Leaf & Creamy Cedar Accord',
      it: 'Foglia di Fico e Cedro Cremoso',
      es: 'Hoja de Higo y Cedro Cremoso',
      de: 'Feigenblatt & Cremige Zeder',
    },
    source: 'Basenotes / Reddit',
    sourceDetail: 'Basenotes DIY · Modern Niche Fig Starter',
    sourceUrl: 'https://basenotes.com/community/',
    difficulty: 'intermediate',
    kind: 'perfume',
    family: 'green',
    targetConcentration: 'EDP',
    longevityHours: 9,
    sillageLevel: 'moderate',
    description: {
      ru: 'Популярный учебный нишевый профиль «зелёный инжир + кокосово-молочный лактон + сухой кедр». Показывает, как Stemone и Гамма-Ноналактон (C-18) вместе создают иллюзию живого плода.',
      en: 'Popular niche-style fig formula pairing leafy green Stemone and creamy Gamma Nonalactone (C-18) over dry Atlas Cedar and Iso E Super.',
      it: 'Formula di nicchia al fico: Stemone verde + C-18 cremoso su legno di cedro.',
      es: 'Fórmula de higo moderno: Stemone verde + lactona C-18 sobre cedro seco.',
      de: 'Moderner Feigen-Akkord aus grünem Stemone, cremigem C-18 und Zedernholz.',
    },
    studyTip: {
      ru: 'Stemone и Cis-3-Hexenol очень пронзительны — обязательно используйте их в 10% или 1% разведении.',
      en: 'Keep Stemone and Cis-3-Hexenol pre-diluted at 10% so the crushed-leaf snap stays natural.',
      it: 'Usa Stemone e Cis-3-Hexenol già diluiti al 10%.',
      es: 'Usa Stemone y Cis-3-Hexenol pre-diluidos al 10%.',
      de: 'Stemone und Cis-3-Hexenol immer 10%ig vorverdünnt verarbeiten.',
    },
    profile: { ...EMPTY_PROFILE, green: 35, woody: 35, citrus: 15, gourmand: 15 },
    components: [
      {
        name: 'Iso E Super (IFF)',
        aliases: ['iso e super'],
        tier: 'heart',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 280,
        costPerGram: 32,
        note: {
          ru: 'Воздушная древесная основа',
          en: 'Radiant woody body',
          it: 'Corpo legnoso radioso',
          es: 'Cuerpo amaderado radiante',
          de: 'Strahlender Holzkörper',
        },
      },
      {
        name: 'Кедр Атласский (или Вирджиния) ЭМ',
        aliases: ['кедр', 'cedar'],
        tier: 'base',
        family: 'woody',
        dilutionPercent: 100,
        partsPerThousand: 170,
        costPerGram: 52,
        note: {
          ru: 'Сухая кора инжирного дерева',
          en: 'Dry fig-tree bark woodiness',
          it: 'Legno secco di corteccia di fico',
          es: 'Madera seca de higuera',
          de: 'Trockenes Feigenbaum-Holz',
        },
      },
      {
        name: 'Бергамот Калабрия FCF',
        aliases: ['бергамот', 'bergamot'],
        tier: 'top',
        family: 'citrus',
        dilutionPercent: 100,
        partsPerThousand: 160,
        costPerGram: 115,
        note: {
          ru: 'Солнечный средиземноморский старт',
          en: 'Sunny Mediterranean lift',
          it: 'Apertura solare mediterranea',
          es: 'Salida solar mediterránea',
          de: 'Sonniger Mittelmeer-Auftakt',
        },
      },
      {
        name: 'Stemone (10% в DPG)',
        aliases: ['stemone', 'стемон'],
        tier: 'top',
        family: 'green',
        dilutionPercent: 10,
        partsPerThousand: 120,
        costPerGram: 48,
        note: {
          ru: 'Характерный млечный лист инжира',
          en: 'Signature green fig-leaf sap',
          it: 'Caratteristica foglia verde di fico',
          es: 'Nota verde característica de hoja de higo',
          de: 'Typisches grünes Feigenblatt',
        },
      },
      {
        name: 'Aldehyde C-18 / Gamma Nonalactone (10%)',
        aliases: ['c-18', 'nonalactone', 'ноналактон', 'альдегид с-18'],
        tier: 'heart',
        family: 'gourmand',
        dilutionPercent: 10,
        partsPerThousand: 100,
        costPerGram: 42,
        note: {
          ru: 'Сливочная кокосово-молочная мякоть',
          en: 'Creamy milky-coconut pulp',
          it: 'Polpa cremosa lattiginosa',
          es: 'Pulpa cremosa láctea',
          de: 'Cremiges Feigen-Fruchtfleisch',
        },
      },
      {
        name: 'Hedione',
        aliases: ['hedione', 'гедион'],
        tier: 'heart',
        family: 'floral',
        dilutionPercent: 100,
        partsPerThousand: 90,
        costPerGram: 38,
        note: {
          ru: 'Свежая диффузия зелени',
          en: 'Fresh green diffusion',
          it: 'Diffusione fresca',
          es: 'Difusión fresca',
          de: 'Frische Ausstrahlung',
        },
      },
      {
        name: 'Галаксолид (50% в IPM)',
        aliases: ['галаксолид', 'galaxolide'],
        tier: 'base',
        family: 'musk',
        dilutionPercent: 50,
        partsPerThousand: 60,
        costPerGram: 35,
        note: {
          ru: 'Мягкая кожаная база',
          en: 'Smooth skin-musk finish',
          it: 'Finale muschiato morbido',
          es: 'Fondo almizclado suave',
          de: 'Weicher Moschus-Ausklang',
        },
      },
      {
        name: 'Cis-3-Hexenol (10% в DPG)',
        aliases: ['cis-3-hexenol', 'цис-3-гексенол'],
        tier: 'top',
        family: 'green',
        dilutionPercent: 10,
        partsPerThousand: 20,
        costPerGram: 55,
        note: {
          ru: 'Сочный срез свежей травы',
          en: 'Crisp cut-leaf freshness',
          it: 'Freschezza di foglia spezzata',
          es: 'Frescor de hoja recién cortada',
          de: 'Schnittfrisches Grün',
        },
      },
    ],
  },
];

export const STARTER_FORMULAS: StarterFormulaSpec[] = [
  ...FRATERWORKS_PDF_FORMULAS,
  ...PARFCLUB_SKETCHES,
  ...CURATED_STARTER_FORMULAS,
  ...TGSC_DM1015272_FORMULAS,
];

function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

interface IndexedIngredient {
  ing: Ingredient;
  ingNorm: string;
  synNorms: string[];
  isPureDpgIng: boolean;
}

const INDEXED_INGREDIENTS_CACHE = new WeakMap<Ingredient[], IndexedIngredient[]>();

function getIndexedIngredients(ingredients: Ingredient[]): IndexedIngredient[] {
  const cached = INDEXED_INGREDIENTS_CACHE.get(ingredients);
  if (cached) return cached;

  const sorted = [...ingredients].sort((a, b) => {
    if (a.status === 'in_stock' && b.status !== 'in_stock') return -1;
    if (a.status !== 'in_stock' && b.status === 'in_stock') return 1;
    return 0;
  });

  const indexed: IndexedIngredient[] = sorted.map((ing) => {
    const ingNorm = normalizeToken(ing.name);
    const synNorms = (ing.synonyms || []).map((s) => normalizeToken(s)).filter(Boolean);
    const isPureDpgIng =
      ingNorm === 'dpg' ||
      ingNorm === 'dipg' ||
      ingNorm === 'дпг' ||
      ingNorm === 'dipropylene glycol' ||
      ingNorm === 'дипропиленгликоль' ||
      ((ing.tier === 'solvent' || !/\d+\s*%/.test(ing.name)) &&
        /\b(?:dipropylene\s+glycol|дипропиленгликоль|dipg|dpg|дпг)\b/i.test(ingNorm) &&
        !/в\s+(?:dpg|дпг)|in\s+(?:dpg|dipg)|%\s*(?:dpg|dipg|дпг)/i.test(ing.name));
    return { ing, ingNorm, synNorms, isPureDpgIng };
  });

  INDEXED_INGREDIENTS_CACHE.set(ingredients, indexed);
  return indexed;
}

export function matchStarterComponentToStock(
  spec: StarterFormulaComponentSpec,
  ingredients: Ingredient[]
): Ingredient | undefined {
  const indexed = getIndexedIngredients(ingredients);
  const isPureDpgSpec = /^(?:dipg|dpg|dipropylene\s+glycol)$/i.test(spec.name.trim());

  if (isPureDpgSpec) {
    for (const item of indexed) {
      if (item.isPureDpgIng) return item.ing;
    }
    return undefined;
  }

  const candidates = [spec.name, ...(spec.aliases || [])]
    .map((s) => normalizeToken(s))
    .filter((s) => s.length >= 3);

  for (const item of indexed) {
    const { ing, ingNorm, synNorms } = item;
    for (const c of candidates) {
      if (
        ingNorm === c ||
        ingNorm.includes(c) ||
        c.includes(ingNorm) ||
        synNorms.some((sn) => sn.includes(c) || c.includes(sn))
      ) {
        return ing;
      }
    }
  }
  return undefined;
}

export function buildScaledFormulaComponents(
  formula: StarterFormulaSpec,
  targetConcentrateGrams: number,
  includeSolvent: boolean,
  ingredients: Ingredient[],
  language: AppLanguage
): FormulaComponent[] {
  const totalParts = formula.components.reduce((sum, c) => sum + Math.max(0, c.partsPerThousand), 0) || 1000;
  const safeTarget = Math.max(0.5, Number(targetConcentrateGrams) || 10);

  const aromaticComponents: FormulaComponent[] = formula.components.map((spec) => {
    const matched = matchStarterComponentToStock(spec, ingredients);
    const weightGrams = Number(((spec.partsPerThousand / totalParts) * safeTarget).toFixed(3));
    const stockCostPerG =
      matched && matched.quantityGrams > 0
        ? Number((matched.priceTotal / matched.quantityGrams).toFixed(2))
        : spec.costPerGram;

    return {
      id: generateId('fc'),
      ingredientId: matched?.id,
      name: matched?.name || spec.name,
      tier: spec.tier,
      family: spec.family,
      dilutionPercent: matched ? matched.dilutionPercent : spec.dilutionPercent,
      weightGrams,
      costPerGram: stockCostPerG,
      note: spec.note[language],
    };
  });

  if (!includeSolvent) {
    return aromaticComponents;
  }

  const pureAromaticGrams = aromaticComponents.reduce(
    (sum, c) => sum + c.weightGrams * (Math.min(100, Math.max(0, c.dilutionPercent)) / 100),
    0
  );
  const aromaticMixtureGrams = aromaticComponents.reduce((sum, c) => sum + c.weightGrams, 0);
  const concDef = CONCENTRATION_TARGET_PERCENT[formula.targetConcentration] ?? CONCENTRATION_TARGET_PERCENT.EDP;
  const targetPct = concDef.defaultPct;

  if (pureAromaticGrams <= 0 || targetPct <= 0 || targetPct >= 100) {
    return aromaticComponents;
  }

  const requiredTotalMass = pureAromaticGrams / (targetPct / 100);
  const neededSolventWeight = Math.max(0, Number((requiredTotalMass - aromaticMixtureGrams).toFixed(2)));
  if (neededSolventWeight <= 0) {
    return aromaticComponents;
  }

  const ethanolIng = ingredients.find((i) => i.tier === 'solvent');
  const ethanolCost =
    ethanolIng && ethanolIng.quantityGrams > 0
      ? Number((ethanolIng.priceTotal / ethanolIng.quantityGrams).toFixed(2))
      : 3;

  const solventComp: FormulaComponent = {
    id: generateId('fc'),
    ingredientId: ethanolIng?.id,
    name:
      ethanolIng?.name ||
      tr(language, {
        ru: 'Этанол парфюмерный 96%',
        en: "Perfumer's Alcohol 96%",
        it: 'Alcol da Profumeria 96%',
        es: 'Alcohol de Perfumería 96%',
        de: 'Parfümerie-Ethanol 96%',
      }),
    tier: 'solvent',
    family: 'aquatic',
    dilutionPercent: 100,
    weightGrams: neededSolventWeight,
    costPerGram: ethanolCost,
    note: tr(language, {
      ru: `Авторасчёт под ${formula.targetConcentration} (${targetPct}%)`,
      en: `Auto-matched for ${formula.targetConcentration} (${targetPct}%)`,
      it: `Calcolato per ${formula.targetConcentration} (${targetPct}%)`,
      es: `Calculado para ${formula.targetConcentration} (${targetPct}%)`,
      de: `Berechnet für ${formula.targetConcentration} (${targetPct}%)`,
    }),
  };

  return [...aromaticComponents, solventComp];
}

export interface IngredientFormulaUsageHit {
  formula: StarterFormulaSpec;
  matchedComponentName: string;
  sharePercent: number;
  rankInFormula: number;
  totalComponents: number;
}

export interface ProjectFormulaUsageHit {
  project: PerfumeProject;
  matchedComponentName: string;
  sharePercent: number;
  weightGrams: number;
  rankInFormula: number;
  totalComponents: number;
}

const USAGE_BRAND_NOISE = new Set([
  'iff', 'firmenich', 'givaudan', 'symrise', 'bedoukian', 'pfw', 'takasago', 'robertet',
  'vigon', 'pcw', 'ventos', 'biolandes', 'synarome', 'albert', 'vieille', 'kao', 'kae',
  'parfclub', 'fraterworks', 'compendium', 'coeur', 'md', 'tt', 'hc', 'rco', 'fcf', 'lrg',
]);

const USAGE_FORM_NOISE = new Set([
  'eo', 'oil', 'abs', 'absolute', 'res', 'resinoid', 'tincture', 'extract', 'co2', 'natural',
  'nat', 'pure', 'crystals', 'crystal', 'dpg', 'dipg', 'ipm', 'tec', 'pg', 'bb', 'in', 'в',
  'эфирное', 'масло', 'абсолют', 'резиноид', 'натуральное', 'кристаллическое', 'вещество',
  'нота', 'сердца', 'база', 'верх', 'верхняя', 'базовая',
]);

const USAGE_REGION_NOISE = new Set([
  'calabria', 'calabrian', 'haiti', 'haitian', 'india', 'indian', 'java', 'madagascar',
  'spain', 'spanish', 'italy', 'italian', 'sicily', 'sicilian', 'france', 'french', 'grasse',
  'egypt', 'egyptian', 'paraguay', 'indonesia', 'indonesian', 'bulgaria', 'bulgarian',
  'comores', 'oman', 'somalia', 'ethiopia', 'morocco', 'tunisia', 'brazil', 'guatemala',
  'ceylon', 'bourbon', 'калабрия', 'гаити', 'индия', 'ява', 'мадагаскар', 'испания',
  'италия', 'сицилия', 'франция', 'грасс', 'египет', 'парагвай', 'индонезия', 'болгария',
]);

const RU_TO_EN_BOTANICAL_ALIASES: [RegExp, string[]][] = [
  [/османтус/i, ['osmanthus']],
  [/бергамот/i, ['bergamot']],
  [/жасмин\s+самбак/i, ['jasmine sambac']],
  [/жасмин/i, ['jasmine']],
  [/иланг/i, ['ylang ylang', 'ylang']],
  [/роза/i, ['rose']],
  [/лаванда/i, ['lavender']],
  [/сандал/i, ['sandalwood']],
  [/пачули/i, ['patchouli']],
  [/ветивер/i, ['vetiver']],
  [/кедр\s+атлас/i, ['cedarwood atlas', 'atlas cedar']],
  [/кедр\s+вирджин/i, ['cedarwood virginia', 'virginia cedar']],
  [/кедр/i, ['cedarwood', 'cedar']],
  [/ладан/i, ['frankincense', 'olibanum']],
  [/бензоин/i, ['benzoin']],
  [/лабданум/i, ['labdanum']],
  [/боб[ыа]?\s+тонка/i, ['tonka bean', 'tonka']],
  [/ванилин/i, ['vanillin']],
  [/ваниль/i, ['vanilla']],
  [/нероли/i, ['neroli']],
  [/петитгрейн/i, ['petitgrain']],
  [/кардамон/i, ['cardamom']],
  [/имбирь/i, ['ginger']],
  [/розов(?:ый|ого)\s+перец/i, ['pink pepper']],
  [/ч[её]рн(?:ый|ого)\s+перец/i, ['black pepper']],
  [/шафран/i, ['saffron']],
  [/дубов(?:ый|ого)\s+мох/i, ['oakmoss']],
  [/лимон/i, ['lemon']],
  [/апельсин/i, ['orange', 'sweet orange']],
  [/мандарин/i, ['mandarin']],
  [/грейпфрут/i, ['grapefruit']],
  [/лайм/i, ['lime']],
  [/мускатн(?:ый|ого)\s+шалфе/i, ['clary sage']],
  [/кориандр/i, ['coriander']],
  [/можжевельник/i, ['juniper berry', 'juniper']],
  [/кипарис/i, ['cypress']],
  [/тубероз/i, ['tuberose']],
  [/фиалк/i, ['violet leaf', 'violet']],
  [/ирис/i, ['orris', 'iris']],
  [/геран[ьи]/i, ['geranium']],
  [/мимоз/i, ['mimosa']],
  [/магноли/i, ['magnolia']],
  [/фл[её]рдоранж/i, ['orange blossom']],
  [/амброксан/i, ['ambroxan', 'ambrox', 'ambrofix', 'cetalox']],
  [/гедион/i, ['hedione']],
  [/кашмеран/i, ['cashmeran']],
  [/галаксолид/i, ['galaxolide']],
  [/кумарин/i, ['coumarin']],
  [/эвернил/i, ['evernyl', 'veramoss']],
  [/изо\s*е\s*супер/i, ['iso e super']],
  [/ч[её]рн(?:ая|ой)\s+смородин/i, ['blackcurrant bud', 'blackcurrant', 'cassis']],
];

function extractMaterialMatchKeys(rawNames: string[]): { exact: Set<string>; core: Set<string> } {
  const exact = new Set<string>();
  const core = new Set<string>();

  const expandedNames = [...rawNames];
  for (const raw of rawNames) {
    for (const [pattern, aliases] of RU_TO_EN_BOTANICAL_ALIASES) {
      if (pattern.test(raw)) {
        expandedNames.push(...aliases);
      }
    }
  }

  for (const raw of expandedNames) {
    if (!raw) continue;
    const fixed = raw.replace(/^Сis-/u, 'cis-').replace(/[®™]/g, ' ');
    const parts = fixed.split(/\s*\/\s*|\s+aka\s+/i);
    for (const part of parts) {
      const parenMatches = [...part.matchAll(/\(([^)]+)\)/g)].map((m) => m[1]);
      const base = part
        .replace(/\([^)]*\)/g, ' ')
        .replace(
          /\s+-\s+(?:iff|firmenich|givaudan|symrise|albert\s+vieille|robertet|takasago|bedoukian|pfw).*$/i,
          ''
        );
      for (const candidate of [base, ...parenMatches]) {
        const cleaned = candidate
          .toLowerCase()
          .replace(/\b(?:no\.?|n°|№)\s*\d+\b/gi, ' ')
          .replace(/\b\d{5,7}\b/g, ' ')
          .replace(/\b\d+(?:[.,]\d+)?\s*%(?:\s*(?:in|в)\s+[a-zа-яё0-9]+)?/gi, ' ')
          .replace(/[^\p{L}\p{N}]+/gu, ' ')
          .trim();
        if (!cleaned || cleaned.length < 3) continue;
        const tokens = cleaned.split(/\s+/).filter((t) => !USAGE_BRAND_NOISE.has(t));
        const ex = tokens.join(' ');
        if (ex.length >= 3) exact.add(ex);
        const co = tokens
          .filter((t) => !USAGE_FORM_NOISE.has(t) && !USAGE_REGION_NOISE.has(t))
          .join(' ');
        if (co.length >= 3) core.add(co);
      }
    }
  }

  return { exact, core };
}

interface IndexedFormulaUsageEntry {
  formula: StarterFormulaSpec;
  totalComponents: number;
  components: {
    name: string;
    sharePercent: number;
    rankInFormula: number;
    exact: Set<string>;
    core: Set<string>;
  }[];
}

let cachedFormulaUsageIndex: IndexedFormulaUsageEntry[] | null = null;

function getFormulaUsageIndex(): IndexedFormulaUsageEntry[] {
  if (cachedFormulaUsageIndex) return cachedFormulaUsageIndex;

  cachedFormulaUsageIndex = STARTER_FORMULAS.map((formula) => {
    const totalParts =
      formula.components.reduce((sum, c) => sum + Math.max(0, c.partsPerThousand), 0) || 1000;
    const sorted = [...formula.components].sort(
      (a, b) => b.partsPerThousand - a.partsPerThousand
    );
    return {
      formula,
      totalComponents: formula.components.length,
      components: sorted.map((c, idx) => {
        const keys = extractMaterialMatchKeys([c.name, ...(c.aliases || [])]);
        return {
          name: c.name,
          sharePercent: (Math.max(0, c.partsPerThousand) / totalParts) * 100,
          rankInFormula: idx + 1,
          exact: keys.exact,
          core: keys.core,
        };
      }),
    };
  });

  return cachedFormulaUsageIndex;
}

export function findTopFormulasForLibraryItem(
  item: Pick<LibraryIngredient, 'name' | 'synonyms'>,
  passportSynonyms: string[] = []
): IngredientFormulaUsageHit[] {
  const libKeys = extractMaterialMatchKeys([
    item.name,
    ...(item.synonyms || []),
    ...passportSynonyms,
  ]);
  if (libKeys.exact.size === 0 && libKeys.core.size === 0) return [];

  const index = getFormulaUsageIndex();
  const hits: IngredientFormulaUsageHit[] = [];

  for (const entry of index) {
    let bestComp: IndexedFormulaUsageEntry['components'][number] | null = null;
    for (const comp of entry.components) {
      let matched = false;
      for (const k of libKeys.exact) {
        if (comp.exact.has(k)) {
          matched = true;
          break;
        }
      }
      if (!matched) {
        for (const k of libKeys.core) {
          if (comp.core.has(k)) {
            matched = true;
            break;
          }
        }
      }
      if (matched) {
        bestComp = comp;
        // entry.components is already sorted by sharePercent desc
        break;
      }
    }

    if (bestComp) {
      hits.push({
        formula: entry.formula,
        matchedComponentName: bestComp.name,
        sharePercent: bestComp.sharePercent,
        rankInFormula: bestComp.rankInFormula,
        totalComponents: entry.totalComponents,
      });
    }
  }

  hits.sort(
    (a, b) =>
      b.sharePercent - a.sharePercent ||
      a.rankInFormula - b.rankInFormula ||
      a.formula.title.ru.localeCompare(b.formula.title.ru, 'ru')
  );

  return hits;
}

export function findProjectFormulasForLibraryItem(
  item: Pick<LibraryIngredient, 'name' | 'synonyms'>,
  projects: PerfumeProject[],
  passportSynonyms: string[] = []
): ProjectFormulaUsageHit[] {
  if (!projects.length) return [];
  const libKeys = extractMaterialMatchKeys([
    item.name,
    ...(item.synonyms || []),
    ...passportSynonyms,
  ]);
  if (libKeys.exact.size === 0 && libKeys.core.size === 0) return [];

  const hits: ProjectFormulaUsageHit[] = [];

  for (const project of projects) {
    const aromaticComps = project.components.filter((c) => c.tier !== 'solvent');
    if (aromaticComps.length === 0) continue;
    const totalWeight =
      aromaticComps.reduce((sum, c) => sum + Math.max(0, c.weightGrams), 0) || 1;
    const sorted = [...aromaticComps].sort((a, b) => b.weightGrams - a.weightGrams);

    for (let idx = 0; idx < sorted.length; idx++) {
      const comp = sorted[idx];
      const ck = extractMaterialMatchKeys([comp.name]);
      let matched = false;
      for (const k of libKeys.exact) {
        if (ck.exact.has(k)) {
          matched = true;
          break;
        }
      }
      if (!matched) {
        for (const k of libKeys.core) {
          if (ck.core.has(k)) {
            matched = true;
            break;
          }
        }
      }
      if (matched) {
        hits.push({
          project,
          matchedComponentName: comp.name,
          sharePercent: (Math.max(0, comp.weightGrams) / totalWeight) * 100,
          weightGrams: comp.weightGrams,
          rankInFormula: idx + 1,
          totalComponents: aromaticComps.length,
        });
        break;
      }
    }
  }

  hits.sort((a, b) => b.sharePercent - a.sharePercent || a.rankInFormula - b.rankInFormula);
  return hits;
}

