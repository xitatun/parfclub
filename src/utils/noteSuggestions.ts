import { CONCENTRATION_TARGET_PERCENT } from '../data/constants';
import {
  FRATERWORKS_REFERENCE_MATERIALS,
  getMaterialScentPassport,
  resolveComponentPassport,
} from '../data/fraterworksProfiles';
import { tr } from '../data/i18n';
import { resolveIfraStandard } from '../data/ifraStandards';
import { STARTER_FORMULAS } from '../data/starterFormulasData';
import type {
  AppLanguage,
  FormulaComponent,
  Ingredient,
  IngredientOrigin,
  LibraryIngredient,
  NoteTier,
  OlfactoryFamilyKey,
  PerfumeProject,
  ScentFacetBreakdown,
} from '../types/perfume';
import { getIngredientStockGrams } from './calculations';

export type SuggestionNoteSource = 'desired_top' | 'desired_heart' | 'desired_base' | 'idea';

export interface SuggestedIngredientItem {
  id: string;
  name: string;
  inciOrCas?: string;
  tier: NoteTier;
  family: OlfactoryFamilyKey;
  origin: IngredientOrigin;
  reason: string;
  suggestedPercent: number;
  odorImpact?: number;
  substantivityHours?: number;
  averageUsePercent?: string;
  scentBreakdown?: ScentFacetBreakdown[];
  stockIngredient?: Ingredient;
  inStockGrams: number | null;
  isInStock: boolean;
  libraryItem?: LibraryIngredient;
  score: number;
}

export interface ExtractedNoteGroup {
  id: string;
  label: string;
  tier: 'top' | 'heart' | 'base' | 'concept';
  source: SuggestionNoteSource;
  suggestions: SuggestedIngredientItem[];
}

interface AccordIngredientTemplate {
  name: string;
  synonyms?: string[];
  inciOrCas?: string;
  tier: NoteTier;
  family: OlfactoryFamilyKey;
  origin: IngredientOrigin;
  suggestedPercent: number;
  odorImpact?: number;
  substantivityHours?: number;
  averageUsePercent?: string;
  reason: Record<AppLanguage, string>;
}

interface AccordThesaurusEntry {
  id: string;
  displayLabel: Record<AppLanguage, string>;
  patterns: RegExp[];
  searchKeywords: string[];
  preferredTier: 'top' | 'heart' | 'base' | 'concept';
  ingredients: AccordIngredientTemplate[];
}

