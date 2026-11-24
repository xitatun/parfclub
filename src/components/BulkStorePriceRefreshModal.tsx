import {
  Check,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RefreshCw,
  Store,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatUnit } from '../data/constants';
import { tr } from '../data/i18n';
import type {
  AppCurrency,
  AppLanguage,
  Ingredient,
  MeasurementUnit,
  SupplierStore,
} from '../types/perfume';
import { formatCurrencyRub } from '../utils/calculations';
import {
  fetchStoreProductDetails,
  pickBestRfShopMatch,
  pickPreferredRfPack,
  searchAllSupplierStores,
  toSafeHttpUrl,
} from '../utils/shopLinks';
import { todayIsoDate } from '../utils/storage';

interface BulkStorePriceRefreshModalProps {
  open: boolean;
  onClose: () => void;
  ingredients: Ingredient[];
  filteredIngredients: Ingredient[];
  supplierStores: SupplierStore[];
  language: AppLanguage;
  currency: AppCurrency;
  onApplyUpdates: (updatedItems: Ingredient[]) => void;
}

type RefreshScope = 'filtered' | 'wishlist' | 'linked';

interface PriceRefreshRow {
  ingredient: Ingredient;
  status: 'updated' | 'unchanged' | 'out_of_stock' | 'not_found' | 'offline';
  storeName: string;
  productTitle?: string;
  productUrl?: string;
  oldPrice: number;
  oldQty: number;
  oldUnit: MeasurementUnit;
  newPrice?: number;
  newQty?: number;
  newUnit?: MeasurementUnit;
  inStock?: boolean;
  percentDelta?: number;
}

