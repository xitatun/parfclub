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
export type StarterFormulaKind = 'accord' | 'perfume' | 'sketch';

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
  _language: AppLanguage
): string {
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
    label: 'ParfClub (Скетчи)',
    labels: {
      ru: 'ParfClub (516 скетчей)',
      
      
      
      
    },
    url: 'https://parfclub.shop/formuly/?tab=sketches',
  },
  {
    source: 'Fraterworks',
    label: 'Fraterworks Demo Formulas',
    labels: {
      ru: 'Демо-формулы Fraterworks',
      
      
      
      
    },
    url: 'https://fraterworks.com/pages/demo-formulas',
  },
  {
    source: 'TGSC',
    label: 'The Good Scents Company (TGSC)',
    labels: {
      ru: 'База The Good Scents Company (TGSC)',
      
      
      
      
    },
    url: 'https://www.thegoodscentscompany.com/',
  },
  {
    source: 'Jean Carles',
    label: 'Метод Жана Карля (ICPF)',
    labels: {
      ru: 'Метод Жана Карля (ICPF)',
      
      
      
      
    },
    url: 'https://www.icpf.online/method-creation',
  },
  {
    source: 'Givaudan / IFF',
    label: 'Givaudan · Firmenich · IFF',
    labels: {
      ru: 'Архивы Givaudan · Firmenich · IFF',
      
      
      
      
    },
    url: 'https://www.givaudan.com/fragrance-beauty/fine-fragrance',
  },
  {
    source: 'Basenotes / Reddit',
    label: 'Basenotes & r/DIYfragrance',
    labels: {
      ru: 'Сообщество Basenotes и r/DIYfragrance',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Сравните на двух блоттерах с версией 1:1:1:1: вы сразу почувствуете, насколько плотнее и сливочнее становится шлейф.',
      
      
      
      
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
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sf-fw-modern-barber',
    title: {
      ru: 'Современный барбершоп-фужер (в стиле At The Barber’s)',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Посмотрите, как белый мускус и сандаловые молекулы заменяют тяжёлую винтажную сладость, оставляя ощущение свежего мыла и пены для бритья.',
      
      
      
      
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
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sf-fw-vintage-spiced',
    title: {
      ru: 'Винтажный пряный одеколон 1970-х (в стиле Old Spice)',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Обратите внимание на дозировку Eugenol и Cinnamic Aldehyde — используйте 10% разведение и учитывайте жёсткие лимиты IFRA на пряности.',
      
      
      
      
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
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sf-fw-fruity-chypre',
    title: {
      ru: 'Ягодный шипр 2020-х (в стиле Rouge Trafalgar)',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Сравните со старым шипром Жана Карля: в современных шипрах дубовый мох почти полностью вытеснен светлым фракционированным пачули и ягодными лактонами/кетонами.',
      
      
      
      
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
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sf-smoky-suede-vetiver',
    title: {
      ru: 'Дымная замша и ветивер',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Isobutyl Quinoline (IBQ) и гваякол берите строго в 1% разведении — именно они дают эффект тёмной перчатки и дыма.',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Обратите внимание, как Linalyl Acetate сглаживает переход между бергамотом и лавандой, а Coumarin связывает зелень с мхом.',
      
      
      
      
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
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sf-tgsc-lilac-demo',
    title: {
      ru: 'Аккорд Сирени (TGSC · 1000 частей)',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Классический пример, как натуральный аромат сирени (из которой невозможно получить абсолют) собирается целиком из простых доступных молекул.',
      
      
      
      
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
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sf-tgsc-jasmin-20',
    title: {
      ru: 'Жасмин база «Jasmin 20» (Louis Appel / TGSC)',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Готовый цветочный блок: 5–15% такой базы жасмина сразу оживляют шипры, амбровые и восточные композиции.',
      
      
      
      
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
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sf-tgsc-marine-demo',
    title: {
      ru: 'Фруктово-морской аккорд (TGSC)',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Calone (или Azurone) очень интенсивный: в 1% растворе он даёт чистый бриз арбузной прохлады и моря, а в избытке может звучать «рыбно».',
      
      
      
      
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
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sf-warm-amber-accord',
    title: {
      ru: 'Классический аккорд Тёплой Амбры (Лабданум + Ванилин)',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Этот готовый блок можно добавить в любой цветочный, древесный или кожаный проект кнопкой «В проект».',
      
      
      
      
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
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sf-tea-rose-accord',
    title: {
      ru: 'Учебный аккорд Чайной Розы (TGSC)',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Осторожно с Alpha Damascone: он невероятно сильный и добавляется в разведении 10% (или 1%) буквально в следах.',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Разводите концентрат до 5–8% в спирте (формат Cologne) и дайте настояться 7–10 дней, чтобы терпены цитрусов сгладились.',
      
      
      
      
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
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sf-jean-carles-chypre',
    title: {
      ru: 'Шипр-Амбра-Роза (метод Жана Карля)',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Попробуйте сначала смешать только Базу (первые 5 строк) и понюхать на блоттере — так учил Жан Карль понимать фундамент аромата.',
      
      
      
      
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
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sf-jean-carles-fougere',
    title: {
      ru: 'Скелет классического Фужера (учебник Жана Карля)',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Сначала испытайте на блоттере трио «Лаванда : Кумарин : Дубовый мох» в равных долях — это минимальный скелет любого фужера.',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Этот каркас даёт 60–80% объёма и стойкости современного аромата. Попробуйте добавить поверх него всего 5–10% любой ноты (кожа, кофе, роза, кедр) — вы сразу получите полноценный парфюм.',
      
      
      
      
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
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sf-clean-aldehydic-musk',
    title: {
      ru: 'Мускус и Альдегиды «Чистое бельё» (профиль Givaudan / IFF)',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Альдегид C-12 MNA берите строго в 1% разведении — в чистом виде он полностью перебьёт весь мускус.',
      
      
      
      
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
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sf-spiced-rose-amberwood',
    title: {
      ru: 'Пряная роза и амбродерево (профиль Symrise / Givaudan)',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Суперамбра (Amberwood / Ambrocenide 10%) очень громкая — сравните 10 частей и 30 частей на блоттерах, чтобы не забить розу.',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Сначала смешайте равные доли (по 2.5 г для партии 10 г), затем попробуйте сдвигать Galaxolide вверх, как в классическом Trésor.',
      
      
      
      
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
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sf-minimalist-molecular',
    title: {
      ru: 'Молекулярный скин-аромат (Стартовый набор 6 комп.)',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Компоненты пересекаются с базовым складом студии — можно смешать сразу и проверить баланс верха и молекулярной базы.',
      
      
      
      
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
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sf-fig-green-wood',
    title: {
      ru: 'Инжирный лист и сливочное дерево',
      
      
      
      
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
      
      
      
      
    },
    studyTip: {
      ru: 'Stemone и Cis-3-Hexenol очень пронзительны — обязательно используйте их в 10% или 1% разведении.',
      
      
      
      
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
        
        
        
        
      }),
    tier: 'solvent',
    family: 'aquatic',
    dilutionPercent: 100,
    weightGrams: neededSolventWeight,
    costPerGram: ethanolCost,
    note: tr(language, {
      ru: `Авторасчёт под ${formula.targetConcentration} (${targetPct}%)`,
      
      
      
      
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

