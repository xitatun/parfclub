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
      en: 'Gunpowder & Smoke',
      it: 'Polvere da sparo e fumo',
      es: 'Pólvora y humo',
      de: 'Schießpulver & Rauch',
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
          en: 'Pyrogenic smoky core: creates charred soot, ember, and spent cartridge realism',
          it: 'Cuore pirogenico affumicato: ricrea fuliggine e bossolo bruciato',
          es: 'Núcleo pirogénico ahumado: aporta hollín y pólvora quemada',
          de: 'Pyrogener Rauchkern: erzeugt Ruß, Glut und verbrannte Patrone',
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
          en: 'Dry smoky phenolic wood simulating smoldering fuse and hot barrel',
          it: 'Legno fenolico secco e fumoso per miccia ardente',
          es: 'Madera fenólica seca y ahumada de mecha ardiente',
          de: 'Trocken-rauchiges Phenolholz für glimmende Lunte',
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
          en: 'Burnt paper, toasted ash, and sulfurous gunpowder spark facet',
          it: 'Nota di carta bruciata e scintilla sulfurea',
          es: 'Facetas de papel quemado y chispa sulfurosa',
          de: 'Verbranntes Papier und schwefelige Funkennote',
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
          en: 'Warm leathery-saffron spice adding dry metallic gunpowder depth',
          it: 'Speziatura cuoio-zafferano per profondità secca e minerale',
          es: 'Especia de cuero y azafrán para profundidad seca de pólvora',
          de: 'Leder-Safran-Würze für trockene Schießpulvertiefe',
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
          en: 'Cold flint-mineral, bitter earthy vetiver-leather contrast',
          it: 'Contrasto minerale di selce e cuoio amaro',
          es: 'Contraste mineral de pedernal y cuero amargo',
          de: 'Kalter Feuerstein-Mineral- und Bitterleder-Kontrast',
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
          en: 'Sharp dry crackle and peppery burst on initial application',
          it: 'Scintilla speziata secca e vibrante in apertura',
          es: 'Chispa seca y picante en la salida',
          de: 'Scharfes, trockenes Knistern im Auftakt',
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
          en: 'Cold metallic gunmetal gleam and crisp ozonic lift',
          it: 'Bagliore metallico freddo di acciaio e aria ozonica',
          es: 'Brillo metálico frío de acero y aire ozónico',
          de: 'Kalter Stahlglanz und ozonische Frische',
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
          en: 'Earthy-smoky root base anchoring soot and mineral facets',
          it: 'Base terrosa e affumicata che lega le note minerali',
          es: 'Base terrosa y ahumada que fija las notas minerales',
          de: 'Erdig-rauchige Wurzelbasis für mineralische Tiefe',
        },
      },
    ],
  },
  {
    id: 'pomegranate',
    displayLabel: {
      ru: 'Гранат',
      en: 'Pomegranate',
      it: 'Melograno',
      es: 'Granada',
      de: 'Granatapfel',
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
          en: 'Rich ruby berry wine & jammy depth of ripe pomegranate arils',
          it: 'Profondità fruttata di vino rosso e chicchi di melograno maturi',
          es: 'Profundidad frutal de vino tinto y granos de granada madura',
          de: 'Rubinrote Beeren-Wein-Tiefe reifer Granatapfelkerne',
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
          en: 'Juicy dark-red tartness and crisp berry skin acidity',
          it: 'Acidità succosa e leggermente astringente del succo di melograno',
          es: 'Acidez jugosa y astringente del zumo de granada',
          de: 'Saftig-herbe Säure frischen Granatapfelsafts',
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
          en: 'Sparkling crimson berry brightness and dry tannic rind nuance',
          it: 'Vivacità di bacche rosa e sfumatura tannica della buccia',
          es: 'Brillo de bayas rojas y matiz tánico de la cáscara',
          de: 'Spritzige rote Beerenfrische und trockene Schalennote',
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
          en: 'Sweet red-berry pulp rounding sharp tart facets',
          it: 'Polpa dolce di frutti rossi che arrotonda l’acidità',
          es: 'Pulpa dulce de frutos rojos que suaviza la acidez',
          de: 'Süßes rotes Fruchtfleisch zum Abrunden der Säure',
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
          en: 'Crisp tart rhubarb crunch of pomegranate white pith',
          it: 'Freschezza croccante e aspra di rabarbaro della membrana bianca',
          es: 'Crujiente acidez de ruibarbo de la membrana blanca',
          de: 'Knackig-herbe Rhabarberfrische der weißen Fruchthaut',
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
          en: 'Bright glossy red-fruit sheen in heart notes',
          it: 'Lucentezza fruttata rossa brillante nel cuore',
          es: 'Brillo frutal rojo luminoso en el corazón',
          de: 'Strahlender roter Fruchtglanz im Herzen',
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
          en: 'Clean white musk with natural blackberry & ruby fruit undertone',
          it: 'Muschio pulito con sfumatura naturale di mora e frutti rossi',
          es: 'Almizcle limpio con matiz natural de mora y frutos rojos',
          de: 'Reiner Moschus mit natürlicher Brombeer- und Beerennote',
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
          en: 'Cool metallic rosy lift giving crisp jewel-like radiance',
          it: 'Tocco rosato freddo e metallico di grande freschezza',
          es: 'Toque rosado frío y metálico muy luminoso',
          de: 'Kühler metallischer Rosenschimmer',
        },
      },
    ],
  },
  {
    id: 'rain_petrichor',
    displayLabel: {
      ru: 'Дождь и петрикор',
      en: 'Rain & Petrichor',
      it: 'Pioggia e petricore',
      es: 'Lluvia y petricor',
      de: 'Regen & Petrichor',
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
          en: 'Signature molecule of wet earth and pavement right after rain',
          it: 'Molecola della terra bagnata e dell’asfalto dopo la pioggia',
          es: 'Molécula clave de tierra mojada tras la lluvia',
          de: 'Schlüsselmolekül für nasse Erde nach dem Regen',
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
          en: 'Cool ozonic transparency and airy rain-washed freshness',
          it: 'Trasparenza fresca di aria umida e acqua piovana',
          es: 'Transparencia fresca de aire húmedo y agua de lluvia',
          de: 'Kühle ozonische Transparenz und Regenfrische',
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
          en: 'Crisp rain-drenched foliage and crushed green leaf burst',
          it: 'Freschezza di foglie e erba bagnate dalla pioggia',
          es: 'Frescor de hojas y hierba mojadas por la lluvia',
          de: 'Frische regenfeuchter Blätter und Gräser',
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
          en: 'Mineral wet-stone sillage and crisp longevity',
          it: 'Scia minerale di pietra bagnata',
          es: 'Estela mineral de piedra húmeda',
          de: 'Mineralischer Nachhall wie nasser Stein',
        },
      },
    ],
  },
  {
    id: 'cedar',
    displayLabel: {
      ru: 'Кедр',
      en: 'Cedarwood',
      it: 'Legno di cedro',
      es: 'Cedro',
      de: 'Zedernholz',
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
          en: 'Velvety transparent cedarwood giving radiance and lift',
          it: 'Cedro vellutato e trasparente ad alta diffusione',
          es: 'Cedro aterciopelado y transparente con gran difusión',
          de: 'Samtig-transparentes Zedernholz mit großer Strahlkraft',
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
          en: 'Warm dry pencil-shaving cedar core with smooth amber depth',
          it: 'Cuore legnoso caldo di cedro con sfumatura ambrata',
          es: 'Núcleo cálido y seco de madera de cedro',
          de: 'Warmer Bleistiftholz-Zedernkern mit tiefer Fixierung',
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
          en: 'Natural resinous cedar oil adding authentic woody body',
          it: 'Olio essenziale naturale di cedro per corpo legnoso',
          es: 'Aceite esencial natural de cedro para cuerpo amaderado',
          de: 'Natürliches Zedernöl für authentische Holzstruktur',
        },
      },
    ],
  },
  {
    id: 'leather',
    displayLabel: {
      ru: 'Кожа и замша',
      en: 'Leather & Suede',
      it: 'Cuoio e camoscio',
      es: 'Cuero y ante',
      de: 'Leder & Wildleder',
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
          en: 'Supple glove suede leather without harsh smoky edges',
          it: 'Camoscio morbido da guanto senza asprezza',
          es: 'Ante suave de guante sin asperezas',
          de: 'Geschmeidiges Handschuh-Wildleder ohne Schärfe',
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
          en: 'Warm resinous-amber backbone for antique saddle leather',
          it: 'Base ambrata balsamica per cuoio antico',
          es: 'Fondo ambarino balsámico para cuero antiguo',
          de: 'Warme balsamische Basis für antikes Leder',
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
          en: 'Classic dry green-earthy Cuir de Russie leather character',
          it: 'Carattere classico e secco di Cuir de Russie',
          es: 'Carácter seco clásico de cuero Cuir de Russie',
          de: 'Klassischer trockener Cuir-de-Russie-Ledercharakter',
        },
      },
    ],
  },
  {
    id: 'metal',
    displayLabel: {
      ru: 'Металл и сталь',
      en: 'Metallic & Steel',
      it: 'Metallo e acciaio',
      es: 'Metal y acero',
      de: 'Metall & Stahl',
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
          en: 'Distinct cold metallic sheen with crisp geranium-iron facet',
          it: 'Riflesso metallico freddo e leggermente ferroso',
          es: 'Brillo metálico frío con matiz férrico limpio',
          de: 'Kühler metallischer Glanz mit feiner Eisennote',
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
          en: 'Crisp metallic aldehyde clarity and cold steel sharpness',
          it: 'Nitidezza aldeidica e freddezza d’acciaio',
          es: 'Claridad aldehídica fría de acero pulido',
          de: 'Klare Aldehydschärfe wie polierter Stahl',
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
          en: 'Radiant sandalwood molecule with bright metallic rose undertone',
          it: 'Sandalo molecolare con brillante sottotono metallico rosato',
          es: 'Sándalo molecular con matiz rosado-metálico brillante',
          de: 'Strahlendes Sandelholz mit metallischem Rosé-Unterton',
        },
      },
    ],
  },
  {
    id: 'citrus_bergamot',
    displayLabel: {
      ru: 'Цитрус и бергамот',
      en: 'Citrus & Bergamot',
      it: 'Agrumi e bergamotto',
      es: 'Cítricos y bergamota',
      de: 'Zitrus & Bergamotte',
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
          en: 'Sparkling Calabrian bergamot zest with Earl Grey floral elegance',
          it: 'Scorza frizzante di bergamotto con sfumatura floreale',
          es: 'Ralladura chispeante de bergamota con matiz floral',
          de: 'Spritzige kalabrische Bergamotte mit floraler Eleganz',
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
          en: 'Extends citrus radiance smoothly into the heart',
          it: 'Prolunga la freschezza agrumata nel cuore della formula',
          es: 'Prolonga el frescor cítrico hacia el corazón',
          de: 'Verlängert die Zitrusfrische weich ins Herz',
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
          en: 'Radiant airy jasmine-citrus lift opening up top notes',
          it: 'Luminosità trasparente di gelsomino e agrumi',
          es: 'Luminosidad aérea de jazmín y cítricos',
          de: 'Strahlende Jasmin-Zitrus-Transparenz',
        },
      },
    ],
  },
  {
    id: 'rose_floral',
    displayLabel: {
      ru: 'Роза и цветы',
      en: 'Rose & Floral',
      it: 'Rosa e fiori',
      es: 'Rosa y flores',
      de: 'Rose & Blüten',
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
          en: 'Fills floral accords with radiant petal volume and airiness',
          it: 'Dona volume, aria e luce naturale al bouquet floreale',
          es: 'Aporta volumen, difusión y frescor de pétalos al bouquet',
          de: 'Verleiht Blütenakkorden Volumen, Luftigkeit und Strahlkraft',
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
          en: 'Velvety honey-fruit depth of rich Bulgarian rose absolute',
          it: 'Ricchezza vellutata e fruttata della rosa bulgara',
          es: 'Profundidad aterciopelada de rosa búlgara',
          de: 'Samtig-fruchtige Tiefe bulgarischer Rose',
        },
      },
    ],
  },
  {
    id: 'amber_vanilla',
    displayLabel: {
      ru: 'Амбра, смолы и ваниль',
      en: 'Amber, Resins & Vanilla',
      it: 'Ambra, resine e vaniglia',
      es: 'Ámbar, resinas y vainilla',
      de: 'Amber, Harze & Vanille',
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
          en: 'Creamy warm vanilla backbone anchoring oriental & amber bases',
          it: 'Dolcezza calda e cremosa per basi orientali e ambrate',
          es: 'Dulzor cremoso cálido que estructura bases ambarinas',
          de: 'Cremige Vanillewärme für runde Amber-Basen',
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
          en: 'Deep balsamic amber resin binding vanilla, wood, and smoke',
          it: 'Resina balsamica profonda per accordi ambrati',
          es: 'Resina balsámica profunda que une vainilla y madera',
          de: 'Tiefe balsamische Harzbasis für echte Amber-Akkorde',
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
          en: 'Modern radiant ambergris diffusion without heaviness',
          it: 'Struttura moderna di ambra grigia ad alta scia',
          es: 'Estructura moderna de ámbar gris de larga estela',
          de: 'Moderne Ambergris-Strahlkraft ohne Schwere',
        },
      },
    ],
  },
  {
    id: 'spices_pepper',
    displayLabel: {
      ru: 'Пряности и перец',
      en: 'Spices & Pepper',
      it: 'Spezie e pepe',
      es: 'Especias y pimienta',
      de: 'Gewürze & Pfeffer',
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
          en: 'Effervescent top spice with crisp berry-juniper sparkle',
          it: 'Spezia frizzante di apertura con sfumatura di bacche',
          es: 'Especia chispeante de salida con matiz de bayas',
          de: 'Spritzige Kopfgewürznote mit Beerenfrische',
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
          en: 'Spiced cardamom-pine wood musk with warm diffusion',
          it: 'Muschio legnoso caldo con accenti di cardamomo',
          es: 'Almizcle amaderado especiado con matiz de cardamomo',
          de: 'Würziger Kardamom-Holz-Moschus mit weicher Wärme',
        },
      },
    ],
  },
  {
    id: 'green_herbs',
    displayLabel: {
      ru: 'Зелень, травы и чай',
      en: 'Greens, Herbs & Tea',
      it: 'Verde, erbe e tè',
      es: 'Verde, hierbas y té',
      de: 'Grün, Kräuter & Tee',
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
          en: 'Realistic freshly crushed green leaf & cut grass top',
          it: 'Esplosione verde realistica di foglie spezzate',
          es: 'Frescor realista de hojas verdes recién cortadas',
          de: 'Authentisches Grün frisch zerriebener Blätter',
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
          en: 'Sweet new-mown hay and classic fougère herbal fixation',
          it: 'Fieno tagliato e fissazione erbacea fougère',
          es: 'Heno recién cortado y fijación herbácea fougère',
          de: 'Frisch gemähtes Heu und Fougère-Fixierung',
        },
      },
    ],
  },
  {
    id: 'earth_patchouli',
    displayLabel: {
      ru: 'Земля, лес и пачули',
      en: 'Earth, Forest & Patchouli',
      it: 'Terra, bosco e patchouli',
      es: 'Tierra, bosque y pachulí',
      de: 'Erde, Wald & Patchouli',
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
          en: 'Rich damp earth, aged wood, and dark cacao depth',
          it: 'Terra umida vellutata e legno scuro profondo',
          es: 'Tierra húmeda aterciopelada y madera oscura profunda',
          de: 'Samtige feuchte Erde und dunkle Holztiefe',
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
          en: 'Dry earthy roots with clean smoky wood clarity',
          it: 'Radici terrose e legno leggermente affumicato',
          es: 'Raíces terrosas secas y madera ahumada',
          de: 'Trockene erdige Wurzeln und klare Holzigkeit',
        },
      },
    ],
  },
  {
    id: 'musk_skin',
    displayLabel: {
      ru: 'Мускус и чистота',
      en: 'Musk & Clean Skin',
      it: 'Muschio e pelle',
      es: 'Almizcle y piel',
      de: 'Moschus & Haut',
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
          en: 'Clean enveloping white musk smoothing all formula transitions',
          it: 'Muschio pulito e avvolgente che armonizza l’intera piramide',
          es: 'Almizcle limpio y envolvente que une toda la pirámide',
          de: 'Reiner umhüllender Moschus zum Harmonisieren der Formel',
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
          en: 'Tactile velvety cashmere-skin musk with warm woody sheen',
          it: 'Muschio tattile effetto cashmere sulla pelle',
          es: 'Almizcle cálido de tacto cachemir sobre la piel',
          de: 'Taktiler Kaschmir-Moschus mit warmer Holznote',
        },
      },
    ],
  },
  {
    id: 'white_floral',
    displayLabel: {
      ru: 'Белые цветы и жасмин',
      en: 'White Florals & Jasmine',
      it: 'Fiori bianchi e gelsomino',
      es: 'Flores blancas y jazmín',
      de: 'Weiße Blüten & Jasmin',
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
          en: 'Radiant airy jasmine translucence and petal lift',
          it: 'Luminosità trasparente di gelsomino',
          es: 'Transparencia luminosa de pétalos de jazmín',
          de: 'Strahlende Jasmin-Transparenz und Blütenfülle',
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
          en: 'Crisp fruity-floral jasmine top-note brightness',
          it: 'Apertura fresca floreale di gelsomino',
          es: 'Salida floral-frutal fresca de jazmín',
          de: 'Frischer fruchtig-floraler Jasmin-Auftakt',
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
          en: 'Natural dewy lift connecting citrus and white petals',
          it: 'Freschezza naturale di petali bianchi e neroli',
          es: 'Ligereza natural de pétalos blancos y neroli',
          de: 'Natürliche Leichtigkeit weißer Blütenblätter',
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
          en: 'Solar creamy floral fixative smoothing jasmine and ylang',
          it: 'Fissativo floreale solare e cremoso',
          es: 'Fijador floral solar y cremoso',
          de: 'Sonniger cremiger Blütenfixateur',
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
          en: 'Naturalistic narcotic bloom of real jasmine and tuberose',
          it: 'Realismo floreale naturale e narcotico',
          es: 'Realismo floral natural y narcótico',
          de: 'Authentische Fülle natürlicher weißer Blüten',
        },
      },
    ],
  },
  {
    id: 'iris_violet',
    displayLabel: {
      ru: 'Ирис, фиалка и пудра',
      en: 'Iris, Violet & Powder',
      it: 'Iris, violetta e cipria',
      es: 'Iris, violeta y polvo',
      de: 'Iris, Veilchen & Puder',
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
          en: 'Velvety iris-violet heart giving plush powdery elegance',
          it: 'Cuore vellutato di iris e violetta',
          es: 'Corazón aterciopelado de iris y violeta',
          de: 'Samtiger Iris-Veilchen-Kern mit pudriger Eleganz',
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
          en: 'Fresh woody-petal violet radiance',
          it: 'Freschezza legnosa di petali di violetta',
          es: 'Frescor amaderado de pétalos de violeta',
          de: 'Frische holzig-florale Veilchenfacette',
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
          en: 'Soft almond-cosmetic powdery sweetness',
          it: 'Morbida nota cipriata di mandorla',
          es: 'Suave nota empolvada de almendra',
          de: 'Weiche Mandel-Puder-Süße',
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
          en: 'Transparent dry cedar aura supporting orris root',
          it: 'Aura legnosa trasparente a supporto dell’iris',
          es: 'Aura amaderada seca para sostener el lirio',
          de: 'Transparente Zedernholz-Hülle für Iriswurzel',
        },
      },
    ],
  },
  {
    id: 'sandalwood',
    displayLabel: {
      ru: 'Сандал и сливочное дерево',
      en: 'Sandalwood & Creamy Woods',
      it: 'Sandalo e legni cremosi',
      es: 'Sándalo y maderas cremosas',
      de: 'Sandelholz & cremige Hölzer',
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
          en: 'Rich milky warm sandalwood volume',
          it: 'Volume caldo e lattiginoso di sandalo',
          es: 'Volumen cálido y cremoso de sándalo',
          de: 'Warmes milchig-cremiges Sandelholzvolumen',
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
          en: 'Intense Mysore-style sandalwood core and drydown',
          it: 'Cuore intenso di sandalo stile Mysore',
          es: 'Núcleo intenso de sándalo de Mysore',
          de: 'Intensiver Mysore-Sandelholzkern',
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
          en: 'Luminous radiant sandalwood boosting sillage',
          it: 'Sandalo moderno luminoso ad alta diffusione',
          es: 'Sándalo moderno luminoso de gran proyección',
          de: 'Strahlendes modernes Sandelholz mit starker Sillage',
        },
      },
    ],
  },
  {
    id: 'fig',
    displayLabel: {
      ru: 'Инжир (лист и плод)',
      en: 'Fig & Fig Leaf',
      it: 'Fico e foglia di fico',
      es: 'Higo y hoja de higuera',
      de: 'Feige & Feigenblatt',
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
          en: 'Signature crisp green sap of crushed fig leaves',
          it: 'Linfa verde croccante della foglia di fico',
          es: 'Savia verde crujiente de hoja de higuera',
          de: 'Charakteristisches grünes Feigenblatt-Aroma',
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
          en: 'Milky lactonic sap of ripe Mediterranean fig pulp',
          it: 'Latte cremoso della polpa di fico maturo',
          es: 'Leche cremosa de la pulpa de higo maduro',
          de: 'Milchig-cremiger Saft reifer Feigen',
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
          en: 'Fresh snapped green stem opening',
          it: 'Apertura verde fresca di steli spezzati',
          es: 'Salida verde fresca de tallos recién cortados',
          de: 'Frischer grüner Blattauftakt',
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
          en: 'Dry pale fig-tree bark undertone in the drydown',
          it: 'Corteccia chiara e secca di fico nel fondo',
          es: 'Corteza clara y seca de higuera en el fondo',
          de: 'Helle trockene Feigenbaumrinde in der Basis',
        },
      },
    ],
  },
  {
    id: 'tea',
    displayLabel: {
      ru: 'Чай (чёрный, зелёный, матча)',
      en: 'Tea (Black, Green, Matcha)',
      it: 'Tè (nero, verde, matcha)',
      es: 'Té (negro, verde, matcha)',
      de: 'Tee (Schwarz, Grün, Matcha)',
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
          en: 'Classic Earl Grey citrus-tea top lift',
          it: 'Tocco classico di tè Earl Grey al bergamotto',
          es: 'Acento clásico de té Earl Grey y bergamota',
          de: 'Klassische Earl-Grey-Bergamottenote',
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
          en: 'Airy brewed white & jasmine tea transparency',
          it: 'Trasparenza ariosa di tè bianco e foglie in infusione',
          es: 'Transparencia de hojas de té blanco infusionadas',
          de: 'Luftige Transparenz von weißem & Jasmintee',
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
          en: 'Dry woody-osmanthus character of fermented tea leaves',
          it: 'Carattere secco di foglie di tè e osmanto',
          es: 'Carácter seco de hojas de té y osmanto',
          de: 'Trockener Charakter fermentierter Teeblätter',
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
          en: 'Soft smoky tannic warmth for oolong & black tea',
          it: 'Calore leggermente affumicato e tannico per tè nero',
          es: 'Calidez ligeramente ahumada y tánica para té negro',
          de: 'Leicht rauchige Tanninwärme für Oolong & Schwarztee',
        },
      },
    ],
  },
  {
    id: 'tobacco',
    displayLabel: {
      ru: 'Табак и сухофрукты',
      en: 'Tobacco & Hay',
      it: 'Tabacco e fieno',
      es: 'Tabaco y heno',
      de: 'Tabak & Heu',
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
          en: 'Sweet spiced hay core of pipe & Virginia tobacco',
          it: 'Fieno dolce speziato tipico del tabacco biondo',
          es: 'Heno dulce especiado base del tabaco de pipa',
          de: 'Süßes würziges Heu als Tabakgrundlage',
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
          en: 'Dried plum & honey depth of cured tobacco leaves',
          it: 'Profondità di prugna secca e miele del tabacco stagionato',
          es: 'Profundidad de ciruela pasa y miel de hoja curada',
          de: 'Trockenpflaumen- und Honignote gereifter Tabakblätter',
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
          en: 'Warm rich vanilla rounding cured tobacco facets',
          it: 'Calda vaniglia che arrotonda le foglie di tabacco',
          es: 'Vainilla cálida que redondea el tabaco',
          de: 'Warme Vanille zum Abrunden der Tabakblätter',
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
          en: 'Gentle smoky pipe-wood and cigar humidor warmth',
          it: 'Legno affumicato elegante da humidor',
          es: 'Madera suavemente ahumada de humidor',
          de: 'Edle rauchige Holzigkeit',
        },
      },
    ],
  },
  {
    id: 'coffee_cacao',
    displayLabel: {
      ru: 'Кофе, какао и шоколад',
      en: 'Coffee, Cacao & Chocolate',
      it: 'Caffè, cacao e cioccolato',
      es: 'Café, cacao y chocolate',
      de: 'Kaffee, Kakao & Schokolade',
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
          en: 'Authentic freshly roasted espresso bean aroma',
          it: 'Autentico aroma di chicchi di caffè tostati',
          es: 'Aroma auténtico de granos de café recién tostados',
          de: 'Authentisches Aroma frisch gerösteter Kaffeebohnen',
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
          en: 'Caramelized sweetness for mocha & roasted cacao',
          it: 'Dolcezza caramellata per moka e cacao',
          es: 'Dulzor caramelizado para moka y cacao',
          de: 'Karamellisierte Süße für Mokka & Kakao',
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
          en: 'Natural bitter dark-cacao undertone and richness',
          it: 'Sfumatura naturale di cacao amaro fondente',
          es: 'Matiz natural de cacao amargo oscuro',
          de: 'Natürliche dunkle Kakaobitterkeit',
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
          en: 'Creamy gourmand bridge linking coffee and chocolate',
          it: 'Ponte gourmand cremoso tra caffè e cioccolato',
          es: 'Puente cremoso entre café y chocolate',
          de: 'Cremige Verbindung zwischen Kaffee und Schokolade',
        },
      },
    ],
  },
  {
    id: 'oud_dark_wood',
    displayLabel: {
      ru: 'Уд и тёмная смолистая древесина',
      en: 'Oud & Dark Resinous Woods',
      it: 'Oud e legni scuri',
      es: 'Oud y maderas oscuras',
      de: 'Oud & dunkle Harzhölzer',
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
          en: 'Rich balsamic-woody agarwood backbone',
          it: 'Struttura profonda e balsamica di legno di oud',
          es: 'Estructura profunda y balsámica de madera de oud',
          de: 'Tiefer balsamisch-holziger Oud-Kern',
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
          en: 'Dry earthy-leathery & smoky nuance authentic to oud',
          it: 'Sfumatura secca, terrosa e affumicata tipica dell’oud',
          es: 'Matiz seco, terroso y ahumado auténtico del oud',
          de: 'Trocken-erdige Rauchnote wie echtes Adlerholz',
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
          en: 'Saffron-leather signature pairing naturally with oud',
          it: 'Accento zafferano-cuoio per accordi oud',
          es: 'Acento de azafrán y cuero para acordes de oud',
          de: 'Safran-Leder-Signatur für Oud-Akkorde',
        },
      },
    ],
  },
  {
    id: 'lavender_fougere',
    displayLabel: {
      ru: 'Лаванда и фужер',
      en: 'Lavender & Fougère',
      it: 'Lavanda e fougère',
      es: 'Lavanda y fougère',
      de: 'Lavendel & Fougère',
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
          en: 'Clean herbal-floral French lavender opening',
          it: 'Apertura erbacea e pulita di lavanda francese',
          es: 'Salida herbácea y limpia de lavanda francesa',
          de: 'Klarer krautig-floraler Lavendelauftakt',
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
          en: 'Silky bergamot-lavender ester smoothing herbal sharpness',
          it: 'Freschezza setosa di lavanda e bergamotto',
          es: 'Frescor sedoso de lavanda y bergamota',
          de: 'Seidige Bergamotte-Lavendel-Frische',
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
          en: 'Classic fougère hay-tonka drydown anchor',
          it: 'Base classica fougère di fieno e tonka',
          es: 'Base clásica fougère de heno y tonka',
          de: 'Klassische Fougère-Heubasis',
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
          en: 'Clean oakmoss foundation completing the fougère structure',
          it: 'Muschio di quercia pulito per struttura fougère',
          es: 'Musgo de roble limpio para estructura fougère',
          de: 'Klares Eichenmoos für die Fougère-Struktur',
        },
      },
    ],
  },
  {
    id: 'sea_marine',
    displayLabel: {
      ru: 'Море, соль и бриз',
      en: 'Sea Salt, Marine & Breeze',
      it: 'Mare, sale e brezza',
      es: 'Mar, sal y brisa',
      de: 'Meer, Salz & Brise',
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
          en: 'Signature sea-breeze ozone and coastal spray',
          it: 'Brezza marina e freschezza costiera',
          es: 'Brisa marina y frescor de oleaje',
          de: 'Kühle Meeresbrise und Gischtfrische',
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
          en: 'Mineral sea-salt & sun-bleached driftwood trail',
          it: 'Scia minerale salata di legno marino',
          es: 'Estela mineral salada de madera a la deriva',
          de: 'Mineralische Salzigkeit und Treibholz-Sillage',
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
          en: 'Warm solar skin-on-the-beach radiance',
          it: 'Calore solare di pelle al sole sulla spiaggia',
          es: 'Calidez solar de piel junto al mar',
          de: 'Sonnige Küstenwärme',
        },
      },
    ],
  },
  {
    id: 'fruits_stone',
    displayLabel: {
      ru: 'Вишня, персик, груша и фрукты',
      en: 'Cherry, Peach, Pear & Fruits',
      it: 'Ciliegia, pesca, pera e frutta',
      es: 'Cereza, melocotón, pera y frutas',
      de: 'Kirsche, Pfirsich, Birne & Früchte',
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
          en: 'Velvety creamy peach & stone-fruit nectar core',
          it: 'Polpa cremosa e vellutata di pesca matura',
          es: 'Pulpa cremosa y aterciopelada de melocotón',
          de: 'Samtig-cremiges Pfirsich- und Steinobstfruchtfleisch',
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
          en: 'Classic bitter-almond & ripe maraschino cherry lift',
          it: 'Classico tocco di mandorla amara e ciliegia',
          es: 'Toque clásico de almendra amarga y cereza',
          de: 'Klassische Bittermandel- und Kirschnote',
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
          en: 'Juicy jammy plum and rich dark-fruit depth',
          it: 'Profondità succosa di prugna e frutti scuri',
          es: 'Profundidad jugosa de ciruela y fruta madura',
          de: 'Saftige Pflaumen- und dunkle Fruchttiefe',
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
          en: 'Fresh berry-softened musk holding fruit brightness',
          it: 'Muschio fruttato che prolunga la succosità',
          es: 'Almizcle frutal que prolonga el frescor',
          de: 'Fruchtiger Moschus zur Verlängerung der Saftigkeit',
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
    const titleHay = `${f.title.ru} ${f.title.en} ${f.description.ru} ${f.description.en}`.toLowerCase();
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
          en: `Appears in ${entry.pcts.length} of ${matchedFormulas.length} matching catalog formulas (~${clampedPct}%)`,
          it: `Presente in ${entry.pcts.length} di ${matchedFormulas.length} formule (~${clampedPct}%)`,
          es: `Presente en ${entry.pcts.length} de ${matchedFormulas.length} fórmulas (~${clampedPct}%)`,
          de: `In ${entry.pcts.length} von ${matchedFormulas.length} passenden Formeln (~${clampedPct}%)`,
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
            en: 'Matched in workshop catalog',
            it: 'Corrispondenza nel catalogo atelier',
            es: 'Coincidencia en el catálogo del taller',
            de: 'Treffer im Atelier-Katalog',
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