export function BulkStorePriceRefreshModal({
  open,
  onClose,
  ingredients,
  filteredIngredients,
  supplierStores,
  language,
  currency,
  onApplyUpdates,
}: BulkStorePriceRefreshModalProps) {
  const enabledStores = useMemo(
    () => (supplierStores || []).filter((s) => s.enabled !== false),
    [supplierStores]
  );

  const [scope, setScope] = useState<RefreshScope>('filtered');
  const [running, setRunning] = useState(false);
  const [progressDone, setProgressDone] = useState(0);
  const [progressTotal, setProgressTotal] = useState(0);
  const [rows, setRows] = useState<PriceRefreshRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) {
      abortRef.current?.abort();
      abortRef.current = null;
      setRunning(false);
    }
  }, [open]);

  const targetIngredients = useMemo(() => {
    if (scope === 'wishlist') {
      return ingredients.filter((i) => i.status === 'wishlist');
    }
    if (scope === 'linked') {
      return ingredients.filter((i) => Boolean(toSafeHttpUrl(i.purchaseUrl)));
    }
    return filteredIngredients;
  }, [scope, ingredients, filteredIngredients]);

  const handleStartScan = async () => {
    if (targetIngredients.length === 0 || enabledStores.length === 0) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setRunning(true);
    setRows([]);
    setSelectedIds(new Set());
    setProgressDone(0);
    setProgressTotal(targetIngredients.length);

    const results: PriceRefreshRow[] = [];
    const autoSelect = new Set<string>();
    const concurrency = 3;
    let cursor = 0;

    const inspectOne = async (ing: Ingredient): Promise<PriceRefreshRow> => {
      const safeDirectUrl = toSafeHttpUrl(ing.purchaseUrl);
      const isDirectProductUrl =
        Boolean(safeDirectUrl) &&
        !/[?&](s|query|text)=/i.test(safeDirectUrl || '');

      // 1. Direct product page check first when URL points to a specific product
      if (safeDirectUrl && isDirectProductUrl) {
        const details = await fetchStoreProductDetails(safeDirectUrl, controller.signal, true);
        if (details) {
          const preferred = pickPreferredRfPack(details.packs, ing.quantityGrams);
          const matchedPrice = preferred ? preferred.price : details.minPrice;
          const matchedQty = preferred ? preferred.quantity : ing.quantityGrams;
          const matchedUnit: MeasurementUnit =
            details.packUnit || (ing.unit === 'мл' ? 'мл' : 'г');
          const priceChanged =
            matchedPrice > 0 &&
            (Math.abs(matchedPrice - ing.priceTotal) >= 1 ||
              Math.abs(matchedQty - ing.quantityGrams) > 0.001);
          const percentDelta =
            ing.priceTotal > 0 && matchedPrice > 0
              ? ((matchedPrice - ing.priceTotal) / ing.priceTotal) * 100
              : undefined;

          return {
            ingredient: ing,
            status: !details.inStock
              ? 'out_of_stock'
              : priceChanged
                ? 'updated'
                : 'unchanged',
            storeName: ing.supplier || 'Store',
            productTitle: details.title,
            productUrl: safeDirectUrl,
            oldPrice: ing.priceTotal,
            oldQty: ing.quantityGrams,
            oldUnit: ing.unit,
            newPrice: matchedPrice > 0 ? matchedPrice : undefined,
            newQty: matchedQty,
            newUnit: matchedUnit,
            inStock: details.inStock,
            percentDelta,
          };
        }
      }

      // 2. Fallback: search enabled database stores
      const entries = await searchAllSupplierStores(
        ing.name,
        ing.inciOrCas,
        enabledStores,
        controller.signal,
        false
      );
      const preferredEntry =
        entries.find(
          (e) =>
            e.status === 'found' &&
            e.results.length > 0 &&
            ing.supplier?.trim().toLowerCase() === e.storeName.toLowerCase()
        ) || entries.find((e) => e.status === 'found' && e.results.length > 0);

      if (!preferredEntry) {
        const anyOnline = entries.some((e) => e.status !== 'offline');
        return {
          ingredient: ing,
          status: anyOnline ? 'not_found' : 'offline',
          storeName: ing.supplier || enabledStores[0]?.name || '—',
          oldPrice: ing.priceTotal,
          oldQty: ing.quantityGrams,
          oldUnit: ing.unit,
        };
      }

      const best = pickBestRfShopMatch(preferredEntry.results, ing.name, ing.inciOrCas);
      if (!best) {
        return {
          ingredient: ing,
          status: 'not_found',
          storeName: preferredEntry.storeName,
          oldPrice: ing.priceTotal,
          oldQty: ing.quantityGrams,
          oldUnit: ing.unit,
        };
      }

      let packs = best.packs;
      let packUnit: MeasurementUnit = preferredEntry.platform === 'parfclub' ? 'г' : 'мл';
      let minPrice = best.minPrice;
      let inStock = best.inStock;

      if (packs.length === 0 && best.url) {
        const details = await fetchStoreProductDetails(best.url, controller.signal, false);
        if (details) {
          packs = details.packs;
          if (details.packUnit) packUnit = details.packUnit;
          if (details.minPrice > 0) minPrice = details.minPrice;
          inStock = details.inStock;
        }
      }

      const preferred = pickPreferredRfPack(packs, ing.quantityGrams);
      const matchedPrice = preferred ? preferred.price : minPrice;
      const matchedQty = preferred ? preferred.quantity : ing.quantityGrams;
      const priceChanged =
        matchedPrice > 0 &&
        (Math.abs(matchedPrice - ing.priceTotal) >= 1 ||
          Math.abs(matchedQty - ing.quantityGrams) > 0.001 ||
          !ing.purchaseUrl?.trim());
      const percentDelta =
        ing.priceTotal > 0 && matchedPrice > 0
          ? ((matchedPrice - ing.priceTotal) / ing.priceTotal) * 100
          : undefined;

      return {
        ingredient: ing,
        status: !inStock ? 'out_of_stock' : priceChanged ? 'updated' : 'unchanged',
        storeName: preferredEntry.storeName,
        productTitle: best.title,
        productUrl: best.url,
        oldPrice: ing.priceTotal,
        oldQty: ing.quantityGrams,
        oldUnit: ing.unit,
        newPrice: matchedPrice > 0 ? matchedPrice : undefined,
        newQty: matchedQty,
        newUnit: packUnit,
        inStock,
        percentDelta,
      };
    };

    const worker = async () => {
      while (cursor < targetIngredients.length && !controller.signal.aborted) {
        const idx = cursor++;
        const ing = targetIngredients[idx];
        try {
          const row = await inspectOne(ing);
          if (controller.signal.aborted) return;
          results.push(row);
          if (row.status === 'updated' && row.newPrice && row.newPrice > 0) {
            autoSelect.add(ing.id);
          }
          setRows([...results]);
          setSelectedIds(new Set(autoSelect));
        } catch {
          if (controller.signal.aborted) return;
          results.push({
            ingredient: ing,
            status: 'offline',
            storeName: ing.supplier || '—',
            oldPrice: ing.priceTotal,
            oldQty: ing.quantityGrams,
            oldUnit: ing.unit,
          });
          setRows([...results]);
        } finally {
          if (!controller.signal.aborted) {
            setProgressDone((d) => d + 1);
          }
        }
      }
    };

    await Promise.all(
      Array.from({ length: Math.min(concurrency, targetIngredients.length) }, () => worker())
    );
    if (!controller.signal.aborted) {
      setRunning(false);
    }
  };

  const handleApplySelected = () => {
    const today = todayIsoDate();
    const updatedList: Ingredient[] = [];
    for (const row of rows) {
      if (!selectedIds.has(row.ingredient.id)) continue;
      if (!row.newPrice || row.newPrice <= 0) continue;
      const prevUnitPrice =
        row.ingredient.quantityGrams > 0 && row.ingredient.priceTotal > 0
          ? row.ingredient.priceTotal / row.ingredient.quantityGrams
          : undefined;

      updatedList.push({
        ...row.ingredient,
        priceTotal: row.newPrice,
        quantityGrams: row.newQty || row.ingredient.quantityGrams,
        unit: row.newUnit || row.ingredient.unit,
        supplier: row.storeName || row.ingredient.supplier,
        purchaseUrl: row.productUrl || row.ingredient.purchaseUrl,
        previousUnitPrice: prevUnitPrice ?? row.ingredient.previousUnitPrice,
        previousPriceDate: prevUnitPrice ? today : row.ingredient.previousPriceDate,
      });
    }
    if (updatedList.length > 0) {
      onApplyUpdates(updatedList);
      onClose();
    }
  };

  if (!open) return null;

  const updatedCount = rows.filter((r) => r.status === 'updated').length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl border border-[#E1DFDD] bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#E1DFDD] px-5 py-4 bg-[#FAFBF9]">
          <div className="flex items-center gap-2.5">
            <Store className="h-5 w-5 text-[var(--theme-accent)]" />
            <div>
              <h2 className="text-base font-bold text-[#181917]">
                {tr(language, {
                  ru: 'Массовое обновление цен в магазинах',
                  en: 'Bulk Store Price & Stock Refresh',
                  it: 'Aggiornamento prezzi dai negozi',
                  es: 'Actualización masiva de precios',
                  de: 'Massenaktualisierung der Shop-Preise',
                })}
              </h2>
              <p className="text-xs text-[#605E5C]">
                {enabledStores.map((s) => s.name).join(' · ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#605E5C] hover:bg-[#EDEBE9]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scope & Controls */}
        <div className="border-b border-[#EAEAE6] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                {
                  id: 'filtered',
                  label: tr(language, {
                    ru: `Текущий список (${filteredIngredients.length})`,
                    en: `Current view (${filteredIngredients.length})`,
                    it: `Vista corrente (${filteredIngredients.length})`,
                    es: `Lista actual (${filteredIngredients.length})`,
                    de: `Aktuelle Liste (${filteredIngredients.length})`,
                  }),
                },
                {
                  id: 'wishlist',
                  label: tr(language, {
                    ru: `Список желаемого (${ingredients.filter((i) => i.status === 'wishlist').length})`,
                    en: `Wishlist (${ingredients.filter((i) => i.status === 'wishlist').length})`,
                    it: `Desideri (${ingredients.filter((i) => i.status === 'wishlist').length})`,
                    es: `Deseos (${ingredients.filter((i) => i.status === 'wishlist').length})`,
                    de: `Wunschliste (${ingredients.filter((i) => i.status === 'wishlist').length})`,
                  }),
                },
                {
                  id: 'linked',
                  label: tr(language, {
                    ru: `Со ссылками (${ingredients.filter((i) => Boolean(toSafeHttpUrl(i.purchaseUrl))).length})`,
                    en: `With links (${ingredients.filter((i) => Boolean(toSafeHttpUrl(i.purchaseUrl))).length})`,
                    it: `Con link (${ingredients.filter((i) => Boolean(toSafeHttpUrl(i.purchaseUrl))).length})`,
                    es: `Con enlace (${ingredients.filter((i) => Boolean(toSafeHttpUrl(i.purchaseUrl))).length})`,
                    de: `Mit Link (${ingredients.filter((i) => Boolean(toSafeHttpUrl(i.purchaseUrl))).length})`,
                  }),
                },
              ] as Array<{ id: RefreshScope; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                disabled={running}
                onClick={() => setScope(tab.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  scope === tab.id
                    ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                    : 'border-[#E1DFDD] bg-white text-[#575955] hover:bg-[#FAF9F8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={running || targetIngredients.length === 0 || enabledStores.length === 0}
            onClick={() => void handleStartScan()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-50"
          >
            {running ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            <span>
              {running
                ? `${progressDone} / ${progressTotal}`
                : tr(language, {
                    ru: 'Проверить цены',
                    en: 'Check Prices',
                    it: 'Controlla prezzi',
                    es: 'Comprobar precios',
                    de: 'Preise prüfen',
                  })}
            </span>
          </button>
        </div>

        {/* Progress Bar */}
        {progressTotal > 0 && (
          <div className="px-5 pt-3">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAEAE6]">
              <div
                className="h-full bg-[var(--theme-accent)] transition-all"
                style={{
                  width: `${Math.min(100, Math.round((progressDone / progressTotal) * 100))}%`,
                }}
              />
            </div>
          </div>
        )}

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-5">
          {rows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D2D0CE] bg-[#FAFBF9] py-10 text-center text-xs text-[#605E5C]">
              {tr(language, {
                ru: 'Нажмите «Проверить цены», чтобы сверить актуальные фасовки, наличие и стоимость по подключённым магазинам.',
                en: 'Click "Check Prices" to fetch current packs, stock availability, and prices from enabled stores.',
                it: 'Fai clic su "Controlla prezzi" per verificare disponibilità e prezzi aggiornati.',
                es: 'Haz clic en "Comprobar precios" para consultar precios y stock actualizados.',
                de: 'Klicken Sie auf „Preise prüfen“, um aktuelle Preise und Verfügbarkeit abzurufen.',
              })}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E1DFDD]">
              <table className="w-full text-xs">
                <thead className="bg-[#FAFBF9] border-b border-[#E1DFDD] text-[11px] text-[#605E5C]">
                  <tr>
                    <th className="py-2 px-2.5 text-center w-9"></th>
                    <th className="py-2 px-2.5 text-left">
                      {tr(language, {
                        ru: 'Ингредиент',
                        en: 'Ingredient',
                        it: 'Ingrediente',
                        es: 'Ingrediente',
                        de: 'Inhaltsstoff',
                      })}
                    </th>
                    <th className="py-2 px-2 text-right">
                      {tr(language, {
                        ru: 'Было',
                        en: 'Current',
                        it: 'Attuale',
                        es: 'Actual',
                        de: 'Aktuell',
                      })}
                    </th>
                    <th className="py-2 px-2 text-right">
                      {tr(language, {
                        ru: 'В магазине',
                        en: 'Store Price',
                        it: 'Prezzo negozio',
                        es: 'Precio tienda',
                        de: 'Shop-Preis',
                      })}
                    </th>
                    <th className="py-2 px-2.5 text-right">
                      {tr(language, {
                        ru: 'Статус',
                        en: 'Status',
                        it: 'Stato',
                        es: 'Estado',
                        de: 'Status',
                      })}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEAE6]">
                  {rows.map((row) => {
                    const canApply = Boolean(row.newPrice && row.newPrice > 0);
                    const checked = selectedIds.has(row.ingredient.id);
                    const safeUrl = toSafeHttpUrl(row.productUrl);
                    return (
                      <tr
                        key={row.ingredient.id}
                        className={row.status === 'updated' ? 'bg-[#F0FDF4]/50' : 'bg-white'}
                      >
                        <td className="py-2 px-2.5 text-center">
                          <input
                            type="checkbox"
                            disabled={!canApply}
                            checked={checked}
                            onChange={(e) => {
                              setSelectedIds((prev) => {
                                const next = new Set(prev);
                                if (e.target.checked) next.add(row.ingredient.id);
                                else next.delete(row.ingredient.id);
                                return next;
                              });
                            }}
                            className="h-3.5 w-3.5 rounded accent-[var(--theme-accent)]"
                          />
                        </td>
                        <td className="py-2 px-2.5">
                          <div className="font-medium text-[#181917]">{row.ingredient.name}</div>
                          <div className="text-[11px] text-[#605E5C] flex items-center gap-1.5">
                            <span>{row.storeName}</span>
                            {row.productTitle && (
                              <span className="truncate max-w-[240px]">· {row.productTitle}</span>
                            )}
                            {safeUrl && (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[var(--theme-accent)] hover:underline inline-flex items-center"
                              >
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums text-[#605E5C]">
                          {row.oldPrice > 0
                            ? `${formatCurrencyRub(row.oldPrice, language, currency)} (${row.oldQty} ${formatUnit(row.oldUnit, language)})`
                            : '—'}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">
                          {row.newPrice && row.newPrice > 0 ? (
                            <div>
                              <span className="font-semibold text-[#181917]">
                                {formatCurrencyRub(row.newPrice, language, currency)}
                              </span>
                              <span className="text-[11px] text-[#605E5C] ml-1">
                                ({row.newQty} {formatUnit(row.newUnit || 'г', language)})
                              </span>
                              {row.percentDelta !== undefined &&
                                Math.abs(row.percentDelta) >= 1 && (
                                  <div
                                    className={`text-[10px] font-bold ${
                                      row.percentDelta > 0
                                        ? 'text-[#B91C1C]'
                                        : 'text-[#15803D]'
                                    }`}
                                  >
                                    {row.percentDelta > 0 ? '+' : ''}
                                    {row.percentDelta.toFixed(1)}%
                                  </div>
                                )}
                            </div>
                          ) : (
                            <span className="text-[#8B8D87]">—</span>
                          )}
                        </td>
                        <td className="py-2 px-2.5 text-right text-[11px] font-medium">
                          {row.status === 'updated' ? (
                            <span className="text-[#15803D] inline-flex items-center gap-1">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {tr(language, {
                                ru: 'Новая цена',
                                en: 'Updated',
                                it: 'Aggiornato',
                                es: 'Actualizado',
                                de: 'Neu',
                              })}
                            </span>
                          ) : row.status === 'unchanged' ? (
                            <span className="text-[#605E5C]">
                              {tr(language, {
                                ru: 'Без изменений',
                                en: 'Unchanged',
                                it: 'Invariato',
                                es: 'Sin cambios',
                                de: 'Unverändert',
                              })}
                            </span>
                          ) : row.status === 'out_of_stock' ? (
                            <span className="text-[#B45309]">
                              {tr(language, {
                                ru: 'Нет в наличии',
                                en: 'Out of stock',
                                it: 'Esaurito',
                                es: 'Agotado',
                                de: 'Ausverkauft',
                              })}
                            </span>
                          ) : row.status === 'offline' ? (
                            <span className="text-[#B91C1C]">
                              {tr(language, {
                                ru: 'Нет соединения',
                                en: 'Offline',
                                it: 'Offline',
                                es: 'Sin conexión',
                                de: 'Offline',
                              })}
                            </span>
                          ) : (
                            <span className="text-[#8B8D87]">
                              {tr(language, {
                                ru: 'Не найден',
                                en: 'Not found',
                                it: 'Non trovato',
                                es: 'No encontrado',
                                de: 'Nicht gefunden',
                              })}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[#E1DFDD] bg-[#FAFBF9] px-5 py-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[#605E5C]">
            {tr(language, {
              ru: `Найдено обновлений: ${updatedCount} · Выбрано для применения: ${selectedIds.size}`,
              en: `Updates found: ${updatedCount} · Selected to apply: ${selectedIds.size}`,
              it: `Aggiornamenti trovati: ${updatedCount} · Selezionati: ${selectedIds.size}`,
              es: `Actualizaciones: ${updatedCount} · Seleccionados: ${selectedIds.size}`,
              de: `Aktualisierungen: ${updatedCount} · Ausgewählt: ${selectedIds.size}`,
            })}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E1DFDD] bg-white px-3.5 py-2 text-xs font-medium text-[#323130] hover:bg-[#FAF9F8]"
            >
              {tr(language, {
                ru: 'Закрыть',
                en: 'Close',
                it: 'Chiudi',
                es: 'Cerrar',
                de: 'Schließen',
              })}
            </button>
            <button
              type="button"
              disabled={running || selectedIds.size === 0}
              onClick={handleApplySelected}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              <span>
                {tr(language, {
                  ru: `Применить (${selectedIds.size})`,
                  en: `Apply (${selectedIds.size})`,
                  it: `Applica (${selectedIds.size})`,
                  es: `Aplicar (${selectedIds.size})`,
                  de: `Anwenden (${selectedIds.size})`,
                })}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
