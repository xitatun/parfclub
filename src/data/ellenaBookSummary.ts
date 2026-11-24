import type { AppLanguage } from '../types/perfume';

export interface EllenaChapterDigest {
  id: string;
  roman: string;
  pages: string;
  title: Record<AppLanguage, string>;
  subtitle: Record<AppLanguage, string>;
  keyQuote?: Record<AppLanguage, string>;
  takeaways: Record<AppLanguage, string[]>;
}

export interface EllenaOdorCategory {
  id: string;
  name: Record<AppLanguage, string>;
  subgroups: Record<AppLanguage, string>;
  benchmarks: string;
}

export interface EllenaIllusionAccord {
  fruit: Record<AppLanguage, string>;
  formula: Record<AppLanguage, string>;
  mechanism: Record<AppLanguage, string>;
}

export interface EllenaTypology {
  id: string;
  name: Record<AppLanguage, string>;
  essence: Record<AppLanguage, string>;
}

export interface EllenaGlossaryTerm {
  term: Record<AppLanguage, string>;
  definition: Record<AppLanguage, string>;
}

export const ELLENA_PROPORTION_SCALE = [
  1, 2, 3, 5, 7, 10, 15, 20, 30, 50, 70, 100, 150, 200, 300,
];

export const ELLENA_BOOK_META = {
  author: 'Jean-Claude Ellena',
  titleRu: 'Парфюмерия: Алхимия аромата',
  titleOriginal: 'Perfume: The Alchemy of Scent',
  publisher: 'Arcade Publishing, 2011 · 105 с.',
  introLead: {
    ru: 'Краткий практический конспект-перевод книги главного парфюмера Hermès Жан-Клода Эллены: от истории синтетики и устройства обоняния до его личной палитры из 200 веществ, таблицы пропорций 1–300, 9 ольфакторных категорий, формул-иллюзий и запуска аромата на рынок.',
    en: 'Concise practical digest of Jean-Claude Ellena’s classic book (in-house perfumer of Hermès): covering the birth of synthetic perfumery, olfaction mechanics, his sub-200 material palette, the 1–300 proportion scale, 9 odor categories, olfactory illusion accords, and bringing a fragrance to market.',
    it: 'Sintesi pratica del libro di Jean-Claude Ellena: storia della profumeria moderna, olfatto, palette di <200 materie prime, scala di proporzioni 1–300, 9 categorie olfattive e illusioni olfattive.',
    es: 'Resumen práctico del libro de Jean-Claude Ellena: historia moderna, olfato, paleta de <200 materias, escala 1–300, 9 categorías olfativas e ilusiones olfativas.',
    de: 'Praxis-Zusammenfassung von Jean-Claude Ellenas Buch: moderne Parfümerie, Geruchssinn, <200-Rohstoff-Palette, 1–300-Skala, 9 Duftkategorien und olfaktorische Illusionen.',
  } as Record<AppLanguage, string>,
};

