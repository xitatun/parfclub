import {
  AppLanguage,
  FormulaComponent,
  Ingredient,
  IngredientOrigin,
  LibraryIngredient,
  NoteTier,
  OlfactoryFamilyKey,
  ScentFacetBreakdown,
} from '../types/perfume';
import {
  resolveIfraStandard,
  type IfraStandardStatus,
} from './ifraStandards';

export interface FraterworksMaterialPassport {
  id: string;
  name: string;
  inciOrCas?: string;
  synonyms: string[];
  family: OlfactoryFamilyKey;
  tier: NoteTier;
  origin: IngredientOrigin;
  /** Relative odor strength (10-1000). 100 = standard Bergamot EO */
  odorImpact: number;
  /** Longevity on blotter in hours (1 - 400h) */
  substantivityHours: number;
  /** Recommended usage range in perfume concentrate */
  averageUsePercent: string;
  ifraLimitPercent?: number;
  ifraStatus?: IfraStandardStatus;
  ifraNote?: string;
  /** Multi-facet scent breakdown summing to 100% */
  scentBreakdown: ScentFacetBreakdown[];
  scentDescription: string;
  volatilityLabel: 'High (Top)' | 'Medium (Heart)' | 'Low (Base)' | 'Fixative (Ultra-Base)';
}

