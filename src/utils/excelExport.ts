import * as XLSX from 'xlsx';
import { saveWorkbookFile } from './fileExport';
import {
  formatUnit,
  getIngredientOriginLabel,
  getIngredientStatusLabel,
  getNoteTierLabel,
  getOlfactoryFamilyLabel,
  getSillageLabel,
} from '../data/constants';
import type { AppCurrency, AppLanguage, Ingredient } from '../types/perfume';
import { todayIsoDate } from './storage';

interface ExcelHeaders {
  name: string;
  cas: string;
  status: string;
  family: string;
  tier: string;
  origin: string;
  dilution: string;
  solvent: string;
  packSize: string;
  unit: string;
  remaining: string;
  packPrice: string;
  unitPrice: string;
  longevity: string;
  sillage: string;
  ifra: string;
  supplier: string;
  url: string;
  purchaseDate: string;
  storage: string;
  tags: string;
  notes: string;
  sheetName: string;
  filePrefix: string;
}

const EXCEL_HEADERS: Record<AppLanguage, ExcelHeaders> = {
  ru: {
    name: 'Название',
    cas: 'CAS / INCI',
    status: 'Статус',
    family: 'Категория аромата',
    tier: 'Уровень пирамиды',
    origin: 'Происхождение',
    dilution: 'Разведение (%)',
    solvent: 'Растворитель',
    packSize: 'Фасовка',
    unit: 'Ед. изм.',
    remaining: 'Остаток',
    packPrice: 'Цена упаковки',
    unitPrice: 'Цена за единицу',
    longevity: 'Стойкость',
    sillage: 'Шлейф',
    ifra: 'Макс. % (IFRA)',
    supplier: 'Магазин / Поставщик',
    url: 'Ссылка на покупку',
    purchaseDate: 'Дата последней закупки',
    storage: 'Место хранения',
    tags: 'Теги / Категории',
    notes: 'Описание аромата',
    sheetName: 'Ингредиенты',
    filePrefix: 'Ингредиенты-Ателье-Эссенций',
  },
  
  
  
  
};

export function exportIngredientsToExcel(
  ingredients: Ingredient[],
  lang: AppLanguage = 'ru',
  currency: AppCurrency = 'RUB'
) {
  const h = EXCEL_HEADERS[lang];
  const rows = ingredients.map((ing) => {
    const unitPrice = ing.quantityGrams > 0 ? Number((ing.priceTotal / ing.quantityGrams).toFixed(2)) : 0;
    return {
      [h.name]: ing.name,
      [h.cas]: ing.inciOrCas || '',
      [h.status]: getIngredientStatusLabel(ing.status, lang),
      [h.family]: getOlfactoryFamilyLabel(ing.family, lang),
      [h.tier]: getNoteTierLabel(ing.tier, lang),
      [h.origin]: getIngredientOriginLabel(ing.origin, lang),
      [h.dilution]: ing.dilutionPercent,
      [h.solvent]: ing.solventNote || '',
      [h.packSize]: ing.quantityGrams,
      [h.unit]: formatUnit(ing.unit, lang),
      [h.remaining]: ing.remainingGrams ?? '',
      [`${h.packPrice} (${currency})`]: ing.priceTotal,
      [`${h.unitPrice} (${currency})`]: unitPrice,
      [h.longevity]: ing.longevityLabel || '',
      [h.sillage]: getSillageLabel(ing.sillage, lang),
      [h.ifra]: ing.ifraLimitPercent ?? '',
      [h.supplier]: ing.supplier || '',
      [h.url]: ing.purchaseUrl || '',
      [h.purchaseDate]: ing.purchaseDate || '',
      [h.storage]: ing.storageLocation || '',
      [h.tags]: (ing.tags || []).join(', '),
      [h.notes]: ing.olfactoryNotes || '',
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 34 },
    { wch: 16 },
    { wch: 14 },
    { wch: 20 },
    { wch: 18 },
    { wch: 22 },
    { wch: 14 },
    { wch: 24 },
    { wch: 10 },
    { wch: 9 },
    { wch: 10 },
    { wch: 16 },
    { wch: 16 },
    { wch: 22 },
    { wch: 24 },
    { wch: 14 },
    { wch: 22 },
    { wch: 36 },
    { wch: 18 },
    { wch: 28 },
    { wch: 28 },
    { wch: 52 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, h.sheetName);
  void saveWorkbookFile(workbook, `${h.filePrefix}-${todayIsoDate()}.xlsx`);
}