export const ELLENA_CHAPTERS: EllenaChapterDigest[] = [
  {
    id: 'intro',
    roman: '0',
    pages: 'с. 9–10',
    title: {
      ru: 'Введение: студия без лаборатории и парфюмерия как язык',
      en: 'Introduction: A Studio Apart from the Lab & Perfume as Language',
      it: 'Introduzione: studio senza laboratorio e profumo come linguaggio',
      es: 'Introducción: un estudio aparte del laboratorio y el perfume como lenguaje',
      de: 'Einleitung: Studio fernab des Labors & Parfüm als Sprache',
    },
    subtitle: {
      ru: 'Почему Эллена работает с бумагой и карандашом в тишине вдали от флаконов',
      en: 'Why Ellena writes formulas in silence away from the bottle organ',
      it: 'Perché Ellena scrive formule in silenzio lontano dai flaconi',
      es: 'Por qué Ellena escribe fórmulas en silencio lejos de los frascos',
      de: 'Warum Ellena Formeln in Stille fernab der Orgel schreibt',
    },
    keyQuote: {
      ru: '«Мой нос — это всего лишь измерительный прибор; духи создаются в голове, а затем выверяются на блоттере».',
      en: '“My nose is merely a measuring instrument; perfume is composed in the mind and verified on blotters.”',
      it: '«Il mio naso è solo uno strumento di misura; il profumo nasce nella mente.»',
      es: '«Mi nariz es solo un instrumento de medida; el perfume se compone en la mente.»',
      de: '„Meine Nase ist nur ein Messinstrument; das Parfüm entsteht im Kopf.“',
    },
    takeaways: {
      ru: [
        'Студия Эллены в окрестностях Грасса намеренно отделена от лаборатории, чтобы избегать постоянной ольфакторной усталости от фоновых запахов.',
        'Парфюмерная композиция строится как язык: у неё есть словарь (сырьё), грамматика (сочетаемость) и синтаксис (пропорции и ритм).',
        'Формулы записываются письменно в тишине, после чего ассистент взвешивает образцы с точностью до миллиграмма.',
      ],
      en: [
        'Ellena’s Grasse-area studio is intentionally separated from the compounding lab to prevent background olfactory fatigue.',
        'Perfumery behaves like a language with vocabulary (raw materials), grammar (compatibility), and syntax (proportions and rhythm).',
        'Formulas are drafted silently on paper and compounded by an assistant to milligram precision.',
      ],
      it: [
        'Lo studio di Ellena vicino a Grasse è separato dal laboratorio per evitare la fatica olfattiva.',
        'La composizione funziona come un linguaggio con vocabolario, grammatica e sintassi.',
        'Le formule vengono scritte su carta e pesate al milligrammo.',
      ],
      es: [
        'El estudio de Ellena cerca de Grasse está separado del laboratorio para evitar la fatiga olfativa.',
        'La perfumería funciona como un lenguaje con vocabulario, gramática y sintaxis.',
        'Las fórmulas se redactan en papel y se pesan al miligramo.',
      ],
      de: [
        'Ellenas Studio bei Grasse ist bewusst vom Labor getrennt, um Geruchsermüdung zu vermeiden.',
        'Parfümerie funktioniert wie eine Sprache mit Vokabular, Grammatik und Syntax.',
        'Formeln werden auf Papier entworfen und milligrammgenau ausgewogen.',
      ],
    },
  },
  {
    id: 'ch1',
    roman: 'I',
    pages: 'с. 11–18',
    title: {
      ru: 'Рождение современной парфюмерии',
      en: 'The Birth of Modern Perfumery',
      it: 'La nascita della profumeria moderna',
      es: 'El nacimiento de la perfumería moderna',
      de: 'Die Geburt der modernen Parfümerie',
    },
    subtitle: {
      ru: 'От синтетической революции конца XIX века до нишевого ренессанса 2000-х',
      en: 'From the late-19th-century synthetic revolution to the 2000s niche renaissance',
      it: 'Dalla rivoluzione sintetica di fine Ottocento al rinascimento di nicchia',
      es: 'De la revolución sintética del siglo XIX al renacimiento nicho',
      de: 'Von der Synthese-Revolution des 19. Jh. bis zur Nischenrenaissance',
    },
    takeaways: {
      ru: [
        'Конец XIX века — перелом: появление альдегидов, иононов, фенилэтилового спирта (PEA), ванилина, кумарина и первых синтетических мускусов превратило ремесло в абстрактное искусство.',
        '«Парфюмерная амбра» — это не ископаемый янтарь и не серая амбра, а аккорд из ванилина и лабданума (цистуса).',
        'Ключевые вехи: Франсуа Коти + Рене Лалик (Chypre, 1917); Поль Пуаре (первый кутюрье с парфюмерной линией); Шанель + Эрнест Бо (Chanel No 5, 1921); послевоенные шедевры (Femme, Bandit, Miss Dior).',
        '1950–60-е: рождение свежего натурализма (Diorissimo, ветиверы) и приход газовой хроматографии (ГХ-МС), а также Eau Sauvage (1966) с гедионом.',
        '1970–90-е: расцвет маркетинга спроса (Opium, Anaïs Anaïs), мощные 80-е (Poison, Cool Water, Drakkar Noir), акватика и гурманика 90-х (ck One, Angel 1992).',
        '2000-е: возвращение авторской ниши (Frédéric Malle, Diptyque, Serge Lutens, L’Artisan Parfumeur); в 2004 году Эллена становится штатным парфюмером Hermès.',
      ],
      en: [
        'Late 19th-century breakthroughs (aldehydes, ionones, PEA, vanillin, coumarin, first synthetic musks) shifted perfumery from nature imitation to abstract art.',
        'Perfumery “amber” is neither fossil amber nor ambergris — it is an accord of vanillin and labdanum.',
        'Milestones: Coty + Lalique (Chypre 1917), Paul Poiret, Chanel + Ernest Beaux (Chanel No 5, 1921), postwar classics (Femme, Bandit, Miss Dior).',
        '1950s–60s: fresh naturalism (Diorissimo, vetivers), GC-MS analysis, and Eau Sauvage (1966) spotlighting Hedione.',
        '1970s–90s: demand-driven marketing (Opium, Anaïs Anaïs), powerhouse 80s (Poison, Cool Water, Drakkar Noir), aquatics & gourmands (ck One, Angel 1992).',
        '2000s: niche renaissance (Frédéric Malle, Diptyque, Serge Lutens, L’Artisan); Ellena becomes Hermès in-house perfumer in 2004.',
      ],
      it: [
        'Fine Ottocento: aldeidi, iononi, vanillina, cumarina e muschi sintetici inaugurano la profumeria moderna.',
        'L’accordo «ambra» in profumeria nasce da vanillina + labdano.',
        'Tappe chiave: Chypre (1917), Chanel No 5 (1921), Diorissimo, Eau Sauvage (1966), Angel (1992) e rinascita della nicchia negli anni 2000.',
      ],
      es: [
        'Finales del s. XIX: aldehídos, iononas, vainillina, cumarina y almizcles sintéticos inauguran la perfumería moderna.',
        'El acorde «ámbar» nace de vainillina + ládano.',
        'Hitos: Chypre (1917), Chanel No 5 (1921), Eau Sauvage (1966), Angel (1992) y auge nicho en los 2000.',
      ],
      de: [
        'Ende 19. Jh.: Aldehyde, Ionone, Vanillin, Cumarin und Moschus begründen die moderne Parfümerie.',
        'Parfüm-„Ambra“ ist ein Akkord aus Vanillin und Labdanum.',
        'Meilensteine: Chypre (1917), Chanel No 5 (1921), Eau Sauvage (1966), Angel (1992) und Nischen-Renaissance ab 2000.',
      ],
    },
  },
  {
    id: 'ch2',
    roman: 'II',
    pages: 'с. 19–24',
    title: {
      ru: 'Нос и запах: физиология, порог и правило 1:3',
      en: 'The Nose & Smell: Physiology, Thresholds & the 1:3 Rule',
      it: 'Il naso e l’odore: fisiologia, soglie e regola 1:3',
      es: 'La nariz y el olor: fisiología, umbrales y regla 1:3',
      de: 'Nase und Geruch: Physiologie, Schwellenwerte & 1:3-Regel',
    },
    subtitle: {
      ru: 'Как мозг считывает молекулы и почему «абсолютного носа» не существует',
      en: 'How the brain reads molecules and why there is no “absolute nose”',
      it: 'Come il cervello legge le molecole e perché l’olfatto è relativo',
      es: 'Cómo lee el cerebro las moléculas y por qué el olfato es relativo',
      de: 'Wie das Gehirn Moleküle liest und warum Riechen immer relativ ist',
    },
    takeaways: {
      ru: [
        'Стереообоняние: две ноздри и обонятельный эпителий площадью всего 2–5 см² (6–10 млн рецепторов, полностью обновляющихся каждые 30–40 дней).',
        'Сигнал идёт через обонятельную луковицу прямо в лимбическую систему (память и эмоции), минуя рациональный фильтр. Тройничный нерв отвечает за физические ощущения (холод мяты, жгучесть специй, резкость).',
        'Ольфакторная ценность = Давление пара (мкг/л) / Порог обнаружения (нг/л). Например: у ванилина давление пара всего 2 мкг/л, но порог 0,02 нг/л, тогда как у изоамилацетата 24 000 мкг/л и порог 95 нг/л.',
        'Относительность: не бывает «абсолютного носа» — парфюмер всегда оценивает пробу A в сравнении с пробой B. Ожидание формирует восприятие («я чувствую то, что знаю»).',
        'Закон заметного сдвига интенсивности: чтобы ощутить явное изменение громкости материала в формуле, его дозу обычно приходится менять минимум в 3 раза (пропорция 1:3).',
        'Стойкость оценивается на блоттере по шкале от 1 до 10, а летучесть — по кривой потери массы образца во времени.',
      ],
      en: [
        'Olfactory epithelium spans just 2–5 cm² (6–10M receptors renewing every 30–40 days), routing straight via the olfactory bulb into the limbic system (memory & emotion); the trigeminal nerve senses coolness/pungency.',
        'Olfactory Value = Vapor Pressure (µg/L) / Odor Threshold (ng/L) — e.g. vanillin (2 µg/L / 0.02 ng/L) vs isoamyl acetate (24,000 µg/L / 95 ng/L).',
        'There is no “absolute nose”: evaluation is always comparative (A vs B), and expectation shapes perception (“I smell what I know”).',
        'Perceptible intensity change typically requires altering a material’s dosage by at least a factor of 3 (1:3).',
        'Tenacity is rated 1–10 on blotters; volatility is mapped via weight-loss evaporation curves.',
      ],
      it: [
        'Epitelio olfattivo (2–5 cm², 6–10M recettori) collegato al sistema limbico; il nervo trigemino percepisce freschezza e piccantezza.',
        'Valore olfattivo = Pressione di vapore / Soglia di percezione.',
        'L’olfatto è sempre comparativo (A vs B); per una variazione netta d’intensità serve spesso un cambio 1:3.',
      ],
      es: [
        'Epitelio olfativo (2–5 cm², 6–10M receptores) conectado al sistema límbico; el nervio trigémino detecta frescor y picor.',
        'Valor olfativo = Presión de vapor / Umbral de detección.',
        'No existe nariz absoluta: se evalúa comparando A vs B; para notar un cambio claro suele requerirse un salto 1:3.',
      ],
      de: [
        'Riechepithel (2–5 cm², 6–10 Mio. Rezeptoren) direkt mit dem limbischen System verknüpft; Trigeminus erkennt Kühle/Schärfe.',
        'Geruchswert = Dampfdruck / Wahrnehmungsschwelle.',
        'Riechen ist immer relativ (A vs. B); eine deutliche Intensitätsänderung erfordert oft Faktor 1:3.',
      ],
    },
  },
  {
    id: 'ch3',
    roman: 'III',
    pages: 'с. 25–36',
    title: {
      ru: 'Сырьё, экстракция, палитра <200 материалов и шкала 1–300',
      en: 'Raw Materials, Extraction, the <200 Palette & 1–300 Scale',
      it: 'Materie prime, estrazione, palette <200 e scala 1–300',
      es: 'Materias primas, extracción, paleta <200 y escala 1–300',
      de: 'Rohstoffe, Extraktion, <200-Palette & 1–300-Skala',
    },
    subtitle: {
      ru: 'Главные цифры из лаборатории Эллены: выходы экстрактов, хронология молекул и метод записи формул',
      en: 'Core numbers from Ellena’s lab: extraction yields, molecule timeline & formula sheet discipline',
      it: 'I numeri chiave del laboratorio di Ellena: rese, sintesi e metodo di formulazione',
      es: 'Cifras clave del laboratorio de Ellena: rendimientos, síntesis y hoja de fórmula',
      de: 'Schlüsselzahlen aus Ellenas Labor: Ausbeuten, Synthese-Chronik & Formelmethode',
    },
    keyQuote: {
      ru: '«Усреднённые количества рождают усреднённые идеи».',
      en: '“Average quantities breed average ideas.”',
      it: '«Quantità medie generano idee medie.»',
      es: '«Cantidades medias generan ideas medias.»',
      de: '„Durchschnittliche Mengen erzeugen durchschnittliche Ideen.“',
    },
    takeaways: {
      ru: [
        '4 метода получения натурального сырья: 1) Паровая дистилляция (на 1 кг ЭМ нужно 5 т магнолии, 4 т лепестков розы, 1 т флердоранжа, 500 кг мускатного шалфея, 20 кг лаванды); 2) Холодное прессование (цитрусы); 3) Летучие растворители → конкрет → спиртовая промывка → абсолют (на 1 кг: 4 т туберозы, 2 т листа фиалки, 1 т розы, 600 кг жасмина, 50 кг дубового мха); 4) Сверхкритическая CO₂ (>73,8 бар, >31°C).',
        'Животное сырьё заменено синтетикой практически полностью (единственное натуральное исключение в современной палитре — абсолют пчелиного воска).',
        'Хронология ключевых молекул: 1855 бензилацетат · 1868 кумарин · 1874 ванилин · 1876 PEA · 1888 первый мускус · 1893 иононы · 1903 альдегиды · 1908 альдегид C14 и гидроксицитронеллаль · 1951 Calone · 1965 Hedione · 1967 Galaxolide · 1970 дамасконы · 1975 Iso E Super.',
        'Личная коллекция Эллены сокращена с 1000 до менее чем 200 материалов (1/3 натуральные, 2/3 синтетика, ноль готовых баз). За 10 коммерческих запусков он использовал не более 130 веществ. Хранение — при +10°C, ежегодное обновление.',
        'Метод формулирования: база расчёта 1000 г, лист 30 строк × 6 столбцов, фиксированный ряд дозировок (1, 2, 3, 5, 7, 10, 15, 20, 30, 50, 70, 100, 150, 200, 300). В правках всегда менять дозировку минимум в 2 раза — мелкие шаги лишь запутывают.',
      ],
      en: [
        '4 extraction methods: Steam distillation (1 kg oil = 5 t magnolia, 4 t rose petals, 1 t orange blossom, 500 kg clary sage, 20 kg lavender); Cold expression (citrus); Solvent → concrete → absolute (1 kg = 4 t tuberose, 2 t violet leaf, 1 t rose, 600 kg jasmine, 50 kg oakmoss); Supercritical CO₂ (>73.8 bar, >31°C).',
        'Animal materials are replaced by synthetics across modern palettes (only beeswax absolute remains widely used).',
        'Key synthetic timeline: 1855 benzyl acetate · 1868 coumarin · 1874 vanillin · 1876 PEA · 1888 first musk · 1893 ionones · 1903 aldehydes · 1908 C14/hydroxycitronellal · 1951 Calone · 1965 Hedione · 1967 Galaxolide · 1970 damascones · 1975 Iso E Super.',
        'Ellena trimmed his personal organ from 1,000 down to <200 materials (1/3 naturals, 2/3 synthetics, zero commercial bases; ≤130 used across 10 launches), stored at +10°C and refreshed annually.',
        'Formulation sheet: 1000 g base, 30 rows × 6 columns, fixed proportion scale (1–300). Always change dosages by at least 2× between trials.',
      ],
      it: [
        '4 estrazioni: distillazione a vapore, spremitura a freddo, solventi (concreta → assoluta), CO₂ supercritica.',
        'Palette personale di Ellena: ridotta da 1000 a <200 materie prime (1/3 naturali, 2/3 sintetiche, zero basi pronte), conservate a +10°C.',
        'Foglio formula su base 1000 g con scala 1–300: variare i dosaggi almeno di 2× tra una prova e l’altra.',
      ],
      es: [
        '4 extracciones: destilación al vapor, prensado en frío, disolventes (concreto → absoluto), CO₂ supercrítico.',
        'Paleta de Ellena: reducida de 1000 a <200 materias (1/3 naturales, 2/3 sintéticas, cero bases), almacenadas a +10°C.',
        'Hoja base 1000 g con escala 1–300: cambiar las dosis al menos ×2 entre ensayos.',
      ],
      de: [
        '4 Extraktionen: Wasserdampfdestillation, Kaltpressung, Lösungsmittel (Concrète → Absolue), überkritisches CO₂.',
        'Ellenas Palette: von 1000 auf <200 Rohstoffe reduziert (1/3 Natur, 2/3 Synthetik, keine fertigen Basen), Lagerung bei +10°C.',
        'Formelblatt auf 1000-g-Basis mit 1–300-Skala: Dosierungen stets mindestens um Faktor 2 ändern.',
      ],
    },
  },
  {
    id: 'ch4',
    roman: 'IV',
    pages: 'с. 37–43',
    title: {
      ru: 'Освоение ремесла: 9 ольфакторных категорий и упражнения',
      en: 'Learning the Craft: 9 Odor Categories & Training Drills',
      it: 'Imparare il mestiere: 9 categorie olfattive ed esercizi',
      es: 'Aprender el oficio: 9 categorías olfativas y ejercicios',
      de: 'Das Handwerk lernen: 9 Duftkategorien & Übungen',
    },
    subtitle: {
      ru: 'Методика тренировки памяти запахов, тактильный словарь и парная игра Лувен-ла-Нёв',
      en: 'Memory training protocol, tactile vocabulary & the Louvain-la-Neuve matching drill',
      it: 'Allenamento della memoria olfattiva, lessico tattile e gioco di Louvain-la-Neuve',
      es: 'Entrenamiento de memoria olfativa, vocabulario táctil y ejercicio de Louvain-la-Neuve',
      de: 'Geruchsgedächtnis-Training, taktiles Vokabular & Louvain-la-Neuve-Übung',
    },
    takeaways: {
      ru: [
        'Изучать сырьё нужно в отдельной комнате без посторонних запахов: сериями по 10 блоттеров в 5% растворе с обязательной паузой не менее 1 часа.',
        'Описывать запахи стоит через тактильный словарь (твёрдый, мягкий, бархатистый, сухой, резкий, маслянистый, воздушный) — это работает точнее, чем субъективные ассоциации.',
        'Упражнение «карточки ольфакторных полей»: рисовать и классифицировать связи между материалами по памяти.',
        'Парная игра Лувен-ла-Нёв: 7 флаконов с буквами (A–G) и 7 идентичных с цифрами (1–7) — найти все пары вслепую.',
        'Вести двойные тетради (рабочий журнал проб + картотека впечатлений) и копировать классические архетипы, чтобы понять их каркас.',
      ],
      en: [
        'Study materials in an odor-free room in sets of 10 blotters diluted to 5%, resting at least 1 hour between sessions.',
        'Use a tactile vocabulary (hard, soft, velvety, dry, sharp, oily) rather than purely poetic associations.',
        'Practice memory “olfactory field cards” and the Louvain-la-Neuve matching game (blindly pairing bottles A–G with identical bottles 1–7).',
        'Maintain twin notebooks and reconstruct classic archetypes to internalize structural proportions.',
      ],
      it: [
        'Studiare in una stanza neutra: 10 mouillette al 5%, pausa minima di 1 ora.',
        'Usare un vocabolario tattile (morbido, secco, vellutato, oleoso) e l’esercizio a coppie A–G / 1–7.',
        'Tenere quaderni doppi e ricostruire archetipi classici.',
      ],
      es: [
        'Estudiar en sala sin olores: tandas de 10 tiras al 5% con pausa mínima de 1 hora.',
        'Usar vocabulario táctil (suave, seco, aterciopelado, oleoso) y el juego de parejas A–G / 1–7.',
        'Llevar cuadernos dobles y copiar arquetipos clásicos.',
      ],
      de: [
        'In geruchsneutralem Raum üben: 10 Streifen in 5% Verdünnung, mindestens 1 Stunde Pause.',
        'Taktiles Vokabular nutzen (weich, trocken, samtig, ölig) und das Zuordnungsspiel A–G / 1–7 trainieren.',
        'Doppelte Notizbücher führen und klassische Archetypen nachbauen.',
      ],
    },
  },
  {
    id: 'ch5',
    roman: 'V',
    pages: 'с. 44–54',
    title: {
      ru: 'Ремесло композитора: иллюзии (1 + 1 = 3) и отказ от жёсткой пирамиды',
      en: 'The Composer’s Craft: Olfactory Illusions (1 + 1 = 3) & Beyond the Pyramid',
      it: 'Il mestiere del compositore: illusioni olfattive e oltre la piramide',
      es: 'El oficio del compositor: ilusiones olfativas y más allá de la pirámide',
      de: 'Die Kunst der Komposition: Illusionen (1 + 1 = 3) & jenseits der Pyramide',
    },
    subtitle: {
      ru: 'Импульс вдохновения, веер фруктовых иллюзий, лист инжира и «творческое забывание»',
      en: 'Creative triggers, the fruit illusion fan, fig leaf architecture & creative forgetting',
      it: 'Impulso creativo, ventaglio delle illusioni fruttate e «oblio creativo»',
      es: 'Impulso creativo, abanico de ilusiones frutales y «olvido creativo»',
      de: 'Kreative Impulse, Frucht-Illusionen, Feigenblatt & kreatives Vergessen',
    },
    takeaways: {
      ru: [
        'Ключевое влияние на Эллену оказал Эдмон Рудницка: ясность формы, чистая архитектура и «воздух» между нотами.',
        'Любой аромат начинается с конкретного жизненного импульса: зелёное манго на берегу Нила (Un Jardin sur le Nil), запах муки (Bois Farine), размятый лист инжира (Un Jardin en Méditerranée).',
        'Ольфакторные иллюзии (1 + 1 = 3): мозг складывает из 2–4 простых синтетических молекул целый «реалистичный» фрукт, которого нет в составе (см. таблицу веера блоттеров ниже).',
        'Отказ от жёсткой пирамиды Верх / Сердце / База: на практике все молекулы испаряются одновременно с разной скоростью. Например, иллюзия листа инжира = Stemone + гамма-окталактон в прозрачном пространстве Iso E Super + Hedione.',
        'Творческое забывание: случайное или свежее сочетание бета-ионона и Hedione породило аккорд зелёного чая в Bvlgari Eau Parfumée au Thé Vert.',
      ],
      en: [
        'Edmond Roudnitska shaped Ellena’s ideals: structural clarity, discipline, and breathing space between materials.',
        'Every creation begins with a concrete sensory trigger: green mango on the Nile (Un Jardin sur le Nil), flour (Bois Farine), crushed fig leaf (Un Jardin en Méditerranée).',
        'Olfactory illusions (1 + 1 = 3): 2–4 simple molecules trick the brain into smelling a vivid fruit not physically present.',
        'Rejection of rigid Top/Heart/Base pyramids: everything evaporates together at different rates (fig leaf = Stemone + gamma-octalactone suspended in Iso E Super + Hedione).',
        'Creative forgetting: pairing beta-ionone with Hedione yielded the green-tea signature of Bvlgari Eau Parfumée au Thé Vert.',
      ],
      it: [
        'Influenza di Edmond Roudnitska: chiarezza strutturale e spazio tra le note.',
        'Illusioni olfattive (1 + 1 = 3): poche molecole evocano un frutto intero.',
        'Superamento della piramide rigida: tutte le note vibrano insieme (foglia di fico = Stemone + gamma-ottalattone in Iso E Super + Hedione).',
      ],
      es: [
        'Influencia de Edmond Roudnitska: claridad estructural y aire entre notas.',
        'Ilusiones olfativas (1 + 1 = 3): 2–4 moléculas crean frutas completas.',
        'Más allá de la pirámide rígida: hoja de higuera = Stemone + gamma-octalactona en Iso E Super + Hedione.',
      ],
      de: [
        'Vorbild Edmond Roudnitska: Klarheit, Architektur und Luft zwischen den Noten.',
        'Olfaktorische Illusionen (1 + 1 = 3): 2–4 Moleküle erzeugen lebendige Früchte.',
        'Abschied von der starren Pyramide: Feigenblatt = Stemone + Gamma-Octalacton in Iso E Super + Hedione.',
      ],
    },
  },
  {
    id: 'ch6',
    roman: 'VI–VII',
    pages: 'с. 55–69',
    title: {
      ru: 'Формы парфюма (6 типологий) и работа со временем',
      en: 'Perfume Forms (6 Typologies) & Mastering Time',
      it: 'Le 6 tipologie di forma e il fattore tempo',
      es: 'Las 6 tipologías de forma y el dominio del tiempo',
      de: '6 Duftformen & der Faktor Zeit',
    },
    subtitle: {
      ru: 'Правило 48 часов на блоттере, польза пауз и дистанции Эдварда Холла',
      en: 'The 48-hour blotter rule, aging trials & Edward Hall’s proxemic distances',
      it: 'La regola delle 48 ore su mouillette e le distanze di Edward Hall',
      es: 'La regla de las 48 horas en secante y las distancias de Edward Hall',
      de: 'Die 48-Stunden-Regel am Riechstreifen & Edward Halls Distanzen',
    },
    keyQuote: {
      ru: '«Автобус должен опустеть, чтобы вы смогли узнать оставшихся в нём знакомых» — о правиле 48 часов на блоттере.',
      en: '“The bus must empty out before you can recognize the friends still on board” — on evaluating blotters after 48 hours.',
      it: '«L’autobus deve svuotarsi per riconoscere gli amici rimasti» — sulla regola delle 48 ore.',
      es: '«El autobús debe vaciarse para reconocer a los conocidos» — sobre la regla de las 48 horas.',
      de: '„Der Bus muss sich leeren, damit man die Vertrauten erkennt“ — zur 48-Stunden-Regel.',
    },
    takeaways: {
      ru: [
        'Память слушателя достраивает целый образ из нескольких точно подобранных молекул — перегрузка деталями мешает воображению.',
        'Линейные ароматы (ровное звучание с первой минуты до конца) противопоставлены эволюционирующим (раскрытие по этапам).',
        'Польза «скуки» и выдержки: Эллена хранит пробы месяцами и возвращается к ним свежим носом; окончательный вердикт базе выносится через 48 часов на блоттере.',
        'Дистанции Эдварда Холла в ритейле: зрение работает на публичной дистанции (в супермаркете/сети решение принимают за ~7 минут), обоняние — на личной (в бутике клиент проводит ~30 минут и выбирает осознанно).',
      ],
      en: [
        'Memory completes an entire image from just a few precise molecules — clutter weakens impact.',
        'Linear compositions (consistent from start to drydown) contrast with evolving compositions.',
        'Store trials for months to revisit with a fresh nose; judge the base skeleton after 48 hours on blotter.',
        'Edward Hall’s distances: vision operates at public range (~7 min supermarket choice), whereas olfaction requires personal space (~30 min boutique experience).',
      ],
      it: [
        'La memoria completa l’immagine da poche molecole essenziali.',
        'Valutare la struttura di fondo dopo 48 ore su mouillette e lasciar riposare le prove per mesi.',
        'Distanze di Hall: scelta rapida visiva (~7 min) vs esperienza olfattiva in boutique (~30 min).',
      ],
      es: [
        'La memoria completa la imagen a partir de pocas moléculas precisas.',
        'Evaluar el fondo a las 48 horas en secante y dejar reposar ensayos durante meses.',
        'Distancias de Hall: compra rápida visual (~7 min) frente a experiencia en boutique (~30 min).',
      ],
      de: [
        'Das Gedächtnis ergänzt ein ganzes Bild aus wenigen präzisen Molekülen.',
        'Basisstruktur nach 48 Stunden auf dem Streifen prüfen; Versuche monatelang reifen lassen.',
        'Halls Distanzen: schnelle visuelle Wahl (~7 Min.) vs. Boutique-Erlebnis (~30 Min.).',
      ],
    },
  },
  {
    id: 'ch8',
    roman: 'VIII–IX',
    pages: 'с. 70–84',
    title: {
      ru: 'Маркетинг, производство, мацерация, IFRA и концентрации',
      en: 'Marketing, Production, Maceration, IFRA & Concentrations',
      it: 'Marketing, produzione, macerazione, IFRA e concentrazioni',
      es: 'Marketing, producción, maceración, IFRA y concentraciones',
      de: 'Marketing, Produktion, Mazeration, IFRA & Konzentrationen',
    },
    subtitle: {
      ru: 'Почему 60 веществ дают 80% всех формул и как концентрат проходит путь до флакона',
      en: 'Why 60 materials make up 80% of all formulas and how concentrate reaches the bottle',
      it: 'Perché 60 sostanze coprono l’80% delle formule e il percorso fino al flacone',
      es: 'Por qué 60 sustancias cubren el 80% de las fórmulas y el proceso de envasado',
      de: 'Warum 60 Stoffe 80 % aller Formeln ausmachen und der Weg in den Flakon',
    },
    takeaways: {
      ru: [
        'Критика маркетинга спроса и «метода ползунков»: шаблонные брифы рождают похожие друг на друга безликие хиты. При этом всего 60 базовых веществ составляют около 80% объёма всех формул — уникальность рождается исключительно из авторского почерка.',
        'Производственный цикл: взвешивание концентрата (до миллиграмма, GMP) → матурация концентрата (несколько дней) → разбавление в спирте и мацерация (от 1 недели до >1 месяца) → охлаждение (чил-фильтрация) → фильтрация и хранение в среде азота.',
        'Безопасность и нормативы: RIFM (научные исследования), IFRA (стандарты с 1973 г.), паспорт безопасности MSDS (16 разделов), декларация 26 аллергенов, регламенты REACH / GHS.',
        'Типовые концентрации: EDC (Одеколон) 2–4% · EDT 5–20% · EDP 10–20% · Extrait (Духи) 15–35%. Региональные предпочтения: в Азии ценят более лёгкие и прозрачные концентрации, в США и Северной Европе — более насыщенные.',
      ],
      en: [
        'Critique of demand-driven “slider briefs”: just 60 core materials make up ~80% of all formulas — originality comes solely from composition and voice.',
        'Production chain: milligram compounding (GMP) → concentrate maturation (days) → ethanol maceration (1 week to >1 month) → chilling & filtration → storage under nitrogen.',
        'Safety framework: RIFM toxicology, IFRA standards (since 1973), 16-section MSDS, 26 EU allergens, REACH / GHS.',
        'Concentrations: EDC 2–4% · EDT 5–20% · EDP 10–20% · Extrait 15–35%. Regional taste: lighter in Asia, fuller in the US and Northern Europe.',
      ],
      it: [
        'Circa 60 materie prime coprono l’80% delle formule: l’originalità nasce dalla scrittura.',
        'Ciclo: maturazione del concentrato → macerazione in alcol (1 sett.–1 mese+) → raffreddamento, filtrazione, stoccaggio sotto azoto.',
        'Concentrazioni: EDC 2–4% · EDT 5–20% · EDP 10–20% · Extrait 15–35%; normative RIFM / IFRA / MSDS / REACH.',
      ],
      es: [
        'Unas 60 materias cubren el 80% de las fórmulas: la originalidad viene del estilo.',
        'Ciclo: maduración del concentrado → maceración en alcohol (1 sem.–1 mes+) → enfriamiento, filtración y nitrógeno.',
        'Concentraciones: EDC 2–4% · EDT 5–20% · EDP 10–20% · Extrait 15–35%; normativas RIFM / IFRA / MSDS / REACH.',
      ],
      de: [
        'Rund 60 Kernstoffe bilden 80 % aller Formeln – Originalität entsteht durch Handschrift.',
        'Ablauf: Konzentrat-Reifung (Maturation) → Mazeration in Alkohol (1 Woche–1 Monat+) → Kühlfiltration & Stickstofflagerung.',
        'Konzentrationen: EDC 2–4% · EDT 5–20% · EDP 10–20% · Extrait 15–35%; Sicherheit nach RIFM / IFRA / MSDS / REACH.',
      ],
    },
  },
  {
    id: 'ch10',
    roman: 'X–XI',
    pages: 'с. 85–96',
    title: {
      ru: 'Мировой рынок и правовая защита парфюмерии',
      en: 'The Global Market & Legal Protection of Perfume',
      it: 'Il mercato globale e la tutela legale del profumo',
      es: 'El mercado mundial y la protección legal del perfume',
      de: 'Weltmarkt & rechtlicher Schutz von Parfüms',
    },
    subtitle: {
      ru: 'Большая пятёрка концернов, грасские дома и почему формулу нельзя защитить патентом',
      en: 'The Big Five fragrance houses, Grasse independents & why patents fail formulas',
      it: 'I 5 grandi gruppi, le case di Grasse e i limiti dei brevetti',
      es: 'Las 5 grandes casas, Grasse y por qué las patentes no protegen fórmulas',
      de: 'Die großen Fünf, Grasse-Häuser & warum Patente Formeln nicht schützen',
    },
    takeaways: {
      ru: [
        'Структура индустрии: «Большая пятёрка» (Givaudan, Firmenich, IFF, Symrise, Takasago) контролирует ~60% мирового рынка; рядом работают исторические грасские дома (Mane, Robertet, LMR) и люксовые конгломераты.',
        'Товарные знаки и 3D-промышленные образцы надёжно защищают название, упаковку и силуэт флакона, но не сам запах.',
        'Патентование формулы непрактично: патент требует полностью раскрыть состав и действует лишь 20 лет — поэтому дома хранят формулы как коммерческую тайну.',
        'Авторское право на сам аромат остаётся спорным (знаменитое решение Кассационного суда Франции от 13 июня 2006 г. отказало запаху в статусе авторского произведения). Самый рабочий инструмент защиты на практике — иски о недобросовестной конкуренции.',
      ],
      en: [
        'Industry structure: the Big Five (Givaudan, Firmenich, IFF, Symrise, Takasago) represent ~60% of the global market alongside Grasse houses (Mane, Robertet, LMR) and luxury groups.',
        'Trademarks and 3D design rights protect names and bottles, not the scent itself.',
        'Patents fail perfume formulas because they force public disclosure and expire after 20 years — trade secrecy remains standard.',
        'Copyright for fragrances is contested (France’s Cour de cassation ruling of June 13, 2006 denied copyright to scent); unfair competition law is the most practical shield.',
      ],
      it: [
        'I 5 grandi (Givaudan, Firmenich, IFF, Symrise, Takasago) detengono ~60% del mercato insieme alle case di Grasse (Mane, Robertet, LMR).',
        'Marchi e design tutelano nome e flacone; i brevetti espongono la formula.',
        'La difesa più efficace contro le copie resta la concorrenza sleale.',
      ],
      es: [
        'Los 5 grandes (Givaudan, Firmenich, IFF, Symrise, Takasago) cubren ~60% del mercado junto a las casas de Grasse (Mane, Robertet, LMR).',
        'Marcas y diseños protegen nombre y frasco; las patentes exponen la fórmula.',
        'La vía más práctica contra imitaciones es la ley de competencia desleal.',
      ],
      de: [
        'Die Großen Fünf (Givaudan, Firmenich, IFF, Symrise, Takasago) halten ~60 % Marktanteil neben Grasse-Häusern (Mane, Robertet, LMR).',
        'Marken- und Designrecht schützen Name und Flakon; Patente würden die Formel offenlegen.',
        'Praktisch am wirksamsten ist das Wettbewerbsrecht (unlauterer Wettbewerb).',
      ],
    },
  },
];