export const FRATERWORKS_REFERENCE_MATERIALS: FraterworksMaterialPassport[] = [
  {
    id: 'fw-iso-e-super',
    name: 'Iso E Super (IFF)',
    inciOrCas: '54464-57-2',
    synonyms: ['Patchouli Ethanone', 'Timbersilk', 'Orbitone', 'Sylvamber', 'Изо Е Супер'],
    family: 'woody',
    tier: 'base',
    origin: 'synthetic',
    odorImpact: 65,
    substantivityHours: 172,
    averageUsePercent: '5% – 45%',
    ifraLimitPercent: 20.0,
    scentBreakdown: [
      { facet: 'Velvety Cedarwood', family: 'woody', percent: 55 },
      { facet: 'Dry Ambergris', family: 'amber', percent: 30 },
      { facet: 'Skin Musk / Iris', family: 'musk', percent: 15 },
    ],
    scentDescription: 'Бархатистый, прозрачный кедрово-амбровый материал с эффектом «второй кожи». Придает объем, диффузию и связывает верхние и базовые ноты.',
    volatilityLabel: 'Low (Base)',
  },
  {
    id: 'fw-hedione',
    name: 'Hedione (Firmenich)',
    inciOrCas: '24851-98-7',
    synonyms: ['Methyl Dihydrojasmonate', 'Kharismal', 'Hedione HC', 'Гедион'],
    family: 'floral',
    tier: 'heart',
    origin: 'synthetic',
    odorImpact: 55,
    substantivityHours: 72,
    averageUsePercent: '3% – 35%',
    scentBreakdown: [
      { facet: 'Transparent Jasmine', family: 'floral', percent: 60 },
      { facet: 'Radiant Citrus Lift', family: 'citrus', percent: 25 },
      { facet: 'Dewy Green Tea', family: 'green', percent: 15 },
    ],
    scentDescription: 'Сияющий, прозрачный жасминово-цитрусовый модификатор. Наполняет композицию светом, воздухом и естественным шлейфом.',
    volatilityLabel: 'Medium (Heart)',
  },
  {
    id: 'fw-ambroxan',
    name: 'Ambroxan / Ambrox Super',
    inciOrCas: '6790-58-5',
    synonyms: ['Ambroxide', 'Cetalox', 'Ambrofix', 'Orcanox', 'Амброксан'],
    family: 'amber',
    tier: 'base',
    origin: 'synthetic',
    odorImpact: 240,
    substantivityHours: 400,
    averageUsePercent: '0.5% – 10%',
    scentBreakdown: [
      { facet: 'Mineral Ambergris', family: 'amber', percent: 50 },
      { facet: 'Dry Driftwood', family: 'woody', percent: 30 },
      { facet: 'Clean Skin Musk', family: 'musk', percent: 15 },
      { facet: 'Saline Marine', family: 'aquatic', percent: 5 },
    ],
    scentDescription: 'Ключевой одорант натуральной серой амбры. Сухой, минеральный, бархатисто-древесный с невероятной стойкостью на блоттере и коже.',
    volatilityLabel: 'Fixative (Ultra-Base)',
  },
  {
    id: 'fw-bergamot-fcf',
    name: 'Bergamot Essential Oil FCF (Calabria)',
    inciOrCas: '89957-91-5',
    synonyms: ['Citrus bergamia', 'Бергамот Калабрия', 'Bergamote'],
    family: 'citrus',
    tier: 'top',
    origin: 'natural',
    odorImpact: 100,
    substantivityHours: 6,
    averageUsePercent: '2% – 25%',
    scentBreakdown: [
      { facet: 'Sparkling Bergamot Zest', family: 'citrus', percent: 65 },
      { facet: 'Lavender / Linalyl Floral', family: 'floral', percent: 20 },
      { facet: 'Bitter Petitgrain Leaf', family: 'green', percent: 10 },
      { facet: 'Earl Grey Spice', family: 'spicy', percent: 5 },
    ],
    scentDescription: 'Эталон свежести: искристый цитрус с характерным цветочно-чайным оттенком линалилацетата и легкой травянистой горчинкой.',
    volatilityLabel: 'High (Top)',
  },
  {
    id: 'fw-galaxolide',
    name: 'Galaxolide (Abbalide)',
    inciOrCas: '1222-05-5',
    synonyms: ['Musk G', 'HHCB', 'Галаксолид'],
    family: 'musk',
    tier: 'base',
    origin: 'synthetic',
    odorImpact: 80,
    substantivityHours: 360,
    averageUsePercent: '2% – 20%',
    scentBreakdown: [
      { facet: 'Clean White Musk', family: 'musk', percent: 65 },
      { facet: 'Powdery Floral Violet', family: 'floral', percent: 20 },
      { facet: 'Sweet Blackberry Fruit', family: 'gourmand', percent: 15 },
    ],
    scentDescription: 'Классический чистый, пудрово-сладковатый полициклический мускус с оттенками фиалки и ежевики. Округляет и смягчает формулу.',
    volatilityLabel: 'Fixative (Ultra-Base)',
  },
  {
    id: 'fw-ethyl-linalool',
    name: 'Ethyl Linalool',
    inciOrCas: '10339-55-6',
    synonyms: ['Этиллиналоол'],
    family: 'floral',
    tier: 'top',
    origin: 'synthetic',
    odorImpact: 110,
    substantivityHours: 18,
    averageUsePercent: '1% – 15%',
    scentBreakdown: [
      { facet: 'Fresh Floral Muguet / Lavender', family: 'floral', percent: 55 },
      { facet: 'Bergamot / Petitgrain Citrus', family: 'citrus', percent: 30 },
      { facet: 'Rosewood Bark', family: 'woody', percent: 15 },
    ],
    scentDescription: 'Более мягкая, цветочная и стойкая альтернатива классическому линалоолу без резких камфорно-терпеновых граней.',
    volatilityLabel: 'High (Top)',
  },
  {
    id: 'fw-cashmeran',
    name: 'Cashmeran (IFF)',
    inciOrCas: '33704-61-9',
    synonyms: ['DPMI', 'Кашмеран', 'Cashmere Wood'],
    family: 'woody',
    tier: 'base',
    origin: 'synthetic',
    odorImpact: 190,
    substantivityHours: 240,
    averageUsePercent: '0.5% – 8%',
    ifraLimitPercent: 3.8,
    scentBreakdown: [
      { facet: 'Warm Cashmere Musk', family: 'musk', percent: 35 },
      { facet: 'Coniferous Pine Wood', family: 'woody', percent: 30 },
      { facet: 'Spiced Cardamom / Pepper', family: 'spicy', percent: 20 },
      { facet: 'Solar Amber / Fruit', family: 'amber', percent: 15 },
    ],
    scentDescription: 'Многогранный диффузный мускусно-древесный материал с тактильной текстурой кашемира, пряно-хвойными и фруктово-амбровыми тонами.',
    volatilityLabel: 'Low (Base)',
  },
  {
    id: 'fw-javanol',
    name: 'Javanol (Givaudan)',
    inciOrCas: '198404-98-7',
    synonyms: ['Яванол', 'Sandalwood Super'],
    family: 'woody',
    tier: 'base',
    origin: 'synthetic',
    odorImpact: 720,
    substantivityHours: 400,
    averageUsePercent: '0.1% – 3%',
    scentBreakdown: [
      { facet: 'Creamy Mysore Sandalwood', family: 'woody', percent: 65 },
      { facet: 'Metallic Rose / Grapefruit', family: 'floral', percent: 20 },
      { facet: 'Lactonic Milky Skin', family: 'gourmand', percent: 15 },
    ],
    scentDescription: 'Ультра-мощный сандаловый одорант нового поколения. Сливочный, сияющий, с тонким розово-грейпфрутовым обертоном и огромной диффузией.',
    volatilityLabel: 'Fixative (Ultra-Base)',
  },
  {
    id: 'fw-ambrocenide',
    name: 'Ambrocenide (Symrise)',
    inciOrCas: '211299-54-6',
    synonyms: ['Амброценид'],
    family: 'amber',
    tier: 'base',
    origin: 'synthetic',
    odorImpact: 950,
    substantivityHours: 400,
    averageUsePercent: '0.01% – 0.5%',
    scentBreakdown: [
      { facet: 'Radiant Dry Wood-Amber', family: 'amber', percent: 60 },
      { facet: 'Sharp Cedar / Oud Smoke', family: 'woody', percent: 30 },
      { facet: 'Animalic Leather Nuance', family: 'leathery', percent: 10 },
    ],
    scentDescription: 'Экстремально мощный древесно-амбровый бустер. Даже в следовых дозах придает взрывной шлейф и стержень цитрусовым и древесным аккордам.',
    volatilityLabel: 'Fixative (Ultra-Base)',
  },
  {
    id: 'fw-damascenone',
    name: 'Damascenone Total (Firmenich)',
    inciOrCas: '23696-85-7',
    synonyms: ['Beta-Damascenone', 'Dorinone', 'Дамасценон'],
    family: 'floral',
    tier: 'heart',
    origin: 'synthetic',
    odorImpact: 850,
    substantivityHours: 140,
    averageUsePercent: '0.01% – 0.2%',
    ifraLimitPercent: 0.043,
    scentBreakdown: [
      { facet: 'Rich Bulgarian Rose', family: 'floral', percent: 45 },
      { facet: 'Stewed Plum / Berry Jam', family: 'gourmand', percent: 35 },
      { facet: 'Pipe Tobacco / Tea Leaf', family: 'spicy', percent: 20 },
    ],
    scentDescription: 'Невероятно насыщенная фруктово-розовая молекула с оттенками чернослива, трубочного табака, меда и черного чая.',
    volatilityLabel: 'Medium (Heart)',
  },
  {
    id: 'fw-vanillin',
    name: 'Vanillin',
    inciOrCas: '121-33-5',
    synonyms: ['Ванилин', 'Methyl Protocatechuic Aldehyde'],
    family: 'gourmand',
    tier: 'base',
    origin: 'synthetic',
    odorImpact: 220,
    substantivityHours: 360,
    averageUsePercent: '0.2% – 8%',
    scentBreakdown: [
      { facet: 'Sweet Creamy Vanilla', family: 'gourmand', percent: 70 },
      { facet: 'Balsamic Benzoin', family: 'amber', percent: 20 },
      { facet: 'Powdery Heliotrope', family: 'floral', percent: 10 },
    ],
    scentDescription: 'Фундаментальный гурманский и амбровый фиксатор со сладким, сливочно-пудровым ванильным профилем.',
    volatilityLabel: 'Fixative (Ultra-Base)',
  },
  {
    id: 'fw-ethyl-maltol',
    name: 'Ethyl Maltol (Veltol Plus)',
    inciOrCas: '4940-11-8',
    synonyms: ['Этилмальтол', 'Corps Praline'],
    family: 'gourmand',
    tier: 'base',
    origin: 'synthetic',
    odorImpact: 520,
    substantivityHours: 300,
    averageUsePercent: '0.05% – 2%',
    scentBreakdown: [
      { facet: 'Spun Sugar / Caramel', family: 'gourmand', percent: 80 },
      { facet: 'Cooked Strawberry Jam', family: 'floral', percent: 10 },
      { facet: 'Toasted Warm Amber', family: 'amber', percent: 10 },
    ],
    scentDescription: 'Интенсивный аромат жженого сахара, пралине, сахарной ваты и клубничного джема. В 4-6 раз сильнее обычного мальтола.',
    volatilityLabel: 'Low (Base)',
  },
  {
    id: 'fw-vetiver-haiti',
    name: 'Vetiver Essential Oil (Haiti)',
    inciOrCas: '8016-96-4',
    synonyms: ['Chrysopogon zizanioides', 'Ветивер Гаити'],
    family: 'woody',
    tier: 'base',
    origin: 'natural',
    odorImpact: 175,
    substantivityHours: 320,
    averageUsePercent: '1% – 20%',
    scentBreakdown: [
      { facet: 'Earthy Root & Dry Wood', family: 'woody', percent: 60 },
      { facet: 'Smoky Leather / Vetiverol', family: 'leathery', percent: 20 },
      { facet: 'Bitter Grapefruit Peel', family: 'citrus', percent: 10 },
      { facet: 'Damp Mossy Green', family: 'green', percent: 10 },
    ],
    scentDescription: 'Благородный землисто-древесный профиль с дымными, кожаными и неожиданными грейпфрутово-зелеными верхами.',
    volatilityLabel: 'Fixative (Ultra-Base)',
  },
  {
    id: 'fw-patchouli-dark',
    name: 'Patchouli Essential Oil (Dark Aged)',
    inciOrCas: '8014-09-3',
    synonyms: ['Pogostemon cablin', 'Пачули темные'],
    family: 'woody',
    tier: 'base',
    origin: 'natural',
    odorImpact: 195,
    substantivityHours: 360,
    averageUsePercent: '0.5% – 18%',
    scentBreakdown: [
      { facet: 'Camphoraceous Earthy Wood', family: 'woody', percent: 55 },
      { facet: 'Dark Cocoa / Wine Cellar', family: 'gourmand', percent: 20 },
      { facet: 'Rich Amber Resin', family: 'amber', percent: 15 },
      { facet: 'Herbal Green Leaf', family: 'green', percent: 10 },
    ],
    scentDescription: 'Глубокий, бархатисто-землистый, древесный материал с тонами горького шоколада, влажной листвы и старого винного погреба.',
    volatilityLabel: 'Fixative (Ultra-Base)',
  },
  {
    id: 'fw-coumarin',
    name: 'Coumarin',
    inciOrCas: '91-64-5',
    synonyms: ['Кумарин', 'Tonka Bean Camphor'],
    family: 'gourmand',
    tier: 'base',
    origin: 'synthetic',
    odorImpact: 165,
    substantivityHours: 280,
    averageUsePercent: '0.5% – 8%',
    ifraLimitPercent: 1.5,
    scentBreakdown: [
      { facet: 'Tonka Bean / Marzipan', family: 'gourmand', percent: 50 },
      { facet: 'New-Mown Sweet Hay', family: 'green', percent: 25 },
      { facet: 'Warm Fougère Amber', family: 'amber', percent: 25 },
    ],
    scentDescription: 'Краеугольный камень фужерных и восточных композиций: аромат свежескошенного сена, бобов тонка, миндаля и табака.',
    volatilityLabel: 'Low (Base)',
  },
  {
    id: 'fw-vertofix',
    name: 'Vertofix Coeur (Methyl Cedryl Ketone)',
    inciOrCas: '32388-55-9',
    synonyms: ['Acetyl Cedrene', 'Lignofix', 'Вертофикс'],
    family: 'woody',
    tier: 'base',
    origin: 'synthetic',
    odorImpact: 120,
    substantivityHours: 280,
    averageUsePercent: '2% – 20%',
    scentBreakdown: [
      { facet: 'Warm Pencil Cedarwood', family: 'woody', percent: 60 },
      { facet: 'Vetiver-Amber Undertone', family: 'amber', percent: 25 },
      { facet: 'Soft Suede Leather', family: 'leathery', percent: 15 },
    ],
    scentDescription: 'Теплый, благородный кедрово-ветиверовый материал с мягким кожано-мускусным подтоном и отличной фиксацией.',
    volatilityLabel: 'Low (Base)',
  },
  {
    id: 'fw-calone',
    name: 'Calone 1951 (Firmenich)',
    inciOrCas: '28940-11-6',
    synonyms: ['Methylbenzodioxepinone', 'Watermelon Ketone', 'Калон'],
    family: 'aquatic',
    tier: 'heart',
    origin: 'synthetic',
    odorImpact: 640,
    substantivityHours: 168,
    averageUsePercent: '0.02% – 1.5%',
    scentBreakdown: [
      { facet: 'Ocean Breeze & Oyster Shell', family: 'aquatic', percent: 65 },
      { facet: 'Fresh Watermelon / Melon Rind', family: 'green', percent: 25 },
      { facet: 'Lily of the Valley Floral', family: 'floral', percent: 10 },
    ],
    scentDescription: 'Легендарный морской одорант: свежий океанический бриз, устричная прохлада и сочная арбузно-дынная корка.',
    volatilityLabel: 'Medium (Heart)',
  },
  {
    id: 'fw-aldehyde-c12-mna',
    name: 'Aldehyde C-12 MNA (Methyl Nonyl Acetaldehyde)',
    inciOrCas: '110-41-8',
    synonyms: ['Альдегид C-12 MNA', '2-Methylundecanal'],
    family: 'citrus',
    tier: 'top',
    origin: 'synthetic',
    odorImpact: 780,
    substantivityHours: 120,
    averageUsePercent: '0.02% – 0.8%',
    scentBreakdown: [
      { facet: 'Metallic Sparkling Citrus Zest', family: 'citrus', percent: 45 },
      { facet: 'Cool Frankincense / Pine', family: 'amber', percent: 35 },
      { facet: 'Clean Soapy Floral', family: 'floral', percent: 20 },
    ],
    scentDescription: 'Хрустящий, искрящийся альдегид с оттенками мандариновой цедры, холодного ладана и горного воздуха.',
    volatilityLabel: 'High (Top)',
  },
  {
    id: 'fw-cis-3-hexenol',
    name: 'Cis-3-Hexenol (Leaf Alcohol)',
    inciOrCas: '928-96-1',
    synonyms: ['Цис-3-гексенол', 'Спирт листьев'],
    family: 'green',
    tier: 'top',
    origin: 'synthetic',
    odorImpact: 580,
    substantivityHours: 4,
    averageUsePercent: '0.02% – 0.5%',
    scentBreakdown: [
      { facet: 'Crushed Fresh Cut Grass', family: 'green', percent: 85 },
      { facet: 'Unripe Green Banana / Apple', family: 'citrus', percent: 15 },
    ],
    scentDescription: 'Абсолютно реалистичный взрывной запах свежескошенной газонной травы и размятых зеленых листьев.',
    volatilityLabel: 'High (Top)',
  },
  {
    id: 'fw-suederal',
    name: 'Suederal LT (IFF)',
    inciOrCas: '68901-15-5',
    synonyms: ['Суедераль', 'Fine Suede Base'],
    family: 'leathery',
    tier: 'base',
    origin: 'base',
    odorImpact: 310,
    substantivityHours: 280,
    averageUsePercent: '0.2% – 5%',
    scentBreakdown: [
      { facet: 'Soft Glove Suede Leather', family: 'leathery', percent: 70 },
      { facet: 'Phenolic Birch / Osmathus', family: 'woody', percent: 20 },
      { facet: 'Animalic Musk Skin', family: 'musk', percent: 10 },
    ],
    scentDescription: 'Изысканная парфюмерная база с профилем тонкой перчаточной замши, идеально сочетающаяся с ирисом, османтусом и древесиной.',
    volatilityLabel: 'Low (Base)',
  },
  {
    id: 'fw-pink-pepper-co2',
    name: 'Pink Pepper CO2 Extract (Schinus molle)',
    inciOrCas: '68917-52-2',
    synonyms: ['Розовый перец CO2', 'Baies Roses'],
    family: 'spicy',
    tier: 'top',
    origin: 'natural',
    odorImpact: 210,
    substantivityHours: 16,
    averageUsePercent: '0.3% – 5%',
    scentBreakdown: [
      { facet: 'Effervescent Pink Berry Spice', family: 'spicy', percent: 55 },
      { facet: 'Juniper / Phellandrene Wood', family: 'woody', percent: 20 },
      { facet: 'Blood Orange / Citrus Peel', family: 'citrus', percent: 15 },
      { facet: 'Rosy Fruity Nuance', family: 'floral', percent: 10 },
    ],
    scentDescription: 'Яркий, шипучий пряно-ягодный старт с оттенками можжевельника, красного апельсина и свежей розы.',
    volatilityLabel: 'High (Top)',
  },
  {
    id: 'fw-labdanum-abs',
    name: 'Labdanum Absolute (Cistus ladanifer)',
    inciOrCas: '8016-26-0',
    synonyms: ['Лабданум абсолют', 'Ciste Absolue', 'Ambreine'],
    family: 'amber',
    tier: 'base',
    origin: 'natural',
    odorImpact: 260,
    substantivityHours: 400,
    averageUsePercent: '0.3% – 8%',
    scentBreakdown: [
      { facet: 'Resinous Balsamic Amber', family: 'amber', percent: 60 },
      { facet: 'Warm Antique Leather', family: 'leathery', percent: 20 },
      { facet: 'Dried Plum / Honeyed Wine', family: 'gourmand', percent: 10 },
      { facet: 'Dry Cedar / Incense', family: 'woody', percent: 10 },
    ],
    scentDescription: 'Сердце любого амбрового и шипрового аккорда: густая бальзамическая смола с кожаными, медово-винными и древесными гранями.',
    volatilityLabel: 'Fixative (Ultra-Base)',
  },
  {
    id: 'fw-habanolide',
    name: 'Habanolide (Firmenich)',
    inciOrCas: '111879-80-2',
    synonyms: ['Globalide', 'Oxacyclohexadecen-2-one', 'Габанолид', 'Хабанолид'],
    family: 'musk',
    tier: 'base',
    origin: 'synthetic',
    odorImpact: 115,
    substantivityHours: 360,
    averageUsePercent: '1% – 15%',
    scentBreakdown: [
      { facet: 'Clean White Musk', family: 'musk', percent: 60 },
      { facet: 'Clean Soapy Floral', family: 'floral', percent: 25 },
      { facet: 'Dry Driftwood', family: 'woody', percent: 15 },
    ],
    scentDescription: 'Элегантный макроциклический мускус с восково-пудровым, слегка металлическим сиянием чистого выглаженного белья и древесным подтоном.',
    volatilityLabel: 'Fixative (Ultra-Base)',
  },
  {
    id: 'fw-ambrettolide',
    name: 'Ambrettolide HC (IFF)',
    inciOrCas: '28645-51-4',
    synonyms: ['Isoambrettolide', 'Амбреттолид', 'Ambrettolide'],
    family: 'musk',
    tier: 'base',
    origin: 'synthetic',
    odorImpact: 135,
    substantivityHours: 400,
    averageUsePercent: '0.5% – 10%',
    scentBreakdown: [
      { facet: 'Clean Skin Musk', family: 'musk', percent: 65 },
      { facet: 'Rosy Fruity Nuance', family: 'gourmand', percent: 20 },
      { facet: 'Balsamic Amber', family: 'amber', percent: 15 },
    ],
    scentDescription: 'Изысканный макроциклический мускус семян амбретты с бархатистой фруктово-грушевой теплотой и эффектом «нежной кожи».',
    volatilityLabel: 'Fixative (Ultra-Base)',
  },
  {
    id: 'fw-musk-r1',
    name: 'Musk R1 (Givaudan)',
    inciOrCas: '3391-83-1',
    synonyms: ['11-Oxahexadecanolide', 'Musk R-1', 'Муск Р1', 'Мускус R1'],
    family: 'musk',
    tier: 'base',
    origin: 'synthetic',
    odorImpact: 140,
    substantivityHours: 400,
    averageUsePercent: '0.5% – 10%',
    scentBreakdown: [
      { facet: 'Velvety Skin Musk', family: 'musk', percent: 65 },
      { facet: 'Clean Powdery Violet', family: 'floral', percent: 20 },
      { facet: 'Sweet Blackberry Fruit', family: 'gourmand', percent: 15 },
    ],
    scentDescription: 'Чувственный макроциклический мускус с мягким пудрово-амбреттовым профилем, тонкими грушево-ягодными и телесными нюансами.',
    volatilityLabel: 'Fixative (Ultra-Base)',
  },
  {
    id: 'fw-iralia-total',
    name: 'Iralia Total (Firmenich)',
    inciOrCas: '1335-46-2',
    synonyms: ['Methyl Ionone', 'Isoraldeine', 'Иралия Тотал', 'Иралия', 'Метилионон'],
    family: 'floral',
    tier: 'heart',
    origin: 'synthetic',
    odorImpact: 160,
    substantivityHours: 240,
    averageUsePercent: '1% – 15%',
    scentBreakdown: [
      { facet: 'Powdery Floral Violet', family: 'floral', percent: 60 },
      { facet: 'Warm Pencil Cedarwood', family: 'woody', percent: 25 },
      { facet: 'Sweet Blackberry Fruit', family: 'gourmand', percent: 15 },
    ],
    scentDescription: 'Классический бархатистый фиалково-ирисовый метилионон с теплым древесно-кедровым ядром и мягким малиново-пудровым шлейфом.',
    volatilityLabel: 'Low (Base)',
  },
  {
    id: 'fw-oakmoss-res',
    name: 'Oakmoss Resinoid / Absolute (Evernia prunastri)',
    inciOrCas: '90028-68-5',
    synonyms: ['Oakmoss Res. 50%', 'Oakmoss Resinoid 50%', 'Oakmoss Absolute', 'Дубовый мох', 'Резиноид дубового мха'],
    family: 'woody',
    tier: 'base',
    origin: 'natural',
    odorImpact: 260,
    substantivityHours: 400,
    averageUsePercent: '0.05% – 1%',
    ifraLimitPercent: 0.1,
    scentBreakdown: [
      { facet: 'Damp Mossy Green', family: 'green', percent: 55 },
      { facet: 'Earthy Root & Dry Wood', family: 'woody', percent: 30 },
      { facet: 'Smoky Leather / Vetiverol', family: 'leathery', percent: 15 },
    ],
    scentDescription: 'Фундамент классических шипров и фужеров: глубокий лесной аромат влажного дубового мха, коры, земли и морского бриза.',
    volatilityLabel: 'Fixative (Ultra-Base)',
  },
  {
    id: 'fw-1-octen-3-one',
    name: '1-Octen-3-One No. 628 (Bedoukian)',
    inciOrCas: '4312-99-6',
    synonyms: [
      'Oct-1-en-3-one',
      'Amyl Vinyl Ketone',
      '1-OCTEN-3-ONE No. 628 1% DPG',
      '1-Octen-3-one 1%',
      'Кетон крови',
      'Грибной кетон',
      '1-Октен-3-он',
    ],
    family: 'woody',
    tier: 'heart',
    origin: 'synthetic',
    odorImpact: 550,
    substantivityHours: 24,
    averageUsePercent: '0.01% – 0.3%',
    scentBreakdown: [
      { facet: 'Fungal Mushroom & Earth', family: 'woody', percent: 55 },
      { facet: 'Metallic Blood & Cold Iron', family: 'woody', percent: 30 },
      { facet: 'Damp Forest Moss', family: 'green', percent: 15 },
    ],
    scentDescription:
      'Интенсивный природный одорант диких грибов и окисленного металла. В микродозах воспроизводит реалистичный аккорд крови, сырой лесной почвы и мицелия.',
    volatilityLabel: 'Medium (Heart)',
  },
  {
    id: 'fw-1-octen-3-ol',
    name: '1-Octen-3-Ol (Mushroom Alcohol / Bedoukian)',
    inciOrCas: '3391-86-4',
    synonyms: [
      'Mushroom Alcohol',
      'Matsutake Alcohol',
      '1-OCTEN-3-OL (MUSHROOM ALCOHOL) 10% PG',
      'Грибной спирт',
      '1-Октен-3-ол',
    ],
    family: 'woody',
    tier: 'heart',
    origin: 'synthetic',
    odorImpact: 320,
    substantivityHours: 16,
    averageUsePercent: '0.01% – 0.1%',
    scentBreakdown: [
      { facet: 'Fungal Mushroom & Forest Soil', family: 'woody', percent: 60 },
      { facet: 'Damp Moss & Wet Grass', family: 'green', percent: 25 },
      { facet: 'Metallic Mineral Nuance', family: 'woody', percent: 15 },
    ],
    scentDescription:
      'Характерный интенсивный землисто-грибной аромат свежих лесных боровиков с сырыми травянисто-мшистыми и деликатными минеральными оттенками.',
    volatilityLabel: 'Medium (Heart)',
  },
  {
    id: 'fw-geosmin',
    name: 'Geosmin 1% (IFF)',
    inciOrCas: '19700-79-1',
    synonyms: [
      'Geosmine',
      'Геосмин',
      'Geosmin 1% (TEC) IFF',
      'Geosmin - PT-1224KQ',
    ],
    family: 'woody',
    tier: 'heart',
    origin: 'synthetic',
    odorImpact: 600,
    substantivityHours: 72,
    averageUsePercent: '0.001% – 0.05%',
    scentBreakdown: [
      { facet: 'Wet Petrichor & Garden Earth', family: 'woody', percent: 70 },
      { facet: 'Mineral Rain & Ozone', family: 'aquatic', percent: 20 },
      { facet: 'Woody Beetroot Undertone', family: 'woody', percent: 10 },
    ],
    scentDescription:
      'Абсолютный ольфакторный эталон петрикора — запаха первой дождевой влаги на раскалённой сухой почве с землисто-свекольным и озоновым характером.',
    volatilityLabel: 'Medium (Heart)',
  },
  {
    id: 'fw-adoxal',
    name: 'Adoxal (Givaudan)',
    inciOrCas: '141-13-9',
    synonyms: [
      'Farenal alternative',
      'Адоксаль',
      'Adoxal (Givaudan) / Адоксаль',
    ],
    family: 'aquatic',
    tier: 'heart',
    origin: 'synthetic',
    odorImpact: 450,
    substantivityHours: 48,
    averageUsePercent: '0.05% – 0.5%',
    scentBreakdown: [
      { facet: 'Crisp Marine & Saline Ozone', family: 'aquatic', percent: 55 },
      { facet: 'Clean Linen & Aldehydic Metal', family: 'aquatic', percent: 30 },
      { facet: 'Dewy Muguet Nuance', family: 'floral', percent: 15 },
    ],
    scentDescription:
      'Мощнейший альдегидно-озоновый материал с эффектом солёного морского бриза, мокрого чистого белья и металлической свежести.',
    volatilityLabel: 'Medium (Heart)',
  },
  {
    id: 'fw-amber-xtreme',
    name: 'Amber Xtreme (IFF)',
    inciOrCas: '476332-62-9',
    synonyms: [
      'Amber Xtreme ™ 100/ Амбер Экстрим (IFF) 100%',
      'Amber Xtreme ™ 10/ Амбер Экстрим (IFF) 10% in DPG',
      'Амбер Экстрим',
      'Amber Xtreme - IFF',
    ],
    family: 'amber',
    tier: 'base',
    origin: 'synthetic',
    odorImpact: 480,
    substantivityHours: 400,
    averageUsePercent: '0.05% – 2%',
    scentBreakdown: [
      { facet: 'Radiant Dry Wood-Amber', family: 'amber', percent: 65 },
      { facet: 'Sharp Cedar & Incense', family: 'woody', percent: 25 },
      { facet: 'Warm Velvet Musk', family: 'musk', percent: 10 },
    ],
    scentDescription:
      'Ультра-диффузный сухой древесно-амбровый усилитель. Создает лучистое тепло, кедрово-ладанный шлейф и непревзойденный объем композиции.',
    volatilityLabel: 'Fixative (Ultra-Base)',
  },
  {
    id: 'fw-cascalone',
    name: 'Cascalone (Firmenich)',
    inciOrCas: '920150-89-6',
    synonyms: [
      'CASCALONE® 920000 (Firmenich) / Каскалон',
      'Каскалон',
    ],
    family: 'aquatic',
    tier: 'heart',
    origin: 'synthetic',
    odorImpact: 350,
    substantivityHours: 48,
    averageUsePercent: '0.1% – 2%',
    scentBreakdown: [
      { facet: 'Fresh Waterfall & Ozonic Melon', family: 'aquatic', percent: 65 },
      { facet: 'Crisp Marine & Saline Ozone', family: 'aquatic', percent: 25 },
      { facet: 'Dewy Green Tea', family: 'green', percent: 10 },
    ],
    scentDescription:
      'Чистый, кристальный акватический аромат бурного водопада, родниковой воды и сочной озоновой дыни без тяжелой тинной ноты.',
    volatilityLabel: 'Medium (Heart)',
  },
];