const ACCORD_THESAURUS: AccordThesaurusEntry[] = [
  {
    id: 'gunpowder',
    displayLabel: {
      ru: 'Порох и дым',
      
      
      
      
    },
    patterns: [/порох/i, /gunpowder/i, /polvere\s+da\s+sparo/i, /p[oó]lvora/i, /schie[ßs]pulver/i, /выстрел/i, /гильз/i, /селитра/i, /cordite/i],
    searchKeywords: ['tar', 'деготь', 'дёготь', 'cade', 'кад', 'guaiac', 'гваяк', 'smoke', 'дым', 'pepper', 'перец', 'quinoline', 'хинолин', 'safraleine', 'leather', 'кожа'],
    preferredTier: 'heart',
    ingredients: [
      {
        name: 'Birch Tar Rectified',
        synonyms: ['Берёзовый дёготь', 'Березовый деготь', 'Betula pendula'],
        inciOrCas: '8001-88-5',
        tier: 'base',
        family: 'leathery',
        origin: 'natural',
        suggestedPercent: 0.3,
        odorImpact: 620,
        substantivityHours: 260,
        averageUsePercent: '0.02% – 0.6%',
        reason: {
          ru: 'Пирогенный дымный остов: создаёт запах гари, сажи и сработавшего капсюля',
          
          
          
          
        },
      },
      {
        name: 'Cade Oil Rectified',
        synonyms: ['Кад', 'Масло кад', 'Можжевеловый деготь'],
        inciOrCas: '8013-10-3',
        tier: 'base',
        family: 'leathery',
        origin: 'natural',
        suggestedPercent: 0.5,
        odorImpact: 420,
        substantivityHours: 220,
        averageUsePercent: '0.05% – 1%',
        reason: {
          ru: 'Сухой древесно-дымный фенол, мягче дёгтя — имитирует тлеющий фитиль',
          
          
          
          
        },
      },
      {
        name: 'Guaiacol',
        synonyms: ['Гваякол', 'Methoxyphenol'],
        inciOrCas: '90-05-1',
        tier: 'heart',
        family: 'spicy',
        origin: 'synthetic',
        suggestedPercent: 0.25,
        odorImpact: 480,
        substantivityHours: 140,
        averageUsePercent: '0.02% – 0.8%',
        reason: {
          ru: 'Жжёный бумажный и дымно-сернистый оттенок вспышки пороха',
          
          
          
          
        },
      },
      {
        name: 'Safraleine (Givaudan)',
        synonyms: ['Сафралеин'],
        inciOrCas: '54440-17-4',
        tier: 'heart',
        family: 'leathery',
        origin: 'synthetic',
        suggestedPercent: 1.0,
        odorImpact: 390,
        substantivityHours: 200,
        averageUsePercent: '0.1% – 3%',
        reason: {
          ru: 'Кожано-шафранная теплота и сухая пряная текстура оружейного футляра',
          
          
          
          
        },
      },
      {
        name: 'Isobutyl Quinoline',
        synonyms: ['IBQ', 'Изобутилхинолин'],
        inciOrCas: '65442-31-1',
        tier: 'base',
        family: 'leathery',
        origin: 'synthetic',
        suggestedPercent: 0.4,
        odorImpact: 510,
        substantivityHours: 310,
        averageUsePercent: '0.05% – 1.5%',
        reason: {
          ru: 'Минерально-кремнёвый, горько-зелёный и холодный кожаный контраст',
          
          
          
          
        },
      },
      {
        name: 'Black Pepper CO2',
        synonyms: ['Чёрный перец', 'Черный перец', 'Piper nigrum'],
        inciOrCas: '8006-82-4',
        tier: 'top',
        family: 'spicy',
        origin: 'natural',
        suggestedPercent: 2.0,
        odorImpact: 185,
        substantivityHours: 16,
        averageUsePercent: '0.3% – 4%',
        reason: {
          ru: 'Резкий «треск» и сухая искристая перечность в момент выстрела',
          
          
          
          
        },
      },
      {
        name: 'Aldehyde C-12 MNA (Methyl Nonyl Acetaldehyde)',
        synonyms: ['Альдегид C-12 MNA'],
        inciOrCas: '110-41-8',
        tier: 'top',
        family: 'citrus',
        origin: 'synthetic',
        suggestedPercent: 0.2,
        odorImpact: 780,
        substantivityHours: 120,
        averageUsePercent: '0.02% – 0.8%',
        reason: {
          ru: 'Холодный металлический блеск оружейной стали и озоновый воздух',
          
          
          
          
        },
      },
      {
        name: 'Vetiver Essential Oil (Haiti)',
        synonyms: ['Ветивер Гаити'],
        inciOrCas: '8016-96-4',
        tier: 'base',
        family: 'woody',
        origin: 'natural',
        suggestedPercent: 5.0,
        odorImpact: 175,
        substantivityHours: 320,
        averageUsePercent: '1% – 20%',
        reason: {
          ru: 'Землисто-дымная древесная база, связывающая гарь и минералы',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'pomegranate',
    displayLabel: {
      ru: 'Гранат',
      
      
      
      
    },
    patterns: [/гранат/i, /pomegranate/i, /melogran/i, /granada/i, /granatapfel/i, /punica/i],
    searchKeywords: ['damascen', 'дамасцен', 'cassis', 'смородин', 'raspberry', 'малин', 'berry', 'ягод', 'pink pepper', 'розовый перец', 'rhubarb', 'ревень', 'grapefruit', 'грейпфрут', 'plum', 'слив', 'galaxolide'],
    preferredTier: 'heart',
    ingredients: [
      {
        name: 'Damascenone Total (Firmenich)',
        synonyms: ['Дамасценон', 'Beta-Damascenone'],
        inciOrCas: '23696-85-7',
        tier: 'heart',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 0.1,
        odorImpact: 850,
        substantivityHours: 140,
        averageUsePercent: '0.01% – 0.2%',
        reason: {
          ru: 'Рубиновая сладко-винно-ягодная глубина спелых зёрен граната',
          
          
          
          
        },
      },
      {
        name: 'Cassis Base 345B / Oxane',
        synonyms: ['Кассис', 'Чёрная смородина', 'Бутон смородины'],
        inciOrCas: '38462-22-5',
        tier: 'top',
        family: 'gourmand',
        origin: 'base',
        suggestedPercent: 1.5,
        odorImpact: 360,
        substantivityHours: 48,
        averageUsePercent: '0.2% – 4%',
        reason: {
          ru: 'Сочная, чуть терпкая кислинка свежевыжатого гранатового сока',
          
          
          
          
        },
      },
      {
        name: 'Pink Pepper CO2 Extract (Schinus molle)',
        synonyms: ['Розовый перец CO2'],
        inciOrCas: '68917-52-2',
        tier: 'top',
        family: 'spicy',
        origin: 'natural',
        suggestedPercent: 1.8,
        odorImpact: 210,
        substantivityHours: 16,
        averageUsePercent: '0.3% – 5%',
        reason: {
          ru: 'Искристая розово-ягодная пряность и сухая танинность корочки',
          
          
          
          
        },
      },
      {
        name: 'Raspberry Ketone',
        synonyms: ['Малиновый кетон', 'Frambinone'],
        inciOrCas: '5471-51-2',
        tier: 'heart',
        family: 'gourmand',
        origin: 'synthetic',
        suggestedPercent: 0.8,
        odorImpact: 140,
        substantivityHours: 160,
        averageUsePercent: '0.1% – 3%',
        reason: {
          ru: 'Сладкая рубиновая мякоть ягод, смягчающая кислоту цитрусов',
          
          
          
          
        },
      },
      {
        name: 'Styrallyl Acetate (Gardenol)',
        synonyms: ['Стираллилацетат', 'Rhubarb ester'],
        inciOrCas: '93-92-5',
        tier: 'top',
        family: 'green',
        origin: 'synthetic',
        suggestedPercent: 0.4,
        odorImpact: 320,
        substantivityHours: 14,
        averageUsePercent: '0.05% – 1.5%',
        reason: {
          ru: 'Хрустящая ревеневая терпкость белой перегородки плода граната',
          
          
          
          
        },
      },
      {
        name: 'Aldehyde C-16 (Ethyl Methylphenylglycidate)',
        synonyms: ['Альдегид C-16', 'Клубничный альдегид'],
        inciOrCas: '77-83-8',
        tier: 'heart',
        family: 'gourmand',
        origin: 'synthetic',
        suggestedPercent: 0.3,
        odorImpact: 260,
        substantivityHours: 64,
        averageUsePercent: '0.05% – 1%',
        reason: {
          ru: 'Яркий глянцевый рубиново-фруктовый блеск',
          
          
          
          
        },
      },
      {
        name: 'Galaxolide (Abbalide)',
        synonyms: ['Галаксолид'],
        inciOrCas: '1222-05-5',
        tier: 'base',
        family: 'musk',
        origin: 'synthetic',
        suggestedPercent: 6.0,
        odorImpact: 80,
        substantivityHours: 360,
        averageUsePercent: '2% – 20%',
        reason: {
          ru: 'Чистый мускус с естественным оттенком ежевики и красных ягод',
          
          
          
          
        },
      },
      {
        name: 'Rose Oxide (Laevo)',
        synonyms: ['Розеноксид', 'Rose Oxide'],
        inciOrCas: '16409-43-1',
        tier: 'top',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 0.15,
        odorImpact: 640,
        substantivityHours: 24,
        averageUsePercent: '0.02% – 0.4%',
        reason: {
          ru: 'Холодный металлически-цветочный блик на сочной гранатовой кожуре',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'rain_petrichor',
    displayLabel: {
      ru: 'Дождь и петрикор',
      
      
      
      
    },
    patterns: [/дожд/i, /rain/i, /petrichor/i, /петрикор/i, /озон/i, /ozon/i, /гроз/i, /storm/i, /роса/i, /dew/i, /влаг/i],
    searchKeywords: ['calone', 'калон', 'geosmin', 'геосмин', 'violet', 'фиалк', 'moss', 'мох', 'озон', 'marine', 'морск', 'ambroxan', 'cis-3'],
    preferredTier: 'top',
    ingredients: [
      {
        name: 'Geosmin (1% dilution)',
        synonyms: ['Геосмин'],
        inciOrCas: '19700-21-1',
        tier: 'base',
        family: 'aquatic',
        origin: 'synthetic',
        suggestedPercent: 0.2,
        odorImpact: 900,
        substantivityHours: 120,
        averageUsePercent: '0.005% – 0.3%',
        reason: {
          ru: 'Молекула мокрого асфальта и земли сразу после первого дождя',
          
          
          
          
        },
      },
      {
        name: 'Calone 1951 (Firmenich)',
        synonyms: ['Калон'],
        inciOrCas: '28940-11-6',
        tier: 'heart',
        family: 'aquatic',
        origin: 'synthetic',
        suggestedPercent: 0.3,
        odorImpact: 640,
        substantivityHours: 168,
        averageUsePercent: '0.02% – 1.5%',
        reason: {
          ru: 'Прохладная прозрачность влажного воздуха и дождевой воды',
          
          
          
          
        },
      },
      {
        name: 'Cis-3-Hexenol (Leaf Alcohol)',
        synonyms: ['Цис-3-гексенол', 'Спирт листьев'],
        inciOrCas: '928-96-1',
        tier: 'top',
        family: 'green',
        origin: 'synthetic',
        suggestedPercent: 0.2,
        odorImpact: 580,
        substantivityHours: 4,
        averageUsePercent: '0.02% – 0.5%',
        reason: {
          ru: 'Свежесть прибитой дождём листвы и травы',
          
          
          
          
        },
      },
      {
        name: 'Ambroxan / Ambrox Super',
        synonyms: ['Амброксан'],
        inciOrCas: '6790-58-5',
        tier: 'base',
        family: 'amber',
        origin: 'synthetic',
        suggestedPercent: 4.0,
        odorImpact: 240,
        substantivityHours: 400,
        averageUsePercent: '0.5% – 10%',
        reason: {
          ru: 'Минеральный влажно-каменистый шлейф',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'cedar',
    displayLabel: {
      ru: 'Кедр',
      
      
      
      
    },
    patterns: [/кедр/i, /cedar/i, /cedr/i, /zeder/i, /хво[йя]/i, /лес/i, /forest/i],
    searchKeywords: ['cedar', 'кедр', 'iso e', 'vertofix', 'вертофикс', 'cypress', 'кипарис', 'pine', 'сосн'],
    preferredTier: 'base',
    ingredients: [
      {
        name: 'Iso E Super (IFF)',
        synonyms: ['Изо Е Супер'],
        inciOrCas: '54464-57-2',
        tier: 'base',
        family: 'woody',
        origin: 'synthetic',
        suggestedPercent: 18.0,
        odorImpact: 65,
        substantivityHours: 172,
        averageUsePercent: '5% – 45%',
        reason: {
          ru: 'Прозрачный бархатистый кедр с объёмной диффузией',
          
          
          
          
        },
      },
      {
        name: 'Vertofix Coeur (Methyl Cedryl Ketone)',
        synonyms: ['Вертофикс'],
        inciOrCas: '32388-55-9',
        tier: 'base',
        family: 'woody',
        origin: 'synthetic',
        suggestedPercent: 6.0,
        odorImpact: 120,
        substantivityHours: 280,
        averageUsePercent: '2% – 20%',
        reason: {
          ru: 'Тёплая благородная карандашная древесина и кедровый остов',
          
          
          
          
        },
      },
      {
        name: 'Virginia / Atlas Cedarwood Essential Oil',
        synonyms: ['Кедр Атласский', 'Кедр Вирджиния'],
        inciOrCas: '8000-27-9',
        tier: 'base',
        family: 'woody',
        origin: 'natural',
        suggestedPercent: 5.0,
        odorImpact: 110,
        substantivityHours: 220,
        averageUsePercent: '1% – 15%',
        reason: {
          ru: 'Натуральный смолисто-древесный кедр для плотности звучания',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'leather',
    displayLabel: {
      ru: 'Кожа и замша',
      
      
      
      
    },
    patterns: [/кож/i, /замш/i, /leather/i, /suede/i, /cuoio/i, /camoscio/i, /cuero/i, /leder/i],
    searchKeywords: ['suederal', 'суедераль', 'leather', 'кожа', 'замш', 'birch tar', 'quinoline', 'safraleine', 'labdanum', 'castoreum'],
    preferredTier: 'base',
    ingredients: [
      {
        name: 'Suederal LT (IFF)',
        synonyms: ['Суедераль'],
        inciOrCas: '68901-15-5',
        tier: 'base',
        family: 'leathery',
        origin: 'base',
        suggestedPercent: 2.5,
        odorImpact: 310,
        substantivityHours: 280,
        averageUsePercent: '0.2% – 5%',
        reason: {
          ru: 'Мягкая перчаточная замша без излишней резкости дёгтя',
          
          
          
          
        },
      },
      {
        name: 'Labdanum Absolute (Cistus ladanifer)',
        synonyms: ['Лабданум абсолют'],
        inciOrCas: '8016-26-0',
        tier: 'base',
        family: 'amber',
        origin: 'natural',
        suggestedPercent: 2.0,
        odorImpact: 260,
        substantivityHours: 400,
        averageUsePercent: '0.3% – 8%',
        reason: {
          ru: 'Тёплая амбровая и бальзамическая подложка антикварной кожи',
          
          
          
          
        },
      },
      {
        name: 'Isobutyl Quinoline',
        synonyms: ['IBQ', 'Изобутилхинолин'],
        inciOrCas: '65442-31-1',
        tier: 'base',
        family: 'leathery',
        origin: 'synthetic',
        suggestedPercent: 0.4,
        odorImpact: 510,
        substantivityHours: 310,
        averageUsePercent: '0.05% – 1.5%',
        reason: {
          ru: 'Классическая сухая кожа «русского сапога»',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'metal',
    displayLabel: {
      ru: 'Металл и сталь',
      
      
      
      
    },
    patterns: [/метал/i, /стал/i, /желез/i, /кров/i, /metal/i, /steel/i, /iron/i, /blood/i, /acciaio/i, /hierro/i, /eisen/i],
    searchKeywords: ['aldehyde c-12', 'mna', 'rose oxide', 'javanol', 'ambroxan', 'saffron', 'шафран'],
    preferredTier: 'top',
    ingredients: [
      {
        name: 'Rose Oxide (Laevo)',
        synonyms: ['Розеноксид'],
        inciOrCas: '16409-43-1',
        tier: 'top',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 0.25,
        odorImpact: 640,
        substantivityHours: 24,
        averageUsePercent: '0.02% – 0.4%',
        reason: {
          ru: 'Выраженный прохладный металлический, слегка железный отблеск',
          
          
          
          
        },
      },
      {
        name: 'Aldehyde C-12 MNA (Methyl Nonyl Acetaldehyde)',
        synonyms: ['Альдегид C-12 MNA'],
        inciOrCas: '110-41-8',
        tier: 'top',
        family: 'citrus',
        origin: 'synthetic',
        suggestedPercent: 0.25,
        odorImpact: 780,
        substantivityHours: 120,
        averageUsePercent: '0.02% – 0.8%',
        reason: {
          ru: 'Искристая стальная прохлада и альдегидная резкость',
          
          
          
          
        },
      },
      {
        name: 'Javanol (Givaudan)',
        synonyms: ['Яванол'],
        inciOrCas: '198404-98-7',
        tier: 'base',
        family: 'woody',
        origin: 'synthetic',
        suggestedPercent: 0.6,
        odorImpact: 720,
        substantivityHours: 400,
        averageUsePercent: '0.1% – 3%',
        reason: {
          ru: 'Молекулярный сандал с характерным розово-металлическим блеском',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'citrus_bergamot',
    displayLabel: {
      ru: 'Цитрус и бергамот',
      
      
      
      
    },
    patterns: [/бергамот/i, /лимон/i, /цитрус/i, /апельсин/i, /грейпфрут/i, /мандарин/i, /лайм/i, /bergamot/i, /lemon/i, /citrus/i, /grapefruit/i, /mandarin/i, /yuzu/i, /юдзу/i],
    searchKeywords: ['bergamot', 'бергамот', 'citrus', 'цитрус', 'lemon', 'лимон', 'grapefruit', 'грейпфрут', 'mandarin', 'мандарин', 'ethyl linalool', 'hedione'],
    preferredTier: 'top',
    ingredients: [
      {
        name: 'Bergamot Essential Oil FCF (Calabria)',
        synonyms: ['Бергамот Калабрия'],
        inciOrCas: '89957-91-5',
        tier: 'top',
        family: 'citrus',
        origin: 'natural',
        suggestedPercent: 10.0,
        odorImpact: 100,
        substantivityHours: 6,
        averageUsePercent: '2% – 25%',
        reason: {
          ru: 'Классический искрящийся цитрусовый старт с цветочно-чайным нюансом',
          
          
          
          
        },
      },
      {
        name: 'Ethyl Linalool',
        synonyms: ['Этиллиналоол'],
        inciOrCas: '10339-55-6',
        tier: 'top',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 4.0,
        odorImpact: 110,
        substantivityHours: 18,
        averageUsePercent: '1% – 15%',
        reason: {
          ru: 'Продлевает свежесть цитрусов в сердце формулы без терпеновой резкости',
          
          
          
          
        },
      },
      {
        name: 'Hedione (Firmenich)',
        synonyms: ['Гедион'],
        inciOrCas: '24851-98-7',
        tier: 'heart',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 12.0,
        odorImpact: 55,
        substantivityHours: 72,
        averageUsePercent: '3% – 35%',
        reason: {
          ru: 'Воздушная жасминово-лимонная прозрачность и сияние верхов',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'rose_floral',
    displayLabel: {
      ru: 'Роза и цветы',
      
      
      
      
    },
    patterns: [/роз[аеуы]/i, /rose/i, /жасмин/i, /jasmin/i, /цвет/i, /floral/i, /пион/i, /peon/i, /ирис/i, /iris/i, /фиалк/i, /violet/i],
    searchKeywords: ['rose', 'роза', 'hedione', 'гедион', 'damascenone', 'дамасценон', 'jasmine', 'жасмин', 'ethyl linalool', 'ирис', 'iris'],
    preferredTier: 'heart',
    ingredients: [
      {
        name: 'Hedione (Firmenich)',
        synonyms: ['Гедион'],
        inciOrCas: '24851-98-7',
        tier: 'heart',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 14.0,
        odorImpact: 55,
        substantivityHours: 72,
        averageUsePercent: '3% – 35%',
        reason: {
          ru: 'Наполняет цветочный букет объёмом, диффузией и свежестью лепестков',
          
          
          
          
        },
      },
      {
        name: 'Damascenone Total (Firmenich)',
        synonyms: ['Дамасценон'],
        inciOrCas: '23696-85-7',
        tier: 'heart',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 0.08,
        odorImpact: 850,
        substantivityHours: 140,
        averageUsePercent: '0.01% – 0.2%',
        reason: {
          ru: 'Роскошный медово-фруктовый оттенок болгарской розы',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'amber_vanilla',
    displayLabel: {
      ru: 'Амбра, смолы и ваниль',
      
      
      
      
    },
    patterns: [/амбр/i, /ваниль/i, /ладан/i, /смол/i, /бензоин/i, /мирр/i, /боб[ыа]\s*тонка/i, /amber/i, /vanill/i, /incens/i, /frankincense/i, /resin/i, /tonka/i, /sweet/i, /слад/i, /гурман/i],
    searchKeywords: ['ambroxan', 'амброксан', 'ambrocenide', 'vanillin', 'ванилин', 'maltol', 'мальтол', 'coumarin', 'кумарин', 'labdanum', 'лабданум', 'ладан', 'frankincense'],
    preferredTier: 'base',
    ingredients: [
      {
        name: 'Vanillin',
        synonyms: ['Ванилин'],
        inciOrCas: '121-33-5',
        tier: 'base',
        family: 'gourmand',
        origin: 'synthetic',
        suggestedPercent: 3.0,
        odorImpact: 220,
        substantivityHours: 360,
        averageUsePercent: '0.2% – 8%',
        reason: {
          ru: 'Классическая тёплая сливочно-амбровая сладость и округлость базы',
          
          
          
          
        },
      },
      {
        name: 'Labdanum Absolute (Cistus ladanifer)',
        synonyms: ['Лабданум абсолют'],
        inciOrCas: '8016-26-0',
        tier: 'base',
        family: 'amber',
        origin: 'natural',
        suggestedPercent: 2.5,
        odorImpact: 260,
        substantivityHours: 400,
        averageUsePercent: '0.3% – 8%',
        reason: {
          ru: 'Бальзамическая глубина амбры, сближающая ваниль со специями и дымом',
          
          
          
          
        },
      },
      {
        name: 'Ambroxan / Ambrox Super',
        synonyms: ['Амброксан'],
        inciOrCas: '6790-58-5',
        tier: 'base',
        family: 'amber',
        origin: 'synthetic',
        suggestedPercent: 4.5,
        odorImpact: 240,
        substantivityHours: 400,
        averageUsePercent: '0.5% – 10%',
        reason: {
          ru: 'Современный шлейфовый амбровый каркас без утяжеления',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'spices_pepper',
    displayLabel: {
      ru: 'Пряности и перец',
      
      
      
      
    },
    patterns: [/перец/i, /прян/i, /кардамон/i, /шафран/i, /кориц/i, /гвоздик/i, /имбир/i, /pepper/i, /spic/i, /cardamom/i, /saffron/i, /cinnamon/i, /ginger/i],
    searchKeywords: ['pink pepper', 'перец', 'pepper', 'cardamom', 'кардамон', 'cashmeran', 'кашмеран', 'safraleine', 'шафран'],
    preferredTier: 'top',
    ingredients: [
      {
        name: 'Pink Pepper CO2 Extract (Schinus molle)',
        synonyms: ['Розовый перец CO2'],
        inciOrCas: '68917-52-2',
        tier: 'top',
        family: 'spicy',
        origin: 'natural',
        suggestedPercent: 2.0,
        odorImpact: 210,
        substantivityHours: 16,
        averageUsePercent: '0.3% – 5%',
        reason: {
          ru: 'Искристая верхняя пряность с хвойно-ягодным подтоном',
          
          
          
          
        },
      },
      {
        name: 'Cashmeran (IFF)',
        synonyms: ['Кашмеран'],
        inciOrCas: '33704-61-9',
        tier: 'base',
        family: 'woody',
        origin: 'synthetic',
        suggestedPercent: 3.0,
        odorImpact: 190,
        substantivityHours: 240,
        averageUsePercent: '0.5% – 8%',
        reason: {
          ru: 'Пряный кардамоново-древесный мускус с тёплой текстурой',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'green_herbs',
    displayLabel: {
      ru: 'Зелень, травы и чай',
      
      
      
      
    },
    patterns: [/зелен/i, /трав/i, /лист/i, /чай/i, /мят/i, /инжир/i, /папорот/i, /green/i, /leaf/i, /herb/i, /tea/i, /mint/i, /fig/i, /grass/i, /мох/i, /moss/i],
    searchKeywords: ['hexenol', 'гексенол', 'tea', 'чай', 'bergamot', 'hedione', 'vetiver', 'moss', 'мох', 'coumarin', 'кумарин'],
    preferredTier: 'top',
    ingredients: [
      {
        name: 'Cis-3-Hexenol (Leaf Alcohol)',
        synonyms: ['Цис-3-гексенол'],
        inciOrCas: '928-96-1',
        tier: 'top',
        family: 'green',
        origin: 'synthetic',
        suggestedPercent: 0.25,
        odorImpact: 580,
        substantivityHours: 4,
        averageUsePercent: '0.02% – 0.5%',
        reason: {
          ru: 'Взрывная свежесть размятых зелёных листьев и сочной травы',
          
          
          
          
        },
      },
      {
        name: 'Coumarin',
        synonyms: ['Кумарин'],
        inciOrCas: '91-64-5',
        tier: 'base',
        family: 'gourmand',
        origin: 'synthetic',
        suggestedPercent: 2.0,
        odorImpact: 165,
        substantivityHours: 280,
        averageUsePercent: '0.5% – 8%',
        reason: {
          ru: 'Аромат свежескошенного сена и травянисто-фужерная фиксация',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'earth_patchouli',
    displayLabel: {
      ru: 'Земля, лес и пачули',
      
      
      
      
    },
    patterns: [/земл/i, /пачул/i, /погреб/i, /гриб/i, /earth/i, /patchouli/i, /soil/i, /wood/i, /дерев/i, /древ/i, /сандал/i, /sandal/i, /ветивер/i, /vetiver/i],
    searchKeywords: ['patchouli', 'пачули', 'vetiver', 'ветивер', 'javanol', 'яванол', 'iso e', 'vertofix'],
    preferredTier: 'base',
    ingredients: [
      {
        name: 'Patchouli Essential Oil (Dark Aged)',
        synonyms: ['Пачули темные'],
        inciOrCas: '8014-09-3',
        tier: 'base',
        family: 'woody',
        origin: 'natural',
        suggestedPercent: 4.5,
        odorImpact: 195,
        substantivityHours: 360,
        averageUsePercent: '0.5% – 18%',
        reason: {
          ru: 'Бархатистая влажная земля, тёмное дерево и природная глубина',
          
          
          
          
        },
      },
      {
        name: 'Vetiver Essential Oil (Haiti)',
        synonyms: ['Ветивер Гаити'],
        inciOrCas: '8016-96-4',
        tier: 'base',
        family: 'woody',
        origin: 'natural',
        suggestedPercent: 5.0,
        odorImpact: 175,
        substantivityHours: 320,
        averageUsePercent: '1% – 20%',
        reason: {
          ru: 'Сухие корни, древесный дым и благородная землистость',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'musk_skin',
    displayLabel: {
      ru: 'Мускус и чистота',
      
      
      
      
    },
    patterns: [/мускус/i, /пудр/i, /кож[аеиу]\s*тела/i, /чистот/i, /musk/i, /powd/i, /skin/i, /clean/i, /кашемир/i, /cashmere/i],
    searchKeywords: ['galaxolide', 'галаксолид', 'cashmeran', 'кашмеран', 'iso e', 'ambroxan', 'musk', 'мускус'],
    preferredTier: 'base',
    ingredients: [
      {
        name: 'Galaxolide (Abbalide)',
        synonyms: ['Галаксолид'],
        inciOrCas: '1222-05-5',
        tier: 'base',
        family: 'musk',
        origin: 'synthetic',
        suggestedPercent: 8.0,
        odorImpact: 80,
        substantivityHours: 360,
        averageUsePercent: '2% – 20%',
        reason: {
          ru: 'Чистый обволакивающий мускус, сглаживающий переходы пирамиды',
          
          
          
          
        },
      },
      {
        name: 'Cashmeran (IFF)',
        synonyms: ['Кашмеран'],
        inciOrCas: '33704-61-9',
        tier: 'base',
        family: 'woody',
        origin: 'synthetic',
        suggestedPercent: 3.5,
        odorImpact: 190,
        substantivityHours: 240,
        averageUsePercent: '0.5% – 8%',
        reason: {
          ru: 'Тактильный «кашемировый» тёплый мускус с древесным оттенком',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'white_floral',
    displayLabel: {
      ru: 'Белые цветы и жасмин',
      
      
      
      
    },
    patterns: [
      /бел[ыоа][еяй]?\s*цвет/i,
      /white\s*floral/i,
      /жасмин/i,
      /jasmin/i,
      /нероли/i,
      /neroli/i,
      /флердоранж/i,
      /orange\s*blossom/i,
      /тубероз/i,
      /tuberose/i,
      /гардени/i,
      /gardenia/i,
      /иланг/i,
      /ylang/i,
    ],
    searchKeywords: [
      'hedione', 'гедион', 'benzyl acetate', 'бензилацетат', 'indole', 'индол',
      'methyl anthranilate', 'neroli', 'нероли', 'jasmine', 'жасмин', 'linalool', 'линалоол',
    ],
    preferredTier: 'heart',
    ingredients: [
      {
        name: 'Hedione (Firmenich)',
        synonyms: ['Гедион'],
        inciOrCas: '24851-98-7',
        tier: 'heart',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 14.0,
        odorImpact: 55,
        substantivityHours: 72,
        averageUsePercent: '3% – 35%',
        reason: {
          ru: 'Воздушная жасминовая прозрачность и диффузия лепестков',
          
          
          
          
        },
      },
      {
        name: 'Benzyl Acetate',
        synonyms: ['Бензилацетат'],
        inciOrCas: '140-11-4',
        tier: 'top',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 4.0,
        odorImpact: 140,
        substantivityHours: 16,
        averageUsePercent: '0.5% – 10%',
        reason: {
          ru: 'Свежий цветочно-фруктовый старт жасмина и флердоранжа',
          
          
          
          
        },
      },
      {
        name: 'Linalool',
        synonyms: ['Линалоол'],
        inciOrCas: '78-70-6',
        tier: 'top',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 4.5,
        odorImpact: 110,
        substantivityHours: 12,
        averageUsePercent: '1% – 15%',
        reason: {
          ru: 'Природная лёгкость нероли и живых белых лепестков',
          
          
          
          
        },
      },
      {
        name: 'Benzyl Salicylate',
        synonyms: ['Бензилсалицилат'],
        inciOrCas: '118-58-1',
        tier: 'base',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 6.0,
        odorImpact: 45,
        substantivityHours: 180,
        averageUsePercent: '2% – 18%',
        reason: {
          ru: 'Солнечная кремовая фиксация и мягкость белых цветов',
          
          
          
          
        },
      },
      {
        name: 'Indole (10%)',
        synonyms: ['Индол'],
        inciOrCas: '120-72-9',
        tier: 'heart',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 0.3,
        odorImpact: 520,
        substantivityHours: 140,
        averageUsePercent: '0.02% – 0.8%',
        reason: {
          ru: 'Живая «плотская» реалистичность натурального жасмина и туберозы',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'iris_violet',
    displayLabel: {
      ru: 'Ирис, фиалка и пудра',
      
      
      
      
    },
    patterns: [/ирис/i, /оррис/i, /фиалк/i, /iris/i, /orris/i, /violet/i, /пудр/i, /замшев/i],
    searchKeywords: ['methyl ionone', 'ionone', 'ионон', 'orris', 'оррис', 'iris', 'ирис', 'heliotropin', 'гелиотропин'],
    preferredTier: 'heart',
    ingredients: [
      {
        name: 'Methyl Ionone Gamma (Isoraldeine)',
        synonyms: ['Метилионон гамма', 'Isoraldeine 70'],
        inciOrCas: '127-51-5',
        tier: 'heart',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 5.5,
        odorImpact: 145,
        substantivityHours: 190,
        averageUsePercent: '1% – 15%',
        reason: {
          ru: 'Бархатистая ирисово-фиалковая основа и пудровый шлейф',
          
          
          
          
        },
      },
      {
        name: 'Alpha-Ionone / Beta-Ionone',
        synonyms: ['Альфа-ионон', 'Ионон'],
        inciOrCas: '127-41-3',
        tier: 'heart',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 2.0,
        odorImpact: 170,
        substantivityHours: 140,
        averageUsePercent: '0.3% – 6%',
        reason: {
          ru: 'Свежий древесно-лепестковый оттенок живой фиалки',
          
          
          
          
        },
      },
      {
        name: 'Heliotropin (Piperonal)',
        synonyms: ['Гелиотропин'],
        inciOrCas: '120-57-0',
        tier: 'base',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 1.5,
        odorImpact: 140,
        substantivityHours: 210,
        averageUsePercent: '0.2% – 4%',
        reason: {
          ru: 'Мягкая миндально-косметическая пудровость',
          
          
          
          
        },
      },
      {
        name: 'Iso E Super (IFF)',
        synonyms: ['Изо Е Супер'],
        inciOrCas: '54464-57-2',
        tier: 'base',
        family: 'woody',
        origin: 'synthetic',
        suggestedPercent: 10.0,
        odorImpact: 65,
        substantivityHours: 172,
        averageUsePercent: '5% – 45%',
        reason: {
          ru: 'Прозрачная кедровая сухость корня ириса',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sandalwood',
    displayLabel: {
      ru: 'Сандал и сливочное дерево',
      
      
      
      
    },
    patterns: [/сандал/i, /sandal/i, /сливочн\w*\s*дерев/i],
    searchKeywords: ['sandal', 'сандал', 'javanol', 'яванол', 'sandalore', 'ebanol', 'bacdanol', 'polysantol'],
    preferredTier: 'base',
    ingredients: [
      {
        name: 'Sandalore (Givaudan)',
        synonyms: ['Сандалор'],
        inciOrCas: '65113-99-7',
        tier: 'base',
        family: 'woody',
        origin: 'synthetic',
        suggestedPercent: 5.0,
        odorImpact: 145,
        substantivityHours: 340,
        averageUsePercent: '1% – 15%',
        reason: {
          ru: 'Тёплый сливочно-молочный сандаловый объём',
          
          
          
          
        },
      },
      {
        name: 'Ebanol (Givaudan)',
        synonyms: ['Эбанол'],
        inciOrCas: '67801-20-1',
        tier: 'base',
        family: 'woody',
        origin: 'synthetic',
        suggestedPercent: 2.0,
        odorImpact: 320,
        substantivityHours: 360,
        averageUsePercent: '0.2% – 5%',
        reason: {
          ru: 'Мощное индийское сандаловое сердце с глубоким шлейфом',
          
          
          
          
        },
      },
      {
        name: 'Javanol (Givaudan)',
        synonyms: ['Яванол'],
        inciOrCas: '198404-98-7',
        tier: 'base',
        family: 'woody',
        origin: 'synthetic',
        suggestedPercent: 0.6,
        odorImpact: 720,
        substantivityHours: 400,
        averageUsePercent: '0.1% – 2.5%',
        reason: {
          ru: 'Лучистый современный сандал, поднимающий композицию',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'fig',
    displayLabel: {
      ru: 'Инжир (лист и плод)',
      
      
      
      
    },
    patterns: [/инжир/i, /смоковниц/i, /\bfig\b/i, /fico/i, /higo/i, /feige/i],
    searchKeywords: ['stemone', 'стемон', 'gamma octalactone', 'coconut', 'кокос', 'hexenol', 'гексенол', 'coumarin'],
    preferredTier: 'heart',
    ingredients: [
      {
        name: 'Stemone (Givaudan)',
        synonyms: ['Стемон'],
        inciOrCas: '22457-23-4',
        tier: 'top',
        family: 'green',
        origin: 'synthetic',
        suggestedPercent: 0.6,
        odorImpact: 460,
        substantivityHours: 32,
        averageUsePercent: '0.05% – 2%',
        reason: {
          ru: 'Характерная зелёная сочность разломленного листа инжира',
          
          
          
          
        },
      },
      {
        name: 'Gamma-Octalactone (Aldehyde C-18 base)',
        synonyms: ['Гамма-окталактон', 'Кокосовый лактон'],
        inciOrCas: '104-50-7',
        tier: 'heart',
        family: 'gourmand',
        origin: 'synthetic',
        suggestedPercent: 0.8,
        odorImpact: 240,
        substantivityHours: 140,
        averageUsePercent: '0.1% – 2.5%',
        reason: {
          ru: 'Млечный кокосово-сливочный сок спелого инжира',
          
          
          
          
        },
      },
      {
        name: 'Cis-3-Hexenol (Leaf Alcohol)',
        synonyms: ['Цис-3-гексенол'],
        inciOrCas: '928-96-1',
        tier: 'top',
        family: 'green',
        origin: 'synthetic',
        suggestedPercent: 0.2,
        odorImpact: 580,
        substantivityHours: 4,
        averageUsePercent: '0.02% – 0.5%',
        reason: {
          ru: 'Хрустящая свежесть зелёной листвы на старте',
          
          
          
          
        },
      },
      {
        name: 'Iso E Super (IFF)',
        synonyms: ['Изо Е Супер'],
        inciOrCas: '54464-57-2',
        tier: 'base',
        family: 'woody',
        origin: 'synthetic',
        suggestedPercent: 10.0,
        odorImpact: 65,
        substantivityHours: 172,
        averageUsePercent: '5% – 45%',
        reason: {
          ru: 'Сухая светлая кора инжирного дерева в базе',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'tea',
    displayLabel: {
      ru: 'Чай (чёрный, зелёный, матча)',
      
      
      
      
    },
    patterns: [/\bчай\b/i, /ча[йяею]/i, /\btea\b/i, /matcha/i, /матча/i, /эрл\s*грей/i, /earl\s*grey/i, /oolong/i, /улун/i],
    searchKeywords: ['bergamot', 'бергамот', 'hedione', 'гедион', 'linalool', 'ionone', 'ионон', 'damascenone', 'coumarin'],
    preferredTier: 'heart',
    ingredients: [
      {
        name: 'Bergamot Essential Oil FCF (Calabria)',
        synonyms: ['Бергамот Калабрия'],
        inciOrCas: '89957-91-5',
        tier: 'top',
        family: 'citrus',
        origin: 'natural',
        suggestedPercent: 8.0,
        odorImpact: 100,
        substantivityHours: 6,
        averageUsePercent: '2% – 25%',
        reason: {
          ru: 'Классический терпко-цитрусовый акцент чая Эрл Грей',
          
          
          
          
        },
      },
      {
        name: 'Hedione (Firmenich)',
        synonyms: ['Гедион'],
        inciOrCas: '24851-98-7',
        tier: 'heart',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 12.0,
        odorImpact: 55,
        substantivityHours: 72,
        averageUsePercent: '3% – 35%',
        reason: {
          ru: 'Прозрачность заваренных чайных листьев и белого чая',
          
          
          
          
        },
      },
      {
        name: 'Beta-Ionone',
        synonyms: ['Бета-ионон'],
        inciOrCas: '79-77-6',
        tier: 'heart',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 1.5,
        odorImpact: 170,
        substantivityHours: 140,
        averageUsePercent: '0.2% – 5%',
        reason: {
          ru: 'Сухая бархатистость и османтусово-древесный дух чёрного чая',
          
          
          
          
        },
      },
      {
        name: 'Guaiacwood Essential Oil',
        synonyms: ['Гваяковое дерево', 'Гваяк'],
        inciOrCas: '8016-23-7',
        tier: 'base',
        family: 'woody',
        origin: 'natural',
        suggestedPercent: 2.0,
        odorImpact: 140,
        substantivityHours: 240,
        averageUsePercent: '0.3% – 6%',
        reason: {
          ru: 'Лёгкий дымно-танинный шлейф копчёного чая и улуна',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'tobacco',
    displayLabel: {
      ru: 'Табак и сухофрукты',
      
      
      
      
    },
    patterns: [/табак/i, /сигар/i, /tobacco/i, /tabac/i, /tabak/i],
    searchKeywords: ['coumarin', 'кумарин', 'tonka', 'тонка', 'vanillin', 'ванилин', 'damascenone', 'дамасценон', 'tobacco', 'табак'],
    preferredTier: 'base',
    ingredients: [
      {
        name: 'Coumarin',
        synonyms: ['Кумарин'],
        inciOrCas: '91-64-5',
        tier: 'base',
        family: 'gourmand',
        origin: 'synthetic',
        suggestedPercent: 3.5,
        odorImpact: 165,
        substantivityHours: 280,
        averageUsePercent: '0.5% – 8%',
        reason: {
          ru: 'Сладкое пряное сено и основа трубочного табака',
          
          
          
          
        },
      },
      {
        name: 'Damascenone Total (Firmenich)',
        synonyms: ['Дамасценон'],
        inciOrCas: '23696-85-7',
        tier: 'heart',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 0.1,
        odorImpact: 850,
        substantivityHours: 140,
        averageUsePercent: '0.01% – 0.25%',
        reason: {
          ru: 'Черносливово-медовый оттенок выдержанного табачного листа',
          
          
          
          
        },
      },
      {
        name: 'Vanillin',
        synonyms: ['Ванилин'],
        inciOrCas: '121-33-5',
        tier: 'base',
        family: 'gourmand',
        origin: 'synthetic',
        suggestedPercent: 2.5,
        odorImpact: 220,
        substantivityHours: 360,
        averageUsePercent: '0.2% – 8%',
        reason: {
          ru: 'Тёплое гурманское обрамление листа табака',
          
          
          
          
        },
      },
      {
        name: 'Guaiacwood Essential Oil',
        synonyms: ['Гваяковое дерево'],
        inciOrCas: '8016-23-7',
        tier: 'base',
        family: 'woody',
        origin: 'natural',
        suggestedPercent: 3.0,
        odorImpact: 140,
        substantivityHours: 240,
        averageUsePercent: '0.5% – 8%',
        reason: {
          ru: 'Благородная дымность деревянной трубки и сигарного хьюмидора',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'coffee_cacao',
    displayLabel: {
      ru: 'Кофе, какао и шоколад',
      
      
      
      
    },
    patterns: [/кофе/i, /какао/i, /шоколад/i, /coffee/i, /espresso/i, /cacao/i, /cocoa/i, /chocolat/i],
    searchKeywords: ['coffee', 'кофе', 'cocoa', 'какао', 'vanillin', 'ванилин', 'ethyl maltol', 'patchouli'],
    preferredTier: 'base',
    ingredients: [
      {
        name: 'Coffee CO2 / Roasted Coffee Extract',
        synonyms: ['Кофе CO2', 'Экстракт кофе'],
        inciOrCas: '84650-00-0',
        tier: 'heart',
        family: 'gourmand',
        origin: 'natural',
        suggestedPercent: 1.5,
        odorImpact: 420,
        substantivityHours: 140,
        averageUsePercent: '0.1% – 3%',
        reason: {
          ru: 'Подлинный аромат свежеобжаренных зёрен эспрессо',
          
          
          
          
        },
      },
      {
        name: 'Ethyl Maltol',
        synonyms: ['Этилмальтол'],
        inciOrCas: '4940-11-8',
        tier: 'base',
        family: 'gourmand',
        origin: 'synthetic',
        suggestedPercent: 1.0,
        odorImpact: 280,
        substantivityHours: 240,
        averageUsePercent: '0.1% – 3%',
        reason: {
          ru: 'Карамелизированная сладость латте и горячего шоколада',
          
          
          
          
        },
      },
      {
        name: 'Patchouli Essential Oil (Dark Aged)',
        synonyms: ['Пачули темные'],
        inciOrCas: '8014-09-3',
        tier: 'base',
        family: 'woody',
        origin: 'natural',
        suggestedPercent: 3.5,
        odorImpact: 195,
        substantivityHours: 360,
        averageUsePercent: '0.5% – 15%',
        reason: {
          ru: 'Бархатистая какао-горчинка тёмного шоколада',
          
          
          
          
        },
      },
      {
        name: 'Vanillin',
        synonyms: ['Ванилин'],
        inciOrCas: '121-33-5',
        tier: 'base',
        family: 'gourmand',
        origin: 'synthetic',
        suggestedPercent: 2.5,
        odorImpact: 220,
        substantivityHours: 360,
        averageUsePercent: '0.2% – 8%',
        reason: {
          ru: 'Сливочная сладость, объединяющая кофе и бобы какао',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'oud_dark_wood',
    displayLabel: {
      ru: 'Уд и тёмная смолистая древесина',
      
      
      
      
    },
    patterns: [/\bуд\b/i, /\bуда\b/i, /\boud\b/i, /агаров\w*\s*дерев/i, /agarwood/i],
    searchKeywords: ['oud', 'уд', 'cypriol', 'циприол', 'nagarmotha', 'patchouli', 'пачули', 'saffron', 'шафран', 'castoreum'],
    preferredTier: 'base',
    ingredients: [
      {
        name: 'Oud Synth Base / Agarwood Replacer',
        synonyms: ['Уд база', 'Oud Assafi Base'],
        tier: 'base',
        family: 'woody',
        origin: 'base',
        suggestedPercent: 4.0,
        odorImpact: 320,
        substantivityHours: 380,
        averageUsePercent: '0.5% – 10%',
        reason: {
          ru: 'Глубокий бальзамически-древесный стержень восточного уда',
          
          
          
          
        },
      },
      {
        name: 'Cypriol / Nagarmotha Essential Oil',
        synonyms: ['Циприол', 'Нагармота'],
        inciOrCas: '68916-60-9',
        tier: 'base',
        family: 'woody',
        origin: 'natural',
        suggestedPercent: 2.5,
        odorImpact: 240,
        substantivityHours: 280,
        averageUsePercent: '0.3% – 6%',
        reason: {
          ru: 'Сухая пряно-кожаная и дымная текстура натурального агара',
          
          
          
          
        },
      },
      {
        name: 'Safraleine (Givaudan)',
        synonyms: ['Сафралеин'],
        inciOrCas: '54440-17-4',
        tier: 'heart',
        family: 'leathery',
        origin: 'synthetic',
        suggestedPercent: 0.8,
        odorImpact: 390,
        substantivityHours: 200,
        averageUsePercent: '0.1% – 3%',
        reason: {
          ru: 'Шафранно-кожаный акцент ближневосточных удов',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'lavender_fougere',
    displayLabel: {
      ru: 'Лаванда и фужер',
      
      
      
      
    },
    patterns: [/лаванд/i, /фужер/i, /lavender/i, /lavandin/i, /fougere/i, /fougère/i, /розмарин/i, /шалфей/i, /sage/i],
    searchKeywords: ['lavender', 'лаванда', 'linalyl acetate', 'линалилацетат', 'coumarin', 'кумарин', 'evernyl', 'dihydromyrcenol'],
    preferredTier: 'top',
    ingredients: [
      {
        name: 'Lavender Fine Essential Oil (High Altitude)',
        synonyms: ['Лаванда', 'Lavandula angustifolia'],
        inciOrCas: '8000-28-0',
        tier: 'top',
        family: 'green',
        origin: 'natural',
        suggestedPercent: 6.0,
        odorImpact: 120,
        substantivityHours: 14,
        averageUsePercent: '1% – 15%',
        reason: {
          ru: 'Чистый травянисто-цветочный старт прованской лаванды',
          
          
          
          
        },
      },
      {
        name: 'Linalyl Acetate',
        synonyms: ['Линалилацетат'],
        inciOrCas: '115-95-7',
        tier: 'top',
        family: 'citrus',
        origin: 'synthetic',
        suggestedPercent: 5.0,
        odorImpact: 95,
        substantivityHours: 16,
        averageUsePercent: '1% – 15%',
        reason: {
          ru: 'Шелковистая свежесть лаванды и бергамота без камфоры',
          
          
          
          
        },
      },
      {
        name: 'Coumarin',
        synonyms: ['Кумарин'],
        inciOrCas: '91-64-5',
        tier: 'base',
        family: 'gourmand',
        origin: 'synthetic',
        suggestedPercent: 2.5,
        odorImpact: 165,
        substantivityHours: 280,
        averageUsePercent: '0.5% – 8%',
        reason: {
          ru: 'Классическая фужерная база сена и бобов тонка',
          
          
          
          
        },
      },
      {
        name: 'Evernyl (Veramoss)',
        synonyms: ['Эвернил', 'Верамосс'],
        inciOrCas: '4707-47-5',
        tier: 'base',
        family: 'green',
        origin: 'synthetic',
        suggestedPercent: 2.0,
        odorImpact: 155,
        substantivityHours: 360,
        averageUsePercent: '0.3% – 5%',
        reason: {
          ru: 'Чистый барбершопный дубовый мох и глубина шипра/фужера',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'sea_marine',
    displayLabel: {
      ru: 'Море, соль и бриз',
      
      
      
      
    },
    patterns: [/мор[ея]/i, /морск/i, /соль/i, /сол[её]н/i, /бриз/i, /аквати/i, /океан/i, /\bsea\b/i, /salt/i, /marine/i, /ocean/i, /aquatic/i],
    searchKeywords: ['calone', 'калон', 'helional', 'ambroxan', 'dihydromyrcenol', 'salicylate', 'салицилат'],
    preferredTier: 'heart',
    ingredients: [
      {
        name: 'Calone 1951 (Firmenich)',
        synonyms: ['Калон'],
        inciOrCas: '28940-11-6',
        tier: 'heart',
        family: 'aquatic',
        origin: 'synthetic',
        suggestedPercent: 0.4,
        odorImpact: 640,
        substantivityHours: 168,
        averageUsePercent: '0.02% – 1.5%',
        reason: {
          ru: 'Прохладный морской бриз и свежесть прибоя',
          
          
          
          
        },
      },
      {
        name: 'Ambroxan / Ambrox Super',
        synonyms: ['Амброксан'],
        inciOrCas: '6790-58-5',
        tier: 'base',
        family: 'amber',
        origin: 'synthetic',
        suggestedPercent: 5.0,
        odorImpact: 240,
        substantivityHours: 400,
        averageUsePercent: '0.5% – 10%',
        reason: {
          ru: 'Минеральная солоноватость выбеленного морем плавника',
          
          
          
          
        },
      },
      {
        name: 'Benzyl Salicylate',
        synonyms: ['Бензилсалицилат'],
        inciOrCas: '118-58-1',
        tier: 'base',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 4.5,
        odorImpact: 45,
        substantivityHours: 180,
        averageUsePercent: '2% – 15%',
        reason: {
          ru: 'Эффект тёплого солнечного воздуха над морским берегом',
          
          
          
          
        },
      },
    ],
  },
  {
    id: 'fruits_stone',
    displayLabel: {
      ru: 'Вишня, персик, груша и фрукты',
      
      
      
      
    },
    patterns: [/вишн/i, /черешн/i, /персик/i, /абрикос/i, /груш/i, /яблок/i, /кокос/i, /манго/i, /фрукт/i, /слив/i, /cherry/i, /peach/i, /pear/i, /apple/i, /coconut/i, /mango/i, /plum/i, /fruit/i],
    searchKeywords: ['undecalactone', 'benzaldehyde', 'damascenone', 'hexyl acetate', 'raspberry', 'maltol'],
    preferredTier: 'heart',
    ingredients: [
      {
        name: 'Gamma-Undecalactone (Aldehyde C-14)',
        synonyms: ['Альдегид C-14', 'Персиковый лактон'],
        inciOrCas: '104-67-6',
        tier: 'heart',
        family: 'gourmand',
        origin: 'synthetic',
        suggestedPercent: 0.6,
        odorImpact: 220,
        substantivityHours: 160,
        averageUsePercent: '0.05% – 2%',
        reason: {
          ru: 'Бархатистая сливочная мякоть спелого персика и косточковых плодов',
          
          
          
          
        },
      },
      {
        name: 'Benzaldehyde (10%)',
        synonyms: ['Бензальдегид'],
        inciOrCas: '100-52-7',
        tier: 'top',
        family: 'gourmand',
        origin: 'synthetic',
        suggestedPercent: 0.4,
        odorImpact: 340,
        substantivityHours: 10,
        averageUsePercent: '0.02% – 1%',
        reason: {
          ru: 'Классический миндально-вишнёвый ликёрный старт косточки',
          
          
          
          
        },
      },
      {
        name: 'Damascenone Total (Firmenich)',
        synonyms: ['Дамасценон'],
        inciOrCas: '23696-85-7',
        tier: 'heart',
        family: 'floral',
        origin: 'synthetic',
        suggestedPercent: 0.08,
        odorImpact: 850,
        substantivityHours: 140,
        averageUsePercent: '0.01% – 0.2%',
        reason: {
          ru: 'Сочная винно-сливовая глубина тёмных ягод и фруктов',
          
          
          
          
        },
      },
      {
        name: 'Galaxolide (Abbalide)',
        synonyms: ['Галаксолид'],
        inciOrCas: '1222-05-5',
        tier: 'base',
        family: 'musk',
        origin: 'synthetic',
        suggestedPercent: 5.0,
        odorImpact: 80,
        substantivityHours: 360,
        averageUsePercent: '2% – 20%',
        reason: {
          ru: 'Свежий фруктово-ягодный мускус, продлевающий сочность',
          
          
          
          
        },
      },
    ],
  },
];

const STOP_WORDS = new Set([
  'и', 'в', 'во', 'на', 'с', 'со', 'к', 'ко', 'по', 'из', 'от', 'до', 'для', 'над', 'под',
  'при', 'про', 'без', 'или', 'но', 'а', 'как', 'что', 'это', 'всё', 'все', 'очень', 'слегка',
  'аромат', 'парфюм', 'композиция', 'нота', 'ноты', 'идея', 'концепция', 'аккорд', 'шлейф',
  'запах', 'духи', 'образ', 'история', 'тема', 'эффект', 'оттенок', 'звучание',
  'the', 'and', 'for', 'with', 'from', 'into', 'note', 'notes', 'scent', 'perfume', 'accord',
  'idea', 'concept', 'hint', 'touch', 'aroma', 'fragrance', 'style', 'vibe', 'like',
]);

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/ё/g, 'е').trim();
}

function findMatchingStockIngredient(
  name: string,
  inciOrCas: string | undefined,
  synonyms: string[] | undefined,
  ingredients: Ingredient[]
): Ingredient | undefined {
  const casClean = inciOrCas ? normalizeText(inciOrCas) : '';
  const nameLower = normalizeText(name);
  const shortName = nameLower.split('(')[0].trim();
  const synLowers = (synonyms || []).map(normalizeText);

  for (const ing of ingredients) {
    if (casClean && ing.inciOrCas && normalizeText(ing.inciOrCas) === casClean) {
      return ing;
    }
    const ingLower = normalizeText(ing.name);
    const ingShort = ingLower.split('(')[0].trim();
    if (
      ingLower === nameLower ||
      (shortName.length >= 4 && (ingShort === shortName || ingLower.includes(shortName) || shortName.includes(ingShort))) ||
      synLowers.some((s) => s.length >= 3 && (ingLower.includes(s) || (ing.synonyms || []).some((isyn) => normalizeText(isyn).includes(s))))
    ) {
      return ing;
    }
  }
  return undefined;
}

function findMatchingLibraryItem(
  name: string,
  inciOrCas: string | undefined,
  synonyms: string[] | undefined,
  library: LibraryIngredient[]
): LibraryIngredient | undefined {
  const casClean = inciOrCas ? normalizeText(inciOrCas) : '';
  const nameLower = normalizeText(name);
  const shortName = nameLower.split('(')[0].trim();
  const synLowers = (synonyms || []).map(normalizeText);

  for (const lib of library) {
    if (casClean && lib.inciOrCas && normalizeText(lib.inciOrCas) === casClean) {
      return lib;
    }
    const libLower = normalizeText(lib.name);
    const libShort = libLower.split('(')[0].trim();
    if (
      libLower === nameLower ||
      (shortName.length >= 4 && (libShort === shortName || libLower.includes(shortName) || shortName.includes(libShort))) ||
      synLowers.some((s) => s.length >= 3 && libLower.includes(s))
    ) {
      return lib;
    }
  }
  return undefined;
}

const RU_TO_EN_NOTE_HINTS: [RegExp, string[]][] = [
  [/цвет|флорал/i, ['floral', 'rose', 'jasmine', 'neroli', 'ylang', 'hedione']],
  [/дерев|древ/i, ['wood', 'cedar', 'sandal', 'vetiver', 'patchouli', 'iso e']],
  [/зелен|трав|лист/i, ['green', 'leaf', 'galbanum', 'fig', 'tea', 'moss']],
  [/цитрус/i, ['citrus', 'bergamot', 'lemon', 'orange', 'mandarin', 'grapefruit']],
  [/роза|роз[аеуы]/i, ['rose', 'geranium', 'citronellol', 'damascenone']],
  [/жасмин/i, ['jasmine', 'hedione', 'indole', 'benzyl acetate']],
  [/лаванд/i, ['lavender', 'lavandin', 'fougere']],
  [/инжир/i, ['fig', 'stemone', 'green']],
  [/табак/i, ['tobacco', 'coumarin', 'tonka']],
  [/кофе/i, ['coffee', 'espresso', 'cacao']],
  [/какао|шоколад/i, ['cacao', 'chocolate', 'cocoa']],
  [/чай|матча/i, ['tea', 'matcha', 'bergamot']],
  [/вишн|черешн/i, ['cherry', 'almond', 'benzaldehyde']],
  [/персик|абрикос/i, ['peach', 'apricot', 'osmanthus']],
  [/груш/i, ['pear', 'amyl']],
  [/яблок/i, ['apple', 'green']],
  [/кокос/i, ['coconut', 'lactone']],
  [/уд/i, ['oud', 'agarwood', 'cypriol']],
  [/сандал/i, ['sandal', 'sandalwood']],
  [/ирис|оррис/i, ['iris', 'orris', 'ionone']],
  [/фиалк/i, ['violet', 'ionone']],
  [/мох/i, ['oakmoss', 'moss', 'chypre', 'evernyl']],
  [/ладан|олибанум|мирр/i, ['incense', 'frankincense', 'olibanum', 'myrrh']],
  [/мор[ея]|соль|акват/i, ['marine', 'sea', 'salt', 'aquatic', 'calone']],
  [/мускус/i, ['musk', 'galaxolide', 'ambrettolide', 'habanolide']],
  [/амбр/i, ['amber', 'ambroxan', 'labdanum']],
  [/ваниль/i, ['vanilla', 'vanillin']],
  [/перец|прян/i, ['pepper', 'spice', 'cardamom', 'saffron']],
  [/кож[аеиу]|замш/i, ['leather', 'suede']],
  [/пион|ландыш|магноли|тубероз|нероли|османтус|мимоз/i, ['peony', 'muguet', 'magnolia', 'tuberose', 'neroli', 'osmanthus', 'mimosa']],
];

function buildFormulaDerivedCandidates(
  termClean: string,
  expandedTokens: string[]
): AccordIngredientTemplate[] {
  const hintTokens = new Set<string>(expandedTokens);
  for (const [rx, hints] of RU_TO_EN_NOTE_HINTS) {
    if (rx.test(termClean)) {
      hints.forEach((h) => hintTokens.add(h));
    }
  }
  const tokens = Array.from(hintTokens).filter((t) => t.length >= 3 && !STOP_WORDS.has(t));
  if (tokens.length === 0) return [];

  const matchedFormulas = STARTER_FORMULAS.filter((f) => {
    const titleHay = `${f.title.ru} ${f.description.ru}`.toLowerCase();
    return tokens.some((tok) => titleHay.includes(tok));
  }).slice(0, 24);

  if (matchedFormulas.length === 0) return [];

  const acc = new Map<
    string,
    {
      name: string;
      tier: NoteTier;
      family: OlfactoryFamilyKey;
      pcts: number[];
      aliases: string[];
    }
  >();

  for (const f of matchedFormulas) {
    const totalParts =
      f.components.reduce((sum, c) => sum + Math.max(0, c.partsPerThousand), 0) || 1000;
    for (const c of f.components) {
      if (c.tier === 'solvent') continue;
      const lower = c.name.toLowerCase();
      if (/\b(?:dpg|dipg|ethanol|alcohol|tec|ipm|dep|bb)\b/.test(lower)) continue;
      const key = lower.split('(')[0].replace(/\d+(?:[.,]\d+)?%/g, '').trim();
      if (key.length < 3) continue;
      const pct = (Math.max(0, c.partsPerThousand) / totalParts) * 100;
      const existing = acc.get(key);
      if (existing) {
        existing.pcts.push(pct);
      } else {
        acc.set(key, {
          name: c.name,
          tier: c.tier,
          family: c.family,
          pcts: [pct],
          aliases: c.aliases || [],
        });
      }
    }
  }

  return Array.from(acc.values())
    .filter((entry) => entry.pcts.length >= (matchedFormulas.length >= 4 ? 2 : 1))
    .map((entry) => {
      const sorted = [...entry.pcts].sort((a, b) => a - b);
      const medianPct = sorted[Math.floor(sorted.length / 2)] || 2;
      const clampedPct = Math.min(22, Math.max(0.1, Number(medianPct.toFixed(2))));
      return {
        name: entry.name,
        synonyms: entry.aliases,
        tier: entry.tier,
        family: entry.family,
        origin: 'synthetic' as IngredientOrigin,
        suggestedPercent: clampedPct,
        reason: {
          ru: `Встречается в ${entry.pcts.length} из ${matchedFormulas.length} релевантных формул каталога (~${clampedPct}%)`,
          
          
          
          
        },
        _count: entry.pcts.length,
        _med: clampedPct,
      };
    })
    .sort((a, b) => b._count - a._count || b._med - a._med)
    .slice(0, 8)
    .map(({ _count: _c, _med: _m, ...rest }) => rest);
}

function buildSuggestionsForTerm(
  rawTerm: string,
  preferredTier: 'top' | 'heart' | 'base' | 'concept',
  matchedThesaurus: AccordThesaurusEntry | undefined,
  ingredients: Ingredient[],
  library: LibraryIngredient[],
  language: AppLanguage
): SuggestedIngredientItem[] {
  const results = new Map<string, SuggestedIngredientItem>();
  const termClean = normalizeText(rawTerm);
  const translatedHints: string[] = [];
  for (const [rx, hints] of RU_TO_EN_NOTE_HINTS) {
    if (rx.test(termClean)) {
      translatedHints.push(...hints);
    }
  }
  const searchTerms = Array.from(
    new Set([
      termClean,
      ...termClean.split(/\s+/).filter((w) => w.length >= 3 && !STOP_WORDS.has(w)),
      ...(matchedThesaurus?.searchKeywords.map(normalizeText) || []),
      ...translatedHints.map(normalizeText),
    ])
  ).filter(Boolean);

  const addCandidate = (candidate: SuggestedIngredientItem) => {
    const key = normalizeText(candidate.name).split('(')[0].trim();
    const existing = results.get(key);
    if (!existing) {
      results.set(key, candidate);
      return;
    }
    // Prefer higher score or in-stock details
    if (candidate.score > existing.score || (!existing.stockIngredient && candidate.stockIngredient)) {
      results.set(key, {
        ...existing,
        ...candidate,
        score: Math.max(existing.score, candidate.score),
        stockIngredient: candidate.stockIngredient || existing.stockIngredient,
        inStockGrams: candidate.stockIngredient ? candidate.inStockGrams : existing.inStockGrams,
        isInStock: candidate.isInStock || existing.isInStock,
        libraryItem: candidate.libraryItem || existing.libraryItem,
        reason: candidate.reason.length >= existing.reason.length ? candidate.reason : existing.reason,
      });
    }
  };

  // 1. Curated perfumery accord knowledge base (cross-referenced with live Stock & Library!)
  if (matchedThesaurus) {
    matchedThesaurus.ingredients.forEach((tpl, idx) => {
      const stockIng = findMatchingStockIngredient(tpl.name, tpl.inciOrCas, tpl.synonyms, ingredients);
      const libItem = findMatchingLibraryItem(tpl.name, tpl.inciOrCas, tpl.synonyms, library);
      const passport = getMaterialScentPassport({
        name: stockIng?.name || tpl.name,
        inciOrCas: stockIng?.inciOrCas || tpl.inciOrCas,
        synonyms: tpl.synonyms,
        family: stockIng?.family || tpl.family,
        tier: stockIng?.tier || tpl.tier,
        origin: stockIng?.origin || tpl.origin,
        odorImpact: stockIng?.odorImpact ?? tpl.odorImpact,
        substantivityHours: stockIng?.substantivityHours ?? tpl.substantivityHours,
        averageUsePercent: stockIng?.averageUsePercent ?? tpl.averageUsePercent,
        scentBreakdown: stockIng?.scentBreakdown,
        olfactoryNotes: stockIng?.olfactoryNotes,
      });
      const stockVal = stockIng ? getIngredientStockGrams(stockIng) : null;
      const isInStock = Boolean(
        stockIng && stockIng.status === 'in_stock' && (stockVal === null || stockVal > 0)
      );
      addCandidate({
        id: `tpl-${matchedThesaurus.id}-${idx}`,
        name: stockIng?.name || tpl.name,
        inciOrCas: stockIng?.inciOrCas || tpl.inciOrCas,
        tier: stockIng?.tier || tpl.tier,
        family: stockIng?.family || tpl.family,
        origin: stockIng?.origin || tpl.origin,
        reason: tr(language, tpl.reason),
        suggestedPercent: tpl.suggestedPercent,
        odorImpact: passport.odorImpact,
        substantivityHours: passport.substantivityHours,
        averageUsePercent: passport.averageUsePercent,
        scentBreakdown: passport.scentBreakdown,
        stockIngredient: stockIng,
        inStockGrams: stockVal,
        isInStock,
        libraryItem: libItem,
        score: 120 - idx * 4 + (isInStock ? 8 : 0),
      });
    });
  }

  // 1b. Real catalog formula-mined accord ingredients (978 formulas & sketches)
  const catalogCandidates = buildFormulaDerivedCandidates(termClean, searchTerms);
  catalogCandidates.forEach((tpl, idx) => {
    const stockIng = findMatchingStockIngredient(tpl.name, tpl.inciOrCas, tpl.synonyms, ingredients);
    const libItem = findMatchingLibraryItem(tpl.name, tpl.inciOrCas, tpl.synonyms, library);
    const passport = getMaterialScentPassport({
      name: stockIng?.name || tpl.name,
      inciOrCas: stockIng?.inciOrCas || tpl.inciOrCas,
      synonyms: tpl.synonyms,
      family: stockIng?.family || tpl.family,
      tier: stockIng?.tier || tpl.tier,
      origin: stockIng?.origin || tpl.origin,
      odorImpact: stockIng?.odorImpact,
      substantivityHours: stockIng?.substantivityHours,
      averageUsePercent: stockIng?.averageUsePercent,
      scentBreakdown: stockIng?.scentBreakdown,
      olfactoryNotes: stockIng?.olfactoryNotes,
    });
    const stockVal = stockIng ? getIngredientStockGrams(stockIng) : null;
    const isInStock = Boolean(
      stockIng && stockIng.status === 'in_stock' && (stockVal === null || stockVal > 0)
    );
    addCandidate({
      id: `cat-${idx}-${tpl.name}`,
      name: stockIng?.name || tpl.name,
      inciOrCas: stockIng?.inciOrCas || tpl.inciOrCas,
      tier: stockIng?.tier || tpl.tier,
      family: stockIng?.family || tpl.family,
      origin: stockIng?.origin || tpl.origin,
      reason: tr(language, tpl.reason),
      suggestedPercent: tpl.suggestedPercent,
      odorImpact: passport.odorImpact,
      substantivityHours: passport.substantivityHours,
      averageUsePercent: passport.averageUsePercent,
      scentBreakdown: passport.scentBreakdown,
      stockIngredient: stockIng,
      inStockGrams: stockVal,
      isInStock,
      libraryItem: libItem,
      score: 96 - idx * 3 + (isInStock ? 10 : 0),
    });
  });

  // 2. Live search across Studio Stock / Catalog
  for (const ing of ingredients) {
    if (ing.tier === 'solvent') continue;
    const haystack = normalizeText(
      `${ing.name} ${(ing.synonyms || []).join(' ')} ${ing.bottleLabel || ''} ${ing.olfactoryNotes || ''} ${(ing.tags || []).join(' ')} ${(ing.scentBreakdown || []).map((b) => b.facet).join(' ')}`
    );
    let hits = 0;
    for (const kw of searchTerms) {
      if (kw.length >= 3 && haystack.includes(kw)) {
        hits += kw === termClean ? 3 : 1;
      }
    }
    if (hits > 0) {
      const passport = getMaterialScentPassport(ing);
      const stockVal = getIngredientStockGrams(ing);
      const isInStock = ing.status === 'in_stock' && (stockVal === null || stockVal > 0);
      addCandidate({
        id: `stock-${ing.id}`,
        name: ing.name,
        inciOrCas: ing.inciOrCas,
        tier: ing.tier,
        family: ing.family,
        origin: ing.origin,
        reason:
          ing.olfactoryNotes ||
          passport.scentDescription ||
          tr(language, {
            ru: 'Совпадение по каталогу мастерской',
            
            
            
            
          }),
        suggestedPercent: ing.tier === 'top' ? 3 : ing.tier === 'heart' ? 4 : 5,
        odorImpact: passport.odorImpact,
        substantivityHours: passport.substantivityHours,
        averageUsePercent: passport.averageUsePercent,
        scentBreakdown: passport.scentBreakdown,
        stockIngredient: ing,
        inStockGrams: stockVal,
        isInStock,
        score: 75 + hits * 15 + (isInStock ? 10 : 0) + (preferredTier === ing.tier ? 5 : 0),
      });
    }
  }

  // 3. Live search across Essence Library
  for (const lib of library) {
    if (lib.tier === 'solvent') continue;
    const haystack = normalizeText(
      `${lib.name} ${(lib.synonyms || []).join(' ')} ${lib.scentDescription || ''} ${lib.properties || ''} ${(lib.scentBreakdown || []).map((b) => b.facet).join(' ')}`
    );
    let hits = 0;
    for (const kw of searchTerms) {
      if (kw.length >= 3 && haystack.includes(kw)) {
        hits += kw === termClean ? 3 : 1;
      }
    }
    if (hits > 0) {
      const stockIng = findMatchingStockIngredient(lib.name, lib.inciOrCas, lib.synonyms, ingredients);
      const passport = getMaterialScentPassport(lib);
      const stockVal = stockIng ? getIngredientStockGrams(stockIng) : null;
      const isInStock = Boolean(
        stockIng && stockIng.status === 'in_stock' && (stockVal === null || stockVal > 0)
      );
      addCandidate({
        id: `lib-${lib.id}`,
        name: lib.name,
        inciOrCas: lib.inciOrCas,
        tier: lib.tier,
        family: lib.family,
        origin: lib.origin,
        reason: lib.scentDescription || lib.properties || '',
        suggestedPercent: lib.tier === 'top' ? 3 : lib.tier === 'heart' ? 4 : 5,
        odorImpact: passport.odorImpact,
        substantivityHours: passport.substantivityHours,
        averageUsePercent: passport.averageUsePercent,
        scentBreakdown: passport.scentBreakdown,
        stockIngredient: stockIng,
        inStockGrams: stockVal,
        isInStock,
        libraryItem: lib,
        score: 70 + hits * 14 + (isInStock ? 8 : 0),
      });
    }
  }

  // 4. Live search across Fraterworks Reference Database
  for (const fw of FRATERWORKS_REFERENCE_MATERIALS) {
    const haystack = normalizeText(
      `${fw.name} ${fw.synonyms.join(' ')} ${fw.scentDescription} ${fw.scentBreakdown.map((b) => b.facet).join(' ')}`
    );
    let hits = 0;
    for (const kw of searchTerms) {
      if (kw.length >= 3 && haystack.includes(kw)) {
        hits += kw === termClean ? 3 : 1;
      }
    }
    if (hits > 0) {
      const stockIng = findMatchingStockIngredient(fw.name, fw.inciOrCas, fw.synonyms, ingredients);
      const stockVal = stockIng ? getIngredientStockGrams(stockIng) : null;
      const isInStock = Boolean(
        stockIng && stockIng.status === 'in_stock' && (stockVal === null || stockVal > 0)
      );
      addCandidate({
        id: `fw-${fw.id}`,
        name: fw.name,
        inciOrCas: fw.inciOrCas,
        tier: fw.tier,
        family: fw.family,
        origin: fw.origin,
        reason: fw.scentDescription,
        suggestedPercent: fw.odorImpact >= 450 ? 0.5 : fw.tier === 'top' ? 3 : 5,
        odorImpact: fw.odorImpact,
        substantivityHours: fw.substantivityHours,
        averageUsePercent: fw.averageUsePercent,
        scentBreakdown: fw.scentBreakdown,
        stockIngredient: stockIng,
        inStockGrams: stockVal,
        isInStock,
        score: 65 + hits * 12 + (isInStock ? 8 : 0),
      });
    }
  }

  return Array.from(results.values()).sort((a, b) => b.score - a.score);
}

export function buildProjectSuggestedNoteGroups(
  project: PerfumeProject | null | undefined,
  ingredients: Ingredient[],
  library: LibraryIngredient[],
  language: AppLanguage
): ExtractedNoteGroup[] {
  if (!project) return [];

  const groups: ExtractedNoteGroup[] = [];
  const seenKeys = new Set<string>();

  const registerGroup = (
    rawLabel: string,
    tier: 'top' | 'heart' | 'base' | 'concept',
    source: SuggestionNoteSource,
    matchedThesaurus?: AccordThesaurusEntry
  ) => {
    const cleanLabel = rawLabel.trim();
    if (!cleanLabel) return;
    const dedupKey = matchedThesaurus ? `acc:${matchedThesaurus.id}` : `txt:${normalizeText(cleanLabel)}`;
    if (seenKeys.has(dedupKey)) return;
    seenKeys.add(dedupKey);

    const suggestions = buildSuggestionsForTerm(
      cleanLabel,
      tier,
      matchedThesaurus,
      ingredients,
      library,
      language
    );

    if (suggestions.length > 0 || source !== 'idea') {
      groups.push({
        id: `${source}-${groups.length}-${dedupKey}`,
        label: cleanLabel.charAt(0).toUpperCase() + cleanLabel.slice(1),
        tier,
        source,
        suggestions,
      });
    }
  };

  // 1. Parse explicit desiredNotes (Top, Heart, Base)
  const desiredBuckets: Array<{
    raw: string | undefined;
    tier: 'top' | 'heart' | 'base';
    source: SuggestionNoteSource;
  }> = [
    { raw: project.desiredNotes?.top, tier: 'top', source: 'desired_top' },
    { raw: project.desiredNotes?.heart, tier: 'heart', source: 'desired_heart' },
    { raw: project.desiredNotes?.base, tier: 'base', source: 'desired_base' },
  ];

  for (const bucket of desiredBuckets) {
    const tokens = (bucket.raw || '')
      .split(/[,;/\n+·]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);
    for (const token of tokens) {
      const matched = ACCORD_THESAURUS.find((entry) =>
        entry.patterns.some((rx) => rx.test(token))
      );
      registerGroup(token, bucket.tier, bucket.source, matched);
    }
  }

  // 2. Parse structured olfactoryMap notes (Top, Heart, Base) strictly from notes (not idea/inspiration prose)
  const mapBuckets: Array<{
    notes: Array<{ name: string }> | undefined;
    tier: 'top' | 'heart' | 'base';
    source: SuggestionNoteSource;
  }> = [
    { notes: project.olfactoryMap?.topNotes, tier: 'top', source: 'desired_top' },
    { notes: project.olfactoryMap?.heartNotes, tier: 'heart', source: 'desired_heart' },
    { notes: project.olfactoryMap?.baseNotes, tier: 'base', source: 'desired_base' },
  ];

  for (const bucket of mapBuckets) {
    for (const item of bucket.notes || []) {
      const cleanName = (item.name || '').trim();
      if (cleanName.length < 2) continue;
      const matched = ACCORD_THESAURUS.find((entry) =>
        entry.patterns.some((rx) => rx.test(cleanName))
      );
      registerGroup(cleanName, bucket.tier, bucket.source, matched);
    }
  }

  return groups;
}

export function buildAdHocNoteSuggestions(
  customQuery: string,
  ingredients: Ingredient[],
  library: LibraryIngredient[],
  language: AppLanguage
): ExtractedNoteGroup | null {
  const clean = customQuery.trim();
  if (clean.length < 2) return null;
  const matchedAcc = ACCORD_THESAURUS.find((entry) =>
    entry.patterns.some((rx) => rx.test(clean))
  );
  const suggestions = buildSuggestionsForTerm(
    clean,
    matchedAcc?.preferredTier || 'concept',
    matchedAcc,
    ingredients,
    library,
    language
  );
  return {
    id: `adhoc-${normalizeText(clean)}`,
    label: clean.charAt(0).toUpperCase() + clean.slice(1),
    tier: matchedAcc?.preferredTier || 'concept',
    source: 'idea',
    suggestions,
  };
}

export function isSuggestionInFormula(
  item: SuggestedIngredientItem,
  components: FormulaComponent[]
): boolean {
  const targetShort = normalizeText(item.name).split('(')[0].trim();
  return components.some((c) => {
    if (item.stockIngredient && c.ingredientId === item.stockIngredient.id) return true;
    const compShort = normalizeText(c.name).split('(')[0].trim();
    return (
      compShort === targetShort ||
      (targetShort.length >= 4 && (compShort.includes(targetShort) || targetShort.includes(compShort)))
    );
  });
}

export function computeSuggestedWeightGrams(
  item: SuggestedIngredientItem,
  targetConcentrateGrams: number
): number {
  const base = targetConcentrateGrams > 0 ? targetConcentrateGrams : 10;
  const pct = Math.max(0.05, Math.min(40, item.suggestedPercent || 3));
  return Math.max(0.02, Number(((pct / 100) * base).toFixed(2)));
}

export interface ParsedDosageRange {
  minPct: number;
  recPct: number;
  maxPct: number;
}

export function parseDosageRange(
  averageUsePercent?: string,
  fallbackPct = 3,
  ifraLimitPercent?: number
): ParsedDosageRange {
  let minPct = Math.max(0.05, Number((fallbackPct * 0.4).toFixed(2)));
  let maxPct = Math.min(100, Number((fallbackPct * 2.2).toFixed(2)));
  let recPct = fallbackPct;

  if (averageUsePercent) {
    const nums = averageUsePercent
      .replace(/,/g, '.')
      .match(/\d+(?:\.\d+)?/g)
      ?.map(Number)
      .filter((n) => Number.isFinite(n) && n > 0);
    if (nums && nums.length >= 2) {
      minPct = nums[0];
      maxPct = nums[1];
      recPct = Number(((minPct + maxPct) * 0.35 + minPct * 0.3).toFixed(2));
      if (recPct < minPct) recPct = minPct;
      if (recPct > maxPct) recPct = maxPct;
    } else if (nums && nums.length === 1) {
      minPct = Number((nums[0] * 0.5).toFixed(2));
      recPct = nums[0];
      maxPct = Number((nums[0] * 1.5).toFixed(2));
    }
  }

  if (ifraLimitPercent !== undefined && ifraLimitPercent > 0) {
    maxPct = Math.min(maxPct, ifraLimitPercent);
    if (recPct > maxPct) recPct = maxPct;
    if (minPct > maxPct) minPct = Number((maxPct * 0.5).toFixed(2));
  }

  const clean = (v: number) => (v < 0.1 ? Number(v.toFixed(2)) : Number(v.toFixed(1)));
  return {
    minPct: clean(Math.max(0.01, minPct)),
    recPct: clean(Math.max(0.01, recPct)),
    maxPct: clean(Math.max(0.02, maxPct)),
  };
}

export interface FormulaDosageRecommendation {
  component: FormulaComponent;
  currentPercent: number;
  rangeText: string;
  minPct: number;
  recPct: number;
  maxPct: number;
  ifraLimitPercent?: number;
  odorImpact: number;
  substantivityHours: number;
  status: 'low' | 'optimal' | 'high' | 'ifra_risk';
}

export function buildFormulaDosageRecommendations(
  components: FormulaComponent[],
  targetConcentrateGrams: number,
  ingredients: Ingredient[],
  library: LibraryIngredient[],
  targetConcentration: PerfumeProject['targetConcentration'] = 'EDP'
): FormulaDosageRecommendation[] {
  const baseGrams = targetConcentrateGrams > 0 ? targetConcentrateGrams : 10;
  const concTargetPct =
    (CONCENTRATION_TARGET_PERCENT[targetConcentration] ?? CONCENTRATION_TARGET_PERCENT.EDP)
      .defaultPct || 15;

  return components
    .filter((c) => c.tier !== 'solvent')
    .map((comp) => {
      const passport = resolveComponentPassport(comp, ingredients, library);
      const ifraStd = resolveIfraStandard({
        name: comp.name,
        inciOrCas: passport.inciOrCas,
      });
      const ifraLimitPercent =
        ifraStd !== undefined ? ifraStd.category4LimitPercent : passport.ifraLimitPercent;
      const dilutionFrac = Math.min(100, Math.max(0.1, comp.dilutionPercent || 100)) / 100;

      // Convert finished-product IFRA Cat. 4 limit (% pure in finished perfume)
      // to maximum allowable % of this component (at its dilution) inside the concentrate.
      const maxConcentratePctByIfra =
        ifraLimitPercent !== undefined
          ? ifraLimitPercent <= 0
            ? 0
            : Math.min(
                100,
                Number(((ifraLimitPercent * (100 / concTargetPct)) / dilutionFrac).toFixed(2))
              )
          : undefined;

      const currentPercent = Number(((comp.weightGrams / baseGrams) * 100).toFixed(2));
      const pctInFinished =
        currentPercent * dilutionFrac * (concTargetPct / 100);

      const { minPct, recPct, maxPct } = parseDosageRange(
        passport.averageUsePercent,
        comp.tier === 'top' ? 3 : comp.tier === 'heart' ? 4 : 5,
        maxConcentratePctByIfra
      );

      const isBanned =
        ifraStd?.status === 'prohibited' ||
        ifraStd?.status === 'eu_banned' ||
        ifraLimitPercent === 0;

      let status: FormulaDosageRecommendation['status'] = 'optimal';
      if (isBanned ? comp.weightGrams > 0 : ifraLimitPercent !== undefined && pctInFinished > ifraLimitPercent + 0.001) {
        status = 'ifra_risk';
      } else if (currentPercent > maxPct + 0.05) {
        status = 'high';
      } else if (currentPercent + 0.05 < minPct) {
        status = 'low';
      }

      return {
        component: comp,
        currentPercent,
        rangeText: passport.averageUsePercent || `${minPct}% – ${maxPct}%`,
        minPct,
        recPct,
        maxPct,
        ifraLimitPercent,
        odorImpact: passport.odorImpact,
        substantivityHours: passport.substantivityHours,
        status,
      };
    });
}