export const ELLENA_ODOR_CATEGORIES: EllenaOdorCategory[] = [
  {
    id: 'floral',
    name: { ru: '1. Цветы', en: '1. Flowers', it: '1. Fiori', es: '1. Flores', de: '1. Blumen' },
    subgroups: {
      ru: 'Роза · Белые цветы · Жёлтые цветы · Экзотические / пряные · Анисовые',
      en: 'Rose · White flowers · Yellow flowers · Exotic / spicy · Anisic',
      it: 'Rosa · Fiori bianchi · Fiori gialli · Esotici/speziati · Anisati',
      es: 'Rosa · Flores blancas · Amarillas · Exóticas/especiadas · Anisadas',
      de: 'Rose · Weiße Blüten · Gelbe Blüten · Exotisch/würzig · Anisartig',
    },
    benchmarks: 'PEA + Geraniol · Methyl Anthranilate + Indole · Beta-Ionone · Benzyl Salicylate + Eugenol · Anisic Aldehyde / Heliotropin',
  },
  {
    id: 'fruit',
    name: { ru: '2. Фрукты', en: '2. Fruits', it: '2. Frutti', es: '2. Frutas', de: '2. Früchte' },
    subgroups: {
      ru: 'Цитрусы · Садовые фрукты · Ягоды',
      en: 'Citrus · Orchard fruits · Berries',
      it: 'Agrumi · Frutta da frutteto · Frutti di bosco',
      es: 'Cítricos · Frutas de huerta · Bayas',
      de: 'Zitrus · Obstgartenfrüchte · Beeren',
    },
    benchmarks: 'Bergamot / Lemon · Aldehyde C14, Fructone · Blackcurrant bud, Frambinone',
  },
  {
    id: 'wood',
    name: { ru: '3. Древесные', en: '3. Woods', it: '3. Legni', es: '3. Maderas', de: '3. Hölzer' },
    subgroups: {
      ru: 'Сандал · Пачули · Ветивер · Кедр · Лишайники / дубовый мох',
      en: 'Sandalwood · Patchouli · Vetiver · Cedar · Lichen / Oakmoss',
      it: 'Sandalo · Patchouli · Vetiver · Cedro · Muschio di quercia',
      es: 'Sándalo · Pachulí · Vetiver · Cedro · Musgo de roble',
      de: 'Sandelholz · Patchouli · Vetiver · Zeder · Eichenmoos',
    },
    benchmarks: 'Santalol, Patchouli, Vetiver, Cedarwood, Evernyl / Oakmoss',
  },
  {
    id: 'herb',
    name: { ru: '4. Травы', en: '4. Herbs', it: '4. Erbe', es: '4. Hierbas', de: '4. Kräuter' },
    subgroups: {
      ru: 'Зелёные · Ароматические · Анисовые травы',
      en: 'Green · Aromatic · Anisic herbs',
      it: 'Verdi · Aromatiche · Erbe anisate',
      es: 'Verdes · Aromáticas · Anisadas',
      de: 'Grün · Aromatisch · Aniskräuter',
    },
    benchmarks: 'Cis-3-Hexenol, Galbanum · Lavender, Rosemary, Thyme · Basil, Tarragon, Anise',
  },
  {
    id: 'spice',
    name: { ru: '5. Пряности', en: '5. Spices', it: '5. Spezie', es: '5. Especias', de: '5. Gewürze' },
    subgroups: {
      ru: 'Холодные специи vs Горячие специи',
      en: 'Cold spices vs Hot spices',
      it: 'Spezie fredde vs Spezie calde',
      es: 'Especias frías vs Especias cálidas',
      de: 'Kalte Gewürze vs. Heiße Gewürze',
    },
    benchmarks: 'Cold: Pepper, Cardamom, Nutmeg, Pink Pepper · Hot: Cinnamon, Clove, Pimento',
  },
  {
    id: 'sweet',
    name: { ru: '6. Сладкие', en: '6. Sweet', it: '6. Dolci', es: '6. Dulces', de: '6. Süß' },
    subgroups: {
      ru: 'Ванильные · Кумариновые · Мускусные',
      en: 'Vanilla · Coumarinic · Musky',
      it: 'Vanigliati · Cumarinici · Muschiati',
      es: 'Vainilla · Cumarínicos · Almizclados',
      de: 'Vanille · Cumarinartig · Moschus',
    },
    benchmarks: 'Vanillin, Ethyl Vanillin · Coumarin, Tonka · White Musks',
  },
  {
    id: 'animal',
    name: { ru: '7. Животные', en: '7. Animal', it: '7. Animali', es: '7. Animales', de: '7. Animalisch' },
    subgroups: {
      ru: 'Амбровые · Кастореум / берёза · Цибет',
      en: 'Amber · Castoreum / Birch · Civet',
      it: 'Ambrati · Castoreo / Betulla · Zibetto',
      es: 'Ámbar · Castóreo / Abedul · Civeta',
      de: 'Ambra · Bibergeil / Birke · Zibet',
    },
    benchmarks: 'Labdanum / Cistus · Birch Tar, Castoreum · Civet, Skatole, Indole',
  },
  {
    id: 'marine',
    name: { ru: '8. Морские', en: '8. Marine', it: '8. Marini', es: '8. Marinos', de: '8. Marin' },
    subgroups: {
      ru: 'Йодистые водоросли · Свежесть морского бриза',
      en: 'Seaweed / iodine · Sea breeze freshness',
      it: 'Alghe · Brezza marina',
      es: 'Algas · Brisa marina',
      de: 'Algen · Meeresbrise',
    },
    benchmarks: 'Seaweed Absolute, Calone 1951',
  },
  {
    id: 'mineral',
    name: { ru: '9. Минеральные', en: '9. Mineral', it: '9. Minerali', es: '9. Minerales', de: '9. Mineralisch' },
    subgroups: {
      ru: 'Металлические, озоновые, кремниевые грани',
      en: 'Metallic, crisp airy, flinty facets',
      it: 'Sfaccettature metalliche e aldeidiche',
      es: 'Facetas metálicas y aldehídicas',
      de: 'Metallische, aldehydische Facetten',
    },
    benchmarks: 'Aliphatic Aldehydes (C10, C11, C12 MNA), Flint / Iso E Super accords',
  },
];