const SECONDARY_FAMILY_KEYWORDS: Array<{
  regex: RegExp;
  family: OlfactoryFamilyKey;
  facet: string;
}> = [
  { regex: /citrus|bergamot|lemon|orange|mandarin|grapefruit|lime|yuzu|citral|цитрус|бергамот|лимон|апельсин|грейпфрут|мандарин/i, family: 'citrus', facet: 'Citrus Zest' },
  { regex: /floral|rose|jasmin|violet|iris|orris|lily|muguet|neroli|ylang|orange blossom|peony|роза|жасмин|фиалк|ирис|ландыш|цветоч|нероли|иланг/i, family: 'floral', facet: 'Floral Nuance' },
  { regex: /wood|cedar|sandal|vetiver|patchouli|oud|guaiac|pine|cypress|древес|кедр|сандал|ветивер|пачули|уд\b|хвойн/i, family: 'woody', facet: 'Woody Core' },
  { regex: /spic|pepper|cardamom|cinnamon|clove|nutmeg|ginger|saffron|прян|перец|кардамон|кориц|гвоздик|имбир|шафран/i, family: 'spicy', facet: 'Warm Spice' },
  { regex: /amber|balsam|resin|incense|frankincense|myrrh|labdanum|benzoin|амбр|смол|бальзам|ладан|мирр|бензоин/i, family: 'amber', facet: 'Balsamic Amber' },
  { regex: /green|grass|leaf|herb|galbanum|fig|mint|tea|bamboo|зелен|трав|лист|гальбанум|инжир|мят|чай/i, family: 'green', facet: 'Green Foliage' },
  { regex: /musk|powdery|clean|skin|cashmere|ambrette|мускус|пудр|чист|второй кожи|телесн|кашемир|амбретт/i, family: 'musk', facet: 'Soft Musk' },
  { regex: /gourmand|vanilla|caramel|sweet|coffee|cocoa|chocolate|honey|tonka|almond|berry|fruit|peach|plum|гурман|ванил|карамел|сладк|кофе|шоколад|мед|фрукт|ягод|персик|слив/i, family: 'gourmand', facet: 'Sweet / Fruity' },
  { regex: /aquatic|marine|sea|ocean|ozone|water|melon|акватик|морск|океан|озон|водн|арбуз/i, family: 'aquatic', facet: 'Marine / Ozone' },
  { regex: /leather|suede|smoke|birch|tobacco|animal|castoreum|civet|кожан|замш|дым|табак|животн|деготь|дёготь/i, family: 'leathery', facet: 'Leather & Smoke' },
];

export const DEFAULT_PRIMARY_FACET_LABEL: Record<OlfactoryFamilyKey, string> = {
  citrus: 'Fresh Citrus Peel',
  floral: 'Radiant Floral Heart',
  woody: 'Dry Wood Structure',
  spicy: 'Aromatic Spice',
  amber: 'Warm Resinous Amber',
  green: 'Crisp Green Leaf',
  musk: 'Velvety Skin Musk',
  gourmand: 'Sweet Gourmand Note',
  aquatic: 'Fresh Marine Breeze',
  leathery: 'Smoky Suede Leather',
};

const GENERIC_AUTO_FACET_SET = new Set<string>(Object.values(DEFAULT_PRIMARY_FACET_LABEL));

const COMPLEMENTARY_FAMILY_MAP: Record<OlfactoryFamilyKey, { family: OlfactoryFamilyKey; facet: string }> = {
  citrus: { family: 'green', facet: 'Petitgrain / Zesty Green' },
  floral: { family: 'musk', facet: 'Soft Powdery Trail' },
  woody: { family: 'amber', facet: 'Dry Amber Undertone' },
  spicy: { family: 'woody', facet: 'Warm Woody Bark' },
  amber: { family: 'woody', facet: 'Resinous Cedar' },
  green: { family: 'citrus', facet: 'Crisp Dewy Lift' },
  musk: { family: 'floral', facet: 'Clean Powdery Violet' },
  gourmand: { family: 'amber', facet: 'Balsamic Vanilla Warmth' },
  aquatic: { family: 'citrus', facet: 'Sparkling Ozonic Air' },
  leathery: { family: 'woody', facet: 'Smoky Birch Wood' },
};