export const ELLENA_ILLUSIONS: EllenaIllusionAccord[] = [
  {
    fruit: { ru: 'Яблоко', en: 'Apple', it: 'Mela', es: 'Manzana', de: 'Apfel' },
    formula: {
      ru: 'Fructone + Бензилацетат',
      en: 'Fructone + Benzyl Acetate',
      it: 'Fructone + Acetato di benzile',
      es: 'Fructone + Acetato de bencilo',
      de: 'Fructone + Benzylacetat',
    },
    mechanism: {
      ru: 'Фруктово-древесный эфир + цветочно-жасминовая свежесть складываются в хрустящее яблоко.',
      en: 'Fruity-ester core + jasmine-fruity top creates crisp apple.',
      it: 'Estere fruttato + nota gelsomino = mela croccante.',
      es: 'Éster frutal + faceta jazmín = manzana fresca.',
      de: 'Fruchtester + Jasminfrische = knackiger Apfel.',
    },
  },
  {
    fruit: { ru: 'Персик', en: 'Peach', it: 'Pesca', es: 'Melocotón', de: 'Pfirsich' },
    formula: {
      ru: 'Fructone + Альдегид C14 + Абсолют чёрной смородины',
      en: 'Fructone + Aldehyde C14 + Blackcurrant Bud Abs.',
      it: 'Fructone + Aldeide C14 + Assoluta di ribes nero',
      es: 'Fructone + Aldehído C14 + Absoluto de grosella negra',
      de: 'Fructone + Aldehyd C14 + Cassis-Absolue',
    },
    mechanism: {
      ru: 'Бархатистый лактон C14 обретает сочную кислинку кожуры за счёт бутона чёрной смородины.',
      en: 'Velvety C14 lactone gains tangy skin realism from blackcurrant bud.',
      it: 'Il lattone C14 acquista realismo succoso grazie al ribes nero.',
      es: 'La lactona C14 gana jugosidad realista con la grosella negra.',
      de: 'Samtiges C14-Lacton erhält durch Cassis saftige Schalenfrische.',
    },
  },
  {
    fruit: { ru: 'Груша', en: 'Pear', it: 'Pera', es: 'Pera', de: 'Birne' },
    formula: {
      ru: 'Fructone + Гераниол + Гексилацетат',
      en: 'Fructone + Geraniol + Hexyl Acetate',
      it: 'Fructone + Geraniolo + Acetato di esile',
      es: 'Fructone + Geraniol + Acetato de hexilo',
      de: 'Fructone + Geraniol + Hexylacetat',
    },
    mechanism: {
      ru: 'Зелёный фруктовый эфир + розовая мягкость гераниола дают спелую сочную грушу.',
      en: 'Green fruity acetate + rosy geraniol lift yields ripe pear.',
      it: 'Estere verde fruttato + geraniolo = pera matura.',
      es: 'Éster verde + geraniol = pera jugosa.',
      de: 'Grüner Fruchtester + Geraniol = reife Birne.',
    },
  },
  {
    fruit: { ru: 'Клубника', en: 'Strawberry', it: 'Fragola', es: 'Fresa', de: 'Erdbeere' },
    formula: {
      ru: 'Fructone + Этилмальтол',
      en: 'Fructone + Ethyl Maltol',
      it: 'Fructone + Etil maltolo',
      es: 'Fructone + Etil maltol',
      de: 'Fructone + Ethylmaltol',
    },
    mechanism: {
      ru: 'Всего 2 молекулы: фруктовая основа + карамельно-ягодная сладость этилмальтола.',
      en: 'Just 2 molecules: fruity backbone + cotton-candy jamminess.',
      it: 'Solo 2 molecole: base fruttata + dolcezza caramellata.',
      es: 'Solo 2 moléculas: base frutal + dulzor de confitura.',
      de: 'Nur 2 Moleküle: Fruchtbasis + karamellige Süße.',
    },
  },
  {
    fruit: { ru: 'Земляника', en: 'Wild Strawberry', it: 'Fragolina di bosco', es: 'Fresa silvestre', de: 'Walderdbeere' },
    formula: {
      ru: 'Fructone + Этилмальтол + Метилантранилат',
      en: 'Fructone + Ethyl Maltol + Methyl Anthranilate',
      it: 'Fructone + Etil maltolo + Antranilato di metile',
      es: 'Fructone + Etil maltol + Antranilato de metilo',
      de: 'Fructone + Ethylmaltol + Methylanthranilat',
    },
    mechanism: {
      ru: 'След виноградно-цветочного метилантранилата превращает садовую клубнику в лесную землянику.',
      en: 'A trace of grape-floral methyl anthranilate shifts strawberry to wild woodland berry.',
      it: 'Una traccia di antranilato di metile trasforma la fragola in fragolina di bosco.',
      es: 'Una traza de antranilato de metilo transforma la fresa en fresa silvestre.',
      de: 'Eine Spur Methylanthranilat verwandelt Erdbeere in Walderdbeere.',
    },
  },
  {
    fruit: { ru: 'Малина', en: 'Raspberry', it: 'Lampone', es: 'Frambuesa', de: 'Himbeere' },
    formula: {
      ru: 'Fructone + Гераниол + Этилмальтол + Бета-ионон',
      en: 'Fructone + Geraniol + Ethyl Maltol + Beta-Ionone',
      it: 'Fructone + Geraniolo + Etil maltolo + Beta-ionone',
      es: 'Fructone + Geraniol + Etil maltol + Beta-ionona',
      de: 'Fructone + Geraniol + Ethylmaltol + Beta-Ionon',
    },
    mechanism: {
      ru: 'Древесно-фиалковый бета-ионон добавляет характерную бархатную пудровость спелой малины.',
      en: 'Woody-violet beta-ionone supplies the unmistakable velvety depth of ripe raspberry.',
      it: 'Il beta-ionone aggiunge la tipica sfumatura vellutata del lampone.',
      es: 'La beta-ionona aporta el matiz aterciopelado de la frambuesa.',
      de: 'Beta-Ionon verleiht die samtig-pudrige Tiefe reifer Himbeeren.',
    },
  },
];

export const ELLENA_TYPOLOGIES: EllenaTypology[] = [
  {
    id: 'baroque',
    name: { ru: 'Барочная', en: 'Baroque', it: 'Barocca', es: 'Barroca', de: 'Barock' },
    essence: {
      ru: 'Преувеличение, драматический контраст, плотная игра света и тени, эмоциональное напряжение.',
      en: 'Exaggeration, dramatic contrast, rich chiaroscuro, emotional tension.',
      it: 'Esagerazione, contrasto drammatico e tensione emotiva.',
      es: 'Exageración, contraste dramático y tensión emocional.',
      de: 'Überhöhung, dramatischer Kontrast und emotionale Spannung.',
    },
  },
  {
    id: 'classical',
    name: { ru: 'Классическая', en: 'Classical', it: 'Classica', es: 'Clásica', de: 'Klassisch' },
    essence: {
      ru: 'Опора на проверенные исторические архетипы (шипры, фужеры, амбры) и гармоничное равновесие.',
      en: 'Grounded in established historical archetypes (chypre, fougère, amber) and harmonious balance.',
      it: 'Basata sugli archetipi storici (chypre, fougère, ambra) e sull’equilibrio.',
      es: 'Basada en arquetipos históricos (chipre, fougère, ámbar) y equilibrio armónico.',
      de: 'Gestützt auf historische Archetypen (Chypre, Fougère, Ambra) und Balance.',
    },
  },
  {
    id: 'abstract',
    name: { ru: 'Абстрактная', en: 'Abstract', it: 'Astratta', es: 'Abstracta', de: 'Abstrakt' },
    essence: {
      ru: 'Не имитирует конкретный объект природы, а создаёт автономную ольфакторную форму (как Chanel No 5).',
      en: 'Does not imitate a literal object in nature; invents an autonomous olfactory form.',
      it: 'Non imita la natura, ma crea una forma olfattiva autonoma.',
      es: 'No imita un objeto literal, crea una forma olfativa autónoma.',
      de: 'Ahmt kein Naturobjekt nach, sondern erschafft eine eigene Duftform.',
    },
  },
  {
    id: 'figurative',
    name: { ru: 'Фигуративная', en: 'Figurative', it: 'Figurativa', es: 'Figurativa', de: 'Figurativ' },
    essence: {
      ru: 'Узнаваемое, точное воссоздание природного или предметного запаха (роза, лист инжира, ландыш).',
      en: 'Recognizable, faithful evocation of a natural or everyday scent (rose, fig leaf, lily of the valley).',
      it: 'Riproduzione riconoscibile di un odore naturale (rosa, fico, mughetto).',
      es: 'Recreación reconocible de un olor natural (rosa, higuera, muguete).',
      de: 'Erkennbare Darstellung eines Naturdufts (Rose, Feigenblatt, Maiglöckchen).',
    },
  },
  {
    id: 'narrative',
    name: { ru: 'Нарративная', en: 'Narrative', it: 'Narrativa', es: 'Narrativa', de: 'Narrativ' },
    essence: {
      ru: 'Рассказывает историю, передаёт атмосферу места, сезона или путешествия (серия Les Jardins Hermès).',
      en: 'Tells a story or evokes a place, season, or journey (e.g. Hermès Les Jardins).',
      it: 'Racconta una storia, un luogo o un viaggio (es. Les Jardins di Hermès).',
      es: 'Cuenta una historia, un lugar o un viaje (ej. Les Jardins de Hermès).',
      de: 'Erzählt eine Geschichte, einen Ort oder eine Reise (z. B. Hermès Les Jardins).',
    },
  },
  {
    id: 'minimalist',
    name: { ru: 'Минималистская', en: 'Minimalist', it: 'Minimalista', es: 'Minimalista', de: 'Minimalistisch' },
    essence: {
      ru: 'Краткая формула без лишних украшений: запах ради чистоты самого запаха и воздуха.',
      en: 'Stripped-back formula without ornament: scent purely for clarity, air, and essence.',
      it: 'Formula essenziale senza orpelli: il profumo per la purezza del profumo stesso.',
      es: 'Fórmula depurada sin adornos: el olor por la pureza del propio olor.',
      de: 'Reduzierte Formel ohne Ballast: Duft um der Klarheit willen.',
    },
  },
];