const MATERIAL_NAME_FAMILY_RULES: Array<{ family: OlfactoryFamilyKey; regex: RegExp }> = [
  {
    family: 'musk',
    regex:
      /musk|муск|habanolide|габанолид|хабанолид|globalide|ambrettolide|амбреттолид|ambretone|амбретон|velvione|вельвион|galaxolide|галаксолид|abbalide|exaltolide|экзальтолид|muscenone|мусценон|helvetolide|гельветолид|romandolide|романдолид|cashmeran|кашмеран|tonalide|тоналид|celestolide|целестолид|cosmone|космон|muscone|мускон|ambrette\s*seed|семена\s*амбретт|edenolide|эденолид|silvanone|сильванон|globanone|глобанон|moxalone|моксалон|brassylate|брассилат|applelide|апплелид|exaltone|экзальтон|civetone|циветон|aldron|альдрон|aurelione|аурелион|zenolide|зенолид|nebula|небулон|muskogene|мускоген/i,
  },
  {
    family: 'amber',
    regex:
      /ambrox|амброкс|ambrofix|амброфикс|ambermax|амбермакс|amber\s*xtreme|амбер\s*экстрим|amberwood|амбервуд|ambrocenide|амброценид|ambrostar|амбростар|ambrinol|амбринол|aldambre|альдамбре|cetalox|цеталокс|orcanox|орканокс|grisalva|грисальва|sylvamber|сильвамбер|timbersilk|тимберсилк|karanal|караналь|okoumal|окумаль|operanide|операнид|trimofix|тримофикс|labdanum|лабданум|cistus|цистус|ладанник|benzoin|бензоин|tolu\b|толуан|peru\s*balsam|перуанск|opoponax|опопонакс|myrrh|мирра|olibanum|олибанум|frankincense|ладан\b|ambergris|серая\s*амбра|amber\s*core|амберкор|amberketal|амберкеталь|amboryl|амборил|ambrarome|амбраром/i,
  },
  {
    family: 'leathery',
    regex:
      /suederal|суедераль|sudal|судаль|birch\s*tar|березов\w*\s*дегот|дёгот|isobutyl\s*quinoline|изобутилхинолин|quinoline|хинолин|castoreum|кастореум|бобров\w*\s*стру|civet\b|цивет\b|hyraceum|хирацеум|skatole|скатол|costus|костус|cade\b|можжевелов\w*\s*дегот|guaiacol|гваякол|cresol|крезол|paracresol|паракрезол|shangralide|шангралид|kephalis|кефалис|tabanon|табанон|safraleine|сафралеин|tobacco|табак\b|табачн|leather\b|suede\b|замша\b/i,
  },
  {
    family: 'aquatic',
    regex:
      /calone|калон|cascalone|каскалон|floralozone|флоралозон|scentenal|сентеналь|helional|гелиональ|aquamor|аквамор|ultrashift|ультрашифт|adoxal|адоксаль|farenal|фареналь|pino\s*acetaldehyde|пиноацетальдегид|precyclemone|прециклемон|vernaldehyde|вернальдегид|melonal|мелональ|seaweed|водоросл|fucus|фукус|maritime|ozon|озон/i,
  },
  {
    family: 'citrus',
    regex:
      /bergamot|бергамот|lemon\b|лимон\b|orange(?!\s*(?:flower|blossom))|апельсин|mandarin|мандарин|tangerine|танжерин|grapefruit|грейпфрут|pamplemousse|пампл|lime\b|лайм\b|yuzu|юдзу|юзу|citral|цитраль|limonene|лимонен|citronellal|цитронеллаль|citronitrile|цитронитрил|amarocit|амароцит|rhubofix|рубофикс|nootkatone|нуткатон|valencene|валенсен|sinensal|синенсаль|litsea|литсея|verbena|вербен|lemongrass|лемонграсс|petitgrain|петитгрейн|aldehyde\s*c-?(?:8|9|10|11|12)\b|альдегид\s*с-?(?:8|9|10|11|12)\b|aldehyde\s*supra|альдегид\s*супра|decanal|деканаль|nonanal|нонаналь|octanal|октаналь|undecanal|ундеканаль|dodecanal|додеканаль|lauryl|mna\b|cedrat|цедрат|kumquat|кумкват|pomelo|помело|neroli\b|нероли\b/i,
  },
  {
    family: 'gourmand',
    regex:
      /vanil|ванил|maltol|мальтол|coumarin|кумарин|tonka|тонка|cocoa|cacao|какао|coffee|кофе\b|chocolate|шоколад|caramel|карамел|sotolon|сотолон|furaneol|фуранеол|maple|кленов|honey\b|мёд\b|медов|praline|пралине|almond|миндал|benzaldehyde|бензальдегид|acetophenone|ацетофенон|cherry|вишн|peach|персик|apricot|абрикос|strawberry|клубник|земляник|raspberry|малин|frambinone|фрамбинон|blackberry|ежевик|berryflor|беррифлор|fragolane|фраголан|fructone|фруктон|fructalate|фрукталат|fraistone|фрейстон|nectaryl|нектарил|veloutone|велутон|prune|слива|сливов|coconut|кокос|aldehyde\s*c-?(?:14|16|18)\b|альдегид\s*с-?(?:14|16|18)\b|nonalactone|ноналактон|undecalactone|ундекалактон|decalactone|декалактон|dodecalactone|додекалактон|lactone|лактон|diacetyl|диацетил|acetoin|ацетоин|filbertone|фильбертон|hazelnut|фундук|furfural|фурфурал|pyrazine|пиразин|rum\s*ether|ромов|cognac|коньяк|davana|давана|damascone|дамаскон|ethyl\s*butyrate|этилбутират|isoamyl\s*acetate|изоамилацетат|isoamyl\s*butyrate|prenyl\s*acetate|пренилацетат|allyl\s*caproate|аллил\s*капроат|allyl\s*heptanoate|аллил\s*гептаноат|allyl\s*cyclohexyl\s*propionate|аллил\s*циклогексил|dulcinyl|дульцинил|datilat|датилат|ethyl\s*safranate|этилсафранат|anisyl\s*acetate|анизилацетат|bicycle\s*nonalactone|бициклононалактон/i,
  },
  {
    family: 'spicy',
    regex:
      /pepper\b|перец|перц|cardamom|кардамон|cinnamon|кориц|(?<!amyl\s)(?<!hexyl\s)cinnamic\s*aldehyde|(?<!амил\s)(?<!гексил\s)коричный\s*альдегид|cinnamal|циннамаль|clove|гвоздик(?!\w*\s*цвет)|eugenol|эвгенол|isoeugenol|изоэвгенол|nutmeg|мускатн\w*\s*орех|mace\b|мацис|ginger|имбир|zingiber|saffron|шафран|safranal|сафраналь|cumin|кумин|зира|coriander|кориандр|fennel|фенхел|anise|анис|anethole|анетол|estragole|эстрагол|tarragon|тархун|эстрагон|bay\b|лавр\b|pimento|пименто|allspice|душистый\s*перец|elemi|элеми|angelica|ангелик|дягил|caraway|тмин|dill\b|укроп|curry|карри|fenugreek|пажитник|schinus|timur|тимур/i,
  },
  {
    family: 'green',
    regex:
      /galbanum|гальбанум|cis-?3-?hexen|цис-?3-?гексен|hexenol|гексенол|hexenyl|гексенил|hexanal|гексаналь|aldehyde\s*c-?6\b|альдегид\s*с-?6\b|triplal|триплаль|ligustral|лигустраль|stemone|стемон|fig\s*leaf|лист\s*инжир|violet\s*leaf|лист\s*фиалк|folione|фолион|undecavertol|ундекавертол|viridine|виридин|allyl\s*amyl\s*glycolate|алил\s*амил|алиламилгликолят|cyclogalbanate|циклогальбанат|galbascone|гальбаскон|dynascone|динаскон|neobutenone|необутенон|mint\b|мята\b|мятн|menthol|ментол|carvone|карвон|eucalypt|эвкалипт|cineole|цинеол|rosemary|розмарин|thyme|тимьян|чабрец|basil|базилик|sage|шалфей|sclareol|склареол|wormwood|artemisia|полынь|absinth|абсент|tea\s*tree|чайное\s*дерево|green\s*tea|зелен\w*\s*чай|mate\b|мате\b|tomato\s*leaf|лист\s*томат|rhubarb|ревень|blackcurrant\s*bud|cassis|бутон\w*\s*смородин|чёрн\w*\s*смородин|bamboo|бамбук|grass|трава\b|heptanol|гептанол|octanol|октанол|nonanol|нонанол|acetate\s*pa\b|ацетат\s*па\b|allyl\s*phenoxy\s*acetate/i,
  },
  {
    family: 'woody',
    regex:
      /cedar|кедр|cedrol|цедрол|кедрол|cedrone|цедрон|cedroxyde|цедроксид|cedryl|цедрил|vertofix|вертофикс|clearwood|клирвуд|patchoul|пачул|healingwood|sandal|сандал|сантал|javanol|яванол|ebanol|эбанол|bacdanol|бакданол|polysantol|полисантол|santalol|санталол|sanjinol|санджинол|dartanol|дартанол|brahmanol|брахманол|firsantol|фирсантол|hindinol|хиндинол|sandalore|сандалор|sandela|сандела|vetiver|ветивер|vetiveryl|ветиверил|khusimol|iso\s*e\s*super|изо\s*е\s*супер|orbitone|орбитон|timberol|тимберол|norlimbanol|норлимбанол|akigalawood|акигалавуд|georgywood|георгивуд|cashmere\s*wood|oud\b|уд\b|удов|agarwood|агаров|guaiac|гваяк|гуаяк|guaiyl|гвайил|hinoki|хиноки|cypress|кипарис|pine\b|сосн|fir\b|пихт|spruce|ель\b|елов|juniper|можжевельник|pinene|пинен|thujene|туйен|camphene|камфен|bornyl|борнил|isobornyl|изоборнил|camphor|камфор|oakmoss|дубовый\s*мох|резиноид\s*дубового\s*мха|moss\b|мох\b|evernyl|эвернил|veramoss|верамосс|treemoss|древесный\s*мох|geosmin|геосмин|terrasol|террасол|humus|гумус|mushroom|грибн|1-octen-3-one|octen-3-one|amyl\s*vinyl\s*ketone|кетон\s*крови|грибной\s*кетон|1-octen-3-ol|octen-3-ol|mushroom\s*alcohol|грибной\s*спирт|caryophyllene|кариофиллен|amyris|амирис|cabreuva|кабреува|rosewood|розовое\s*дерево|bois\s*de\s*rose|palo\s*santo|пало\s*санто|papyrus|папирус|cypriol|циприол|nagarmotha|нагармота|koavone|коавон|kohinool|кохинол|wood\b|вуд\b/i,
  },
  {
    family: 'floral',
    regex:
      /rose\b|роза\b|розов|jasmin|жасмин|hedione|гедион|kharismal|харизмаль|muguet|ландыш|lily|лили|lilial|лилиаль|lyral|лираль|florol|флороль|florosa|флороза|florhydral|флоргидраль|nympheal|нимфеаль|mahonial|махониаль|dupical|дюпикаль|mayol|майоль|cyclamen|цикламен|hydroxycitronellal|гидроксицитронеллаль|bourgeonal|буржеональ|silvial|сильвиаль|suzaral|сузараль|hivernal|хиверналь|meijiff|мейджифф|tuberose|тубероз|gardenia|гардени|ylang|иланг|orange\s*flower|orange\s*blossom|флердоранж|пион\b|peony|peonile|пеониль|magnolia|магноли|freesia|фрези|iris\b|ирис|orris|оррис|violet\b|фиалк|ionone|ионон|iralia|иралия|irone\b|ирон\b|isoraldeine|изоральдеин|heliotrop|гелиотроп|mimosa|мимоз|acalea|акалея|lilac|сирен|terpineol|терпинеол|hyacinth|гиацинт|narcissus|нарцисс|champaca|чампак|frangipani|франжипани|tiare|тиаре|lotus|лотос|osmanthus|османтус|carnation|geranium|герань|geraniol|гераниол|citronellol|цитронеллол|rhodinol|родинол|linalool|линалоол|linalyl\s*acetate|линалилацетат|coranol|коранол|muguesia|мугезия|phenethyl|phenyl\s*ethyl|фенилэтил|benzyl\s*acetate|бензилацетат|benzyl\s*salicylate|бензилсалицилат|amyl\s*salicylate|амил\s*салицилат|амилсалицилат|jasmone|жасмон|jasmolactone|жасмолактон|jasmaprunat|жасмапрунат|jasmopyrane|жасмопиран|indol|индол|aurantiol|аурантиол|methyl\s*anthranilate|метилантранилат|amyl\s*cinnamic|амил\s*коричн|hexyl\s*cinnamic|гексил\s*коричн|diphenyl\s*oxide|дифенилоксид|acetanisole|ацетанисол|hawthorn|боярышник|lavender|лаванд|lavandin|лавандин|chamomile|ромашк|tagetes|бархатц|immortelle|бессмертник|damascenone|дамасценон/i,
  },
];

export function stripApplicationAndNegations(rawText?: string): string {
  if (!rawText) return '';
  return rawText
    .replace(/Применение(?:\s+в\s+композициях)?\s*:[\s\S]*/i, '')
    .replace(/Application(?:s|\s+in\s+compositions)?\s*:[\s\S]*/i, '')
    .replace(/Синонимы\s*:[\s\S]*/i, '')
    .replace(/(?:Скетч\s+ParfClub|ParfClub\s+sketch|Sketch\s+ParfClub|Boceto\s+ParfClub|ParfClub-Skizze)[\s\S]*/i, '')
    .replace(/\bбез\s+[а-яёa-z\s,-]{2,45}/gi, ' ')
    .replace(/\bwithout\s+[a-z\s,-]{2,45}/gi, ' ')
    .trim();
}

/**
 * Deterministically infers a material's primary olfactory family from its name/synonyms
 * and primary scent description (ignoring application suggestions and negations).
 */
export function inferMaterialOlfactoryFamily(
  name: string,
  primaryScentText?: string,
  fallbackFamily: OlfactoryFamilyKey = 'floral'
): OlfactoryFamilyKey {
  const cleanName = (name || '').trim();
  for (const rule of MATERIAL_NAME_FAMILY_RULES) {
    if (rule.regex.test(cleanName)) {
      return rule.family;
    }
  }

  const coreDesc = stripApplicationAndNegations(primaryScentText);
  if (coreDesc) {
    const firstSentence = coreDesc.split(/[.!?;]/)[0] || coreDesc;
    const target = firstSentence.toLowerCase();
    if (/мускус|амбретт/i.test(target)) return 'musk';
    if (/серой\s+амбры|китовой\s+амбры|древесно\s*-\s*амбров|амброво\s*-\s*древесн|амбровый|лабданум|бензоин|ладан|смолист/i.test(target)) return 'amber';
    if (/цитрус|грейпфрут|бергамот|лимон|апельсин|мандарин|лайм|цедр/i.test(target)) return 'citrus';
    if (/кожан|замш|дегт|дёгт|табачн|животн|кастореум|цивет\b/i.test(target)) return 'leathery';
    if (/морск\w*\s+бриз|океан|озоново|акватич|водн|арбуз|огурц/i.test(target)) return 'aquatic';
    if (/карамел|ванил|шоколад|кофе\b|кокосов|клубник|персик|абрикос|ягодн|сливочн|миндал|медов|гурман|ананас|яблочн|яблок|груш|слив/i.test(target)) return 'gourmand';
    if (/прян|специ|перец|перч|кориц|гвоздик|кардамон|имбир|мускатн|аниса|анисов/i.test(target)) return 'spicy';
    if (/зелен|травян|травы|листьев|листвы|стеблей|хвойн|соснов|мятн|гальбанум|овощн/i.test(target)) return 'green';
    if (/древесн|кедр|сандал|пачул|ветивер|удов|мшист|землист|грибн|мицели|почв|гумус|окисленн\w*\s+металл|металлическ\w*\s+обертон|камфор/i.test(target)) return 'woody';
    if (/цветочн|розы|розов|жасмин|ландыш|фиалк|ирис|мимоз|тубероз|геран|лаванд|нероли|лили|сирен|гелиотроп|боярышник|ромашки/i.test(target)) return 'floral';
  }

  return fallbackFamily;
}