export const ELLENA_GLOSSARY: EllenaGlossaryTerm[] = [
  {
    term: { ru: 'Абсолют (Absolute)', en: 'Absolute', it: 'Assoluta', es: 'Absoluto', de: 'Absolue' },
    definition: {
      ru: 'Концентрированный ароматический продукт, полученный спиртовой промывкой конкретного воска (конкрета) с последующим удалением спирта.',
      en: 'Concentrated aromatic extract obtained by washing a concrete with ethanol and evaporating the alcohol.',
      it: 'Estratto concentrato ottenuto lavando la concreta con alcol.',
      es: 'Extracto concentrado obtenido lavando el concreto con alcohol.',
      de: 'Konzentrierter Duftstoff durch Alkoholwaschung eines Concrètes.',
    },
  },
  {
    term: { ru: 'Аккорд (Accord)', en: 'Accord', it: 'Accordo', es: 'Acorde', de: 'Akkord' },
    definition: {
      ru: 'Сбалансированное соединение двух и более веществ, воспринимаемое носом как единое новое ольфакторное целое.',
      en: 'Balanced blend of two or more materials perceived as a single unified scent impression.',
      it: 'Unione equilibrata di due o più materie percepita come un tutt’uno.',
      es: 'Combinación equilibrada de dos o más materias percibida como una unidad.',
      de: 'Ausgewogene Mischung aus zwei oder mehr Stoffen als neuer Gesamteindruck.',
    },
  },
  {
    term: { ru: 'Конкрет (Concrete)', en: 'Concrete', it: 'Concreta', es: 'Concreto', de: 'Concrète' },
    definition: {
      ru: 'Воскообразная душистая масса, получаемая экстракцией свежего растительного сырья летучими растворителями (гексан и др.).',
      en: 'Waxy aromatic mass obtained from fresh botanicals via volatile solvent extraction.',
      it: 'Massa cerosa ottenuta per estrazione con solventi volatili.',
      es: 'Masa cerosa obtenida por extracción con disolventes volátiles.',
      de: 'Wachsartige Duftmasse aus flüchtiger Lösungsmittelextraktion.',
    },
  },
  {
    term: { ru: 'Матурация vs Мацерация', en: 'Maturation vs Maceration', it: 'Maturazione vs Macerazione', es: 'Maduración vs Maceración', de: 'Maturation vs. Mazeration' },
    definition: {
      ru: 'Матурация — созревание чистого концентрата (до добавления спирта, занимает дни). Мацерация — выдержка готового спиртового раствора (от 1 недели до 1+ месяца) для слияния молекул.',
      en: 'Maturation ages the pure concentrate (days); maceration rests the ethanol dilution (1 week to 1+ month) for harmony.',
      it: 'Maturazione = riposo del concentrato; macerazione = riposo in alcol.',
      es: 'Maduración = reposo del concentrado; maceración = reposo en alcohol.',
      de: 'Maturation = Reifung des Konzentrats; Mazeration = Reifung im Alkohol.',
    },
  },
  {
    term: { ru: 'Headspace / SPME', en: 'Headspace / SPME', it: 'Headspace / SPME', es: 'Headspace / SPME', de: 'Headspace / SPME' },
    definition: {
      ru: 'Методы улавливания летучих молекул вокруг живого цветка или объекта (в том числе на твердофазное микроволокно SPME) для анализа на ГХ-МС без разрушения растения.',
      en: 'Techniques capturing airborne volatile molecules around a living flower or object (e.g. via SPME fiber) for GC-MS analysis without harming the source.',
      it: 'Cattura delle molecole volatili attorno a un fiore vivo per analisi GC-MS.',
      es: 'Captura de moléculas volátiles de una flor viva para análisis GC-MS.',
      de: 'Erfassung flüchtiger Duftmoleküle lebender Blüten für die GC-MS-Analyse.',
    },
  },
  {
    term: { ru: 'Резиноид (Resinoid)', en: 'Resinoid', it: 'Resinoide', es: 'Resinoide', de: 'Resinoid' },
    definition: {
      ru: 'Экстракт сухих смол, камедей или бальзамов (лабданум, бензоин, ладан, мирра), полученный растворителем.',
      en: 'Solvent extract of dried natural resins, gums, or balsams (labdanum, benzoin, olibanum, myrrh).',
      it: 'Estratto da resine e balsami naturali (labdano, benzoino, incenso).',
      es: 'Extracto de resinas y bálsamos secos (ládano, benjuí, incienso).',
      de: 'Lösungsmittelextrakt aus getrockneten Harzen und Balsamen.',
    },
  },
];