export function extractMaterialLookupKeys(rawName: string, synonyms?: string[]): string[] {
  const keys = new Set<string>();
  const rawParts = [
    rawName,
    ...rawName.split('/'),
    ...(synonyms || []),
  ];

  for (const part of rawParts) {
    if (!part) continue;
    const base = part
      .toLowerCase()
      .replace(/ё/g, 'е')
      .replace(/[®™©]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!base) continue;
    keys.add(base);

    const stripped = base
      .replace(/\([^)]*\)/g, ' ')
      .replace(/\b(?:n°|no\.?|#)\s*\d+\b/gi, ' ')
      .replace(/\b\d{5,7}\b/g, ' ')
      .replace(/\b\d+(?:[.,]\d+)?\s*%\s*(?:in\s+|в\s+)?(?:dpg|дпг|tec|тэк|pg|dep|etoh|dowanol|bb|ipm|спирт\w*)?\b/gi, ' ')
      .replace(/\b(?:in\s+|в\s+)(?:dpg|дпг|tec|тэк|pg|dep|etoh|dowanol|bb|ipm)\b/gi, ' ')
      .replace(/\b(?:кристаллическое\s+вещество|кристаллы|crystals|crist|natural|натуральный|aka\b.*)\b/gi, ' ')
      .replace(/\b(?:firmenich|givaudan|iff|symrise|takasago|ventos|bedoukian|synarome|robertet|biolandes|vigon|kao|mane)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (stripped.length >= 2) {
      keys.add(stripped);
      // Also add variant without quality grade suffixes (HC, TT, Total, Super, DL, F, LT, Coeur)
      const withoutGrade = stripped
        .replace(/\b(?:hc|tt|total|тотал|super|супер|dl|lt|coeur|forte|форте)\b/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (withoutGrade.length >= 3) {
        keys.add(withoutGrade);
      }
      // Normalize Res. <-> Resinoid and Abs. <-> Absolute and EO <-> Essential Oil
      if (/\bres\.?\b/i.test(stripped)) {
        keys.add(stripped.replace(/\bres\.?\b/gi, 'resinoid').replace(/\s+/g, ' ').trim());
        keys.add(stripped.replace(/\bres\.?\b/gi, '').replace(/\s+/g, ' ').trim());
      }
      if (/\bresinoid\b/i.test(stripped)) {
        keys.add(stripped.replace(/\bresinoid\b/gi, 'res.').replace(/\s+/g, ' ').trim());
        keys.add(stripped.replace(/\bresinoid\b/gi, 'res').replace(/\s+/g, ' ').trim());
        keys.add(stripped.replace(/\bresinoid\b/gi, '').replace(/\s+/g, ' ').trim());
      }
      if (/\babs\.?\b/i.test(stripped)) {
        keys.add(stripped.replace(/\babs\.?\b/gi, 'absolute').replace(/\s+/g, ' ').trim());
      }
    }
  }

  return Array.from(keys).filter((k) => k.length >= 2);
}

function normalizeCasKey(rawCas?: string): string {
  if (!rawCas) return '';
  const m = rawCas.match(/\b(\d{2,7}-\d{2}-\d)\b/);
  return m ? m[1] : rawCas.replace(/^cas\s*[:#-]?\s*/i, '').trim().toLowerCase();
}

function parseLongevityHours(raw?: string, tier?: NoteTier): number {
  if (raw) {
    const lower = raw.toLowerCase();
    const numMatch = lower.match(/(\d+(?:[.,]\d+)?)/);
    if (numMatch) {
      const val = parseFloat(numMatch[1].replace(',', '.'));
      if (lower.includes('нед') || lower.includes('week')) return Math.min(400, Math.round(val * 168));
      if (lower.includes('дн') || lower.includes('сут') || lower.includes('day')) return Math.min(400, Math.round(val * 24));
      if (lower.includes('мес') || lower.includes('month')) return 400;
      return Math.max(1, Math.min(400, Math.round(val)));
    }
  }
  if (tier === 'top') return 8;
  if (tier === 'heart') return 48;
  if (tier === 'base') return 200;
  return 12;
}

export function getVolatilityLabel(hours: number, tier: NoteTier): FraterworksMaterialPassport['volatilityLabel'] {
  if (hours >= 240) return 'Fixative (Ultra-Base)';
  if (hours >= 96 || tier === 'base') return 'Low (Base)';
  if (hours >= 18 || tier === 'heart') return 'Medium (Heart)';
  return 'High (Top)';
}

const REF_BY_CAS = new Map<string, FraterworksMaterialPassport>();
const REF_BY_KEY = new Map<string, FraterworksMaterialPassport>();

for (const ref of FRATERWORKS_REFERENCE_MATERIALS) {
  const cas = normalizeCasKey(ref.inciOrCas);
  if (cas) REF_BY_CAS.set(cas, ref);
  for (const key of extractMaterialLookupKeys(ref.name, ref.synonyms)) {
    if (!REF_BY_KEY.has(key)) {
      REF_BY_KEY.set(key, ref);
    }
  }
}

const PASSPORT_OBJECT_CACHE = new WeakMap<object, FraterworksMaterialPassport>();

function findReferencePassport(rawName: string, rawCas?: string, synonyms?: string[]): FraterworksMaterialPassport | undefined {
  const casClean = normalizeCasKey(rawCas);
  if (casClean) {
    const byCas = REF_BY_CAS.get(casClean);
    if (byCas) return byCas;
  }
  const lookupKeys = extractMaterialLookupKeys(rawName, synonyms);
  for (const key of lookupKeys) {
    const exact = REF_BY_KEY.get(key);
    if (exact) return exact;
  }
  return undefined;
}

function isStaleAutoBreakdown(breakdown?: ScentFacetBreakdown[]): boolean {
  if (!breakdown || breakdown.length === 0) return true;
  return GENERIC_AUTO_FACET_SET.has(breakdown[0].facet);
}

/**
 * Resolves a complete Fraterworks-style Scent Passport for any ingredient, library item, or formula component.
 */
export function getMaterialScentPassport(item: {
  id?: string;
  name: string;
  inciOrCas?: string;
  synonyms?: string[];
  family: OlfactoryFamilyKey;
  tier: NoteTier;
  origin?: IngredientOrigin;
  odorImpact?: number;
  substantivityHours?: number;
  averageUsePercent?: string;
  scentBreakdown?: ScentFacetBreakdown[];
  ifraLimitPercent?: number;
  longevityLabel?: string;
  blotterLongevity?: string;
  sillage?: 'intimate' | 'moderate' | 'strong';
  olfactoryNotes?: string;
  scentDescription?: string;
  properties?: string;
}): FraterworksMaterialPassport {
  const cached = PASSPORT_OBJECT_CACHE.get(item);
  if (cached) return cached;

  const nameClean = (item.name || '').trim().toLowerCase();

  // 1. Check reference database match by CAS or normalized lookup keys
  const refMatch = findReferencePassport(item.name || '', item.inciOrCas, item.synonyms);
  const ifraStd = resolveIfraStandard({
    name: item.name,
    inciOrCas: item.inciOrCas || refMatch?.inciOrCas,
    synonyms: item.synonyms || refMatch?.synonyms,
  });

  if (refMatch) {
    const hours = item.substantivityHours ?? refMatch.substantivityHours;
    const resolvedIfraLimit =
      ifraStd
        ? ifraStd.status === 'exempt_fcf' || ifraStd.status === 'unrestricted'
          ? undefined
          : ifraStd.category4LimitPercent
        : (item.ifraLimitPercent ?? refMatch.ifraLimitPercent);
    const useCustomBreakdown =
      item.scentBreakdown && item.scentBreakdown.length > 0 && !isStaleAutoBreakdown(item.scentBreakdown);
    const resolved: FraterworksMaterialPassport = {
      ...refMatch,
      id: item.id || refMatch.id,
      name: item.name || refMatch.name,
      family: refMatch.family,
      odorImpact: item.odorImpact ?? refMatch.odorImpact,
      substantivityHours: hours,
      averageUsePercent: item.averageUsePercent ?? refMatch.averageUsePercent,
      scentBreakdown: useCustomBreakdown ? item.scentBreakdown! : refMatch.scentBreakdown,
      ifraLimitPercent: resolvedIfraLimit,
      ifraStatus: ifraStd?.status,
      volatilityLabel: getVolatilityLabel(hours, item.tier || refMatch.tier),
    };
    PASSPORT_OBJECT_CACHE.set(item, resolved);
    return resolved;
  }

  const trueFamily: OlfactoryFamilyKey =
    item.tier === 'solvent'
      ? item.family
      : inferMaterialOlfactoryFamily(item.name, item.scentDescription || item.olfactoryNotes, item.family);

  // 2. Infer substantivity hours
  const substantivityHours =
    item.substantivityHours ??
    parseLongevityHours(item.longevityLabel || item.blotterLongevity, item.tier);

  // 3. Infer Odor Impact (10 - 1000) using name + primary scent description (without application notes)
  let odorImpact = item.odorImpact;
  const primaryScentText = stripApplicationAndNegations(item.scentDescription || item.olfactoryNotes);
  const combinedPrimaryText = `${item.name} ${primaryScentText}`.toLowerCase();

  if (odorImpact === undefined) {
    if (item.tier === 'solvent') {
      odorImpact = 1;
    } else if (
      /aldehyde\s*c-?(?:6|7|8|9|10|11|12)|альдегид\s*с-?(?:6|7|8|9|10|11|12)|aldehyde\s*supra|альдегид\s*супра|damascen|дамасцен|pyrazine|пиразин|javanol|яванол|ambrocenide|амброценид|ambermax|амбермакс|amber\s*xtreme|амбер\s*экстрим|civet\b|цивет|castoreum|кастореум|calone|калон|geosmin|геосмин|safraleine|сафралеин|indol|индол|skatole|скатол|rose\s*oxide|роза\s*оксид|1-octen-3-one/i.test(
        item.name
      )
    ) {
      odorImpact = 550;
    } else if (/absolute|абсолют|co2|cinnamon|кориц|clove|гвоздик|patchouli|пачули|oud\b|уд\b|maltol|мальтол|vanillin|ванилин|ionone|ионон|iralia|иралия|lactone|лактон|coumarin|кумарин|oakmoss|дубовый мох|evernyl|эвернил/i.test(combinedPrimaryText)) {
      odorImpact = 220;
    } else if (item.sillage === 'strong') {
      odorImpact = 240;
    } else if (item.sillage === 'intimate') {
      odorImpact = 70;
    } else {
      odorImpact = item.tier === 'top' ? 115 : item.tier === 'heart' ? 130 : 150;
    }
  }

  // 4. Infer average use %
  let averageUsePercent = item.averageUsePercent;
  if (!averageUsePercent) {
    if (odorImpact >= 450) averageUsePercent = '0.02% – 0.8%';
    else if (odorImpact >= 220) averageUsePercent = '0.2% – 5%';
    else if (odorImpact >= 120) averageUsePercent = '1% – 15%';
    else averageUsePercent = '3% – 30%';
  }

  // 5. Infer multi-facet scentBreakdown
  const hasValidCustomBreakdown =
    item.scentBreakdown &&
    item.scentBreakdown.length > 0 &&
    item.scentBreakdown[0].family === trueFamily &&
    !isStaleAutoBreakdown(item.scentBreakdown);

  let scentBreakdown = hasValidCustomBreakdown ? item.scentBreakdown : undefined;
  if (!scentBreakdown || scentBreakdown.length === 0) {
    const detectedSecondary: Array<{ family: OlfactoryFamilyKey; facet: string }> = [];
    for (const rule of SECONDARY_FAMILY_KEYWORDS) {
      if (rule.family !== trueFamily && rule.regex.test(combinedPrimaryText)) {
        detectedSecondary.push({ family: rule.family, facet: rule.facet });
        if (detectedSecondary.length >= 2) break;
      }
    }

    let primaryLabel = DEFAULT_PRIMARY_FACET_LABEL[trueFamily] || 'Primary Accord';

    // Domain-aware facet refinement based on material name and core olfactory description:
    if (/грибн|мицели|боровик|matsutake|mushroom/i.test(combinedPrimaryText)) {
      primaryLabel = 'Fungal Mushroom & Earth';
    } else if (/петрикор|сыр\w*\s+земл|гумус|geosmin|почв/i.test(combinedPrimaryText)) {
      primaryLabel = 'Wet Petrichor & Garden Earth';
    } else if (trueFamily === 'woody' && /хвойн|сосн|пихт|ель\b|можжевел|juniper|pine/i.test(combinedPrimaryText)) {
      primaryLabel = 'Juniper / Phellandrene Wood';
    } else if (trueFamily === 'amber' && /сух\w*\s+древес|древесно\s*-\s*амбр|лучист|супер\s*амбр|amber\s*xtreme|ambrocenide/i.test(combinedPrimaryText)) {
      primaryLabel = 'Radiant Dry Wood-Amber';
    } else if (trueFamily === 'aquatic' && /морск|бриз|океан|солен|saline/i.test(combinedPrimaryText)) {
      primaryLabel = 'Crisp Marine & Saline Ozone';
    } else if (trueFamily === 'gourmand' && /кокос|лактон|сливочн|молочн/i.test(combinedPrimaryText)) {
      primaryLabel = 'Lactonic Milky Skin';
    }

    // Specific secondary facets:
    if (/металл|кров|окислен|iron|blood/i.test(combinedPrimaryText) && primaryLabel !== 'Metallic Blood & Cold Iron') {
      if (!detectedSecondary.some(d => d.facet.includes('Metallic') || d.facet.includes('Metal'))) {
        detectedSecondary.unshift({ family: 'woody', facet: 'Metallic Blood & Cold Iron' });
      }
    }
    if (detectedSecondary.length > 2) {
      detectedSecondary.length = 2;
    }

    if (detectedSecondary.length === 2) {
      scentBreakdown = [
        { facet: primaryLabel, family: trueFamily, percent: 65 },
        { facet: detectedSecondary[0].facet, family: detectedSecondary[0].family, percent: 22 },
        { facet: detectedSecondary[1].facet, family: detectedSecondary[1].family, percent: 13 },
      ];
    } else if (detectedSecondary.length === 1) {
      const fallback = COMPLEMENTARY_FAMILY_MAP[trueFamily];
      if (fallback && fallback.family !== detectedSecondary[0].family) {
        scentBreakdown = [
          { facet: primaryLabel, family: trueFamily, percent: 65 },
          { facet: detectedSecondary[0].facet, family: detectedSecondary[0].family, percent: 25 },
          { facet: fallback.facet, family: fallback.family, percent: 10 },
        ];
      } else {
        scentBreakdown = [
          { facet: primaryLabel, family: trueFamily, percent: 75 },
          { facet: detectedSecondary[0].facet, family: detectedSecondary[0].family, percent: 25 },
        ];
      }
    } else {
      const fallback = COMPLEMENTARY_FAMILY_MAP[trueFamily];
      scentBreakdown = [
        { facet: primaryLabel, family: trueFamily, percent: 80 },
        { facet: fallback.facet, family: fallback.family, percent: 20 },
      ];
    }
  }

  const resolvedIfraLimit =
    ifraStd
      ? ifraStd.status === 'exempt_fcf' || ifraStd.status === 'unrestricted'
        ? undefined
        : ifraStd.category4LimitPercent
      : item.ifraLimitPercent;

  const resolved: FraterworksMaterialPassport = {
    id: item.id || `auto-${nameClean}`,
    name: item.name,
    inciOrCas: item.inciOrCas,
    synonyms: item.synonyms || [],
    family: trueFamily,
    tier: item.tier,
    origin: item.origin || 'synthetic',
    odorImpact,
    substantivityHours,
    averageUsePercent,
    ifraLimitPercent: resolvedIfraLimit,
    ifraStatus: ifraStd?.status,
    scentBreakdown,
    scentDescription: item.olfactoryNotes || item.scentDescription || '',
    volatilityLabel: getVolatilityLabel(substantivityHours, item.tier),
  };
  PASSPORT_OBJECT_CACHE.set(item, resolved);
  return resolved;
}

const INGREDIENTS_INDEX_CACHE = new WeakMap<
  Ingredient[],
  { byId: Map<string, Ingredient>; byKey: Map<string, Ingredient> }
>();
const LIBRARY_INDEX_CACHE = new WeakMap<LibraryIngredient[], Map<string, LibraryIngredient>>();

function getIngredientsIndex(ingredients: Ingredient[]) {
  let cached = INGREDIENTS_INDEX_CACHE.get(ingredients);
  if (cached) return cached;
  const byId = new Map<string, Ingredient>();
  const byKey = new Map<string, Ingredient>();
  for (const ing of ingredients) {
    byId.set(ing.id, ing);
    for (const key of extractMaterialLookupKeys(ing.name, ing.synonyms)) {
      if (!byKey.has(key)) byKey.set(key, ing);
    }
  }
  cached = { byId, byKey };
  INGREDIENTS_INDEX_CACHE.set(ingredients, cached);
  return cached;
}

function getLibraryIndex(library: LibraryIngredient[]) {
  let cached = LIBRARY_INDEX_CACHE.get(library);
  if (cached) return cached;
  const byKey = new Map<string, LibraryIngredient>();
  for (const lib of library) {
    for (const key of extractMaterialLookupKeys(lib.name, lib.synonyms)) {
      if (!byKey.has(key)) byKey.set(key, lib);
    }
  }
  LIBRARY_INDEX_CACHE.set(library, byKey);
  return byKey;
}

export function resolveComponentPassport(
  comp: FormulaComponent,
  ingredients: Ingredient[],
  library: LibraryIngredient[] = []
): FraterworksMaterialPassport {
  const ingIdx = getIngredientsIndex(ingredients);
  const compKeys = extractMaterialLookupKeys(comp.name);
  let ing = comp.ingredientId ? ingIdx.byId.get(comp.ingredientId) : undefined;
  if (!ing) {
    for (const k of compKeys) {
      const found = ingIdx.byKey.get(k);
      if (found) {
        ing = found;
        break;
      }
    }
  }

  if (ing) {
    return getMaterialScentPassport(ing);
  }

  if (library.length > 0) {
    const libIdx = getLibraryIndex(library);
    for (const k of compKeys) {
      const lib = libIdx.get(k);
      if (lib) {
        return getMaterialScentPassport(lib);
      }
    }
  }

  const trueFamily =
    comp.tier === 'solvent'
      ? comp.family
      : inferMaterialOlfactoryFamily(comp.name, undefined, comp.family);
  const cleanNote = stripApplicationAndNegations(comp.note);

  return getMaterialScentPassport({
    id: comp.id,
    name: comp.name,
    family: trueFamily,
    tier: comp.tier,
    olfactoryNotes: cleanNote || undefined,
  });
}

const FACET_TRANSLATIONS: Record<string, Record<AppLanguage, string>> = {
  "Fresh Citrus Peel": { ru: "Свежая цитрусовая цедра",    },
  "Radiant Floral Heart": { ru: "Сияющее цветочное сердце",    },
  "Dry Wood Structure": { ru: "Сухая древесная структура",    },
  "Aromatic Spice": { ru: "Ароматическая пряность",    },
  "Warm Resinous Amber": { ru: "Тёплая смолистая амбра",    },
  "Crisp Green Leaf": { ru: "Хрустящий зелёный лист",    },
  "Velvety Skin Musk": { ru: "Бархатистый мускус кожи",    },
  "Sweet Gourmand Note": { ru: "Сладкая гурманская нота",    },
  "Fresh Marine Breeze": { ru: "Свежий морской бриз",    },
  "Smoky Suede Leather": { ru: "Дымная замшевая кожа",    },
  "Primary Accord": { ru: "Основной аккорд",    },
  "Fungal Mushroom & Earth": { ru: "Грибной мицелий и сырая земля",    },
  "Metallic Blood & Cold Iron": { ru: "Окисленный металл и аккорд крови",    },
  "Damp Forest Moss": { ru: "Влажный лесной мох",    },
  "Wet Petrichor & Garden Earth": { ru: "Влажный петрикор и садовая земля",    },
  "Mineral Rain & Ozone": { ru: "Минеральный дождь и озон",    },
  "Woody Beetroot Undertone": { ru: "Древесно-свекольный обертон",    },
  "Fungal Mushroom & Forest Soil": { ru: "Грибной мицелий и лесная почва",    },
  "Damp Moss & Wet Grass": { ru: "Сырой мох и влажная трава",    },
  "Metallic Mineral Nuance": { ru: "Металлический минеральный нюанс",    },
  "Crisp Marine & Saline Ozone": { ru: "Морской бриз и солёный озон",    },
  "Clean Linen & Aldehydic Metal": { ru: "Чистый лён и альдегидный металл",    },
  "Dewy Muguet Nuance": { ru: "Росистый ландыш",    },
  "Sharp Cedar & Incense": { ru: "Острый кедр и ладан",    },
  "Warm Velvet Musk": { ru: "Тёплый бархатный мускус",    },
  "Fresh Waterfall & Ozonic Melon": { ru: "Свежий водопад и озоновая дыня",    },
  "Animalic Leather Nuance": { ru: "Анималистично-кожаный нюанс",    },
  "Animalic Musk Skin": { ru: "Анималистичный мускус кожи",    },
  "Balsamic Amber": { ru: "Бальзамическая амбра",    },
  "Balsamic Benzoin": { ru: "Бальзамический бензоин",    },
  "Balsamic Vanilla Warmth": { ru: "Бальзамическое тепло ванили",    },
  "Bergamot / Petitgrain Citrus": { ru: "Бергамот / петитгрейн",    },
  "Bitter Grapefruit Peel": { ru: "Горькая цедра грейпфрута",    },
  "Bitter Petitgrain Leaf": { ru: "Горький лист петитгрейна",    },
  "Blood Orange / Citrus Peel": { ru: "Кровавый апельсин / цедра",    },
  "Camphoraceous Earthy Wood": { ru: "Камфорно-землистое дерево",    },
  "Citrus Zest": { ru: "Цитрусовая цедра",    },
  "Clean Powdery Violet": { ru: "Чистая пудровая фиалка",    },
  "Clean Skin Musk": { ru: "Чистый мускус «второй кожи»",    },
  "Clean Soapy Floral": { ru: "Чистый мыльно-цветочный тон",    },
  "Clean White Musk": { ru: "Чистый белый мускус",    },
  "Coniferous Pine Wood": { ru: "Хвойная сосновая древесина",    },
  "Cooked Strawberry Jam": { ru: "Клубничное варенье",    },
  "Cool Frankincense / Pine": { ru: "Прохладный ладан / сосна",    },
  "Creamy Mysore Sandalwood": { ru: "Кремовый майсурский сандал",    },
  "Crisp Dewy Lift": { ru: "Свежая росистая нота",    },
  "Crushed Fresh Cut Grass": { ru: "Скошенная зелёная трава",    },
  "Damp Mossy Green": { ru: "Влажная мшистая зелень",    },
  "Dark Cocoa / Wine Cellar": { ru: "Тёмное какао / винный погреб",    },
  "Dewy Green Tea": { ru: "Росистый зелёный чай",    },
  "Dried Plum / Honeyed Wine": { ru: "Чернослив / медовое вино",    },
  "Dry Amber Undertone": { ru: "Сухой амбровый подтон",    },
  "Dry Ambergris": { ru: "Сухая серая амбра",    },
  "Dry Cedar / Incense": { ru: "Сухой кедр / ладан",    },
  "Dry Driftwood": { ru: "Сухое морское дерево",    },
  "Earl Grey Spice": { ru: "Пряный чай Эрл Грей",    },
  "Earthy Root & Dry Wood": { ru: "Землистые корни и сухое дерево",    },
  "Effervescent Pink Berry Spice": { ru: "Искристые ягоды розового перца",    },
  "Floral Nuance": { ru: "Цветочный нюанс",    },
  "Fresh Floral Muguet / Lavender": { ru: "Свежий ландыш / лаванда",    },
  "Fresh Watermelon / Melon Rind": { ru: "Свежий арбуз / корка дыни",    },
  "Green Foliage": { ru: "Зелёная листва",    },
  "Herbal Green Leaf": { ru: "Травянистый зелёный лист",    },
  "Juniper / Phellandrene Wood": { ru: "Можжевельник / фелландрен",    },
  "Lactonic Milky Skin": { ru: "Лактонно-молочная мягкость",    },
  "Lavender / Linalyl Floral": { ru: "Лаванда / линалиловый цвет",    },
  "Leather & Smoke": { ru: "Кожа и лёгкий дым",    },
  "Lily of the Valley Floral": { ru: "Цветок ландыша",    },
  "Marine / Ozone": { ru: "Морской озон",    },
  "Metallic Rose / Grapefruit": { ru: "Металлическая роза / грейпфрут",    },
  "Metallic Sparkling Citrus Zest": { ru: "Искрящаяся металлическая цедра",    },
  "Mineral Ambergris": { ru: "Минеральная серая амбра",    },
  "New-Mown Sweet Hay": { ru: "Сладкое свежескошенное сено",    },
  "Ocean Breeze & Oyster Shell": { ru: "Океанский бриз и ракушка",    },
  "Petitgrain / Zesty Green": { ru: "Петитгрейн / зелёная цедра",    },
  "Phenolic Birch / Osmathus": { ru: "Берёзовый дёготь / османтус",    },
  "Pipe Tobacco / Tea Leaf": { ru: "Трубочный табак / чайный лист",    },
  "Powdery Floral Violet": { ru: "Пудровая фиалка",    },
  "Powdery Heliotrope": { ru: "Пудровый гелиотроп",    },
  "Radiant Citrus Lift": { ru: "Сияющий цитрусовый подъём",    },
  "Radiant Dry Wood-Amber": { ru: "Сияющее сухое амбродерево",    },
  "Resinous Balsamic Amber": { ru: "Смолистая бальзамическая амбра",    },
  "Resinous Cedar": { ru: "Смолистый атласский кедр",    },
  "Rich Amber Resin": { ru: "Богатая амбровая смола",    },
  "Rich Bulgarian Rose": { ru: "Богатая болгарская роза",    },
  "Rosewood Bark": { ru: "Кора розового дерева",    },
  "Rosy Fruity Nuance": { ru: "Розово-фруктовый нюанс",    },
  "Saline Marine": { ru: "Солоновато-морской акцент",    },
  "Sharp Cedar / Oud Smoke": { ru: "Кедр и дымный уд",    },
  "Skin Musk / Iris": { ru: "Мускус кожи и нежный ирис",    },
  "Smoky Birch Wood": { ru: "Дымная берёзовая древесина",    },
  "Smoky Leather / Vetiverol": { ru: "Дымная кожа и ветиверол",    },
  "Soft Glove Suede Leather": { ru: "Мягкая перчаточная замша",    },
  "Soft Musk": { ru: "Мягкий мускус",    },
  "Soft Powdery Trail": { ru: "Мягкий пудровый шлейф",    },
  "Soft Suede Leather": { ru: "Мягкая замшевая кожа",    },
  "Solar Amber / Fruit": { ru: "Солнечная амбра и фрукты",    },
  "Sparkling Bergamot Zest": { ru: "Искристая цедра бергамота",    },
  "Sparkling Ozonic Air": { ru: "Искрящийся озоновый воздух",    },
  "Spiced Cardamom / Pepper": { ru: "Пряный кардамон и перец",    },
  "Spun Sugar / Caramel": { ru: "Сахарная вата / карамель",    },
  "Stewed Plum / Berry Jam": { ru: "Вяленая слива / ягодный джем",    },
  "Sweet / Fruity": { ru: "Сладкий / фруктовый",    },
  "Sweet Blackberry Fruit": { ru: "Сладкая ежевика",    },
  "Sweet Creamy Vanilla": { ru: "Сладкая сливочная ваниль",    },
  "Toasted Warm Amber": { ru: "Тёплая поджаренная амбра",    },
  "Tonka Bean / Marzipan": { ru: "Бобы тонка / марципан",    },
  "Transparent Jasmine": { ru: "Прозрачный жасмин",    },
  "Unripe Green Banana / Apple": { ru: "Зелёный банан / кислое яблоко",    },
  "Velvety Cedarwood": { ru: "Бархатистый кедр",    },
  "Vetiver-Amber Undertone": { ru: "Ветиверово-амбровый подтон",    },
  "Warm Antique Leather": { ru: "Тёплая антикварная кожа",    },
  "Warm Cashmere Musk": { ru: "Тёплый кашемировый мускус",    },
  "Warm Fougère Amber": { ru: "Тёплая фужерная амбра",    },
  "Warm Pencil Cedarwood": { ru: "Карандашный кедр",    },
  "Warm Spice": { ru: "Тёплые специи",    },
  "Warm Woody Bark": { ru: "Тёплая древесная кора",    },
  "Woody Core": { ru: "Древесное ядро",    },
  "Primary Citrus / Floral": { ru: "Основная цитрусово-цветочная грань",    },
  "Secondary Nuance": { ru: "Вторичный зелёный нюанс",    },
};

export function getLocalizedFacetName(facetName: string, language: AppLanguage): string {
  const clean = facetName.trim();
  const entry = FACET_TRANSLATIONS[clean];
  if (entry) return entry[language] || clean;
  return clean;
}

export function getLocalizedVolatilityLabel(volatility: string, language: AppLanguage): string {
  if (language === "ru") {
    if (volatility.startsWith("High")) return "Высокая (Верх)";
    if (volatility.startsWith("Medium")) return "Средняя (Сердце)";
    if (volatility.startsWith("Low")) return "Низкая (База)";
    if (volatility.startsWith("Fixative")) return "Фиксатор (Ультра-база)";
    return volatility;
  }
  if (language === "it") {
    if (volatility.startsWith("High")) return "Alta (Testa)";
    if (volatility.startsWith("Medium")) return "Media (Cuore)";
    if (volatility.startsWith("Low")) return "Bassa (Fondo)";
    if (volatility.startsWith("Fixative")) return "Fissativo (Ultra-fondo)";
    return volatility;
  }
  if (language === "es") {
    if (volatility.startsWith("High")) return "Alta (Salida)";
    if (volatility.startsWith("Medium")) return "Media (Corazón)";
    if (volatility.startsWith("Low")) return "Baja (Fondo)";
    if (volatility.startsWith("Fixative")) return "Fijador (Ultra-fondo)";
    return volatility;
  }
  if (language === "de") {
    if (volatility.startsWith("High")) return "Hoch (Kopf)";
    if (volatility.startsWith("Medium")) return "Mittel (Herz)";
    if (volatility.startsWith("Low")) return "Niedrig (Basis)";
    if (volatility.startsWith("Fixative")) return "Fixateur (Ultra-Basis)";
    return volatility;
  }
  return volatility;
}
