import React, { useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Store,
  Trash2,
} from 'lucide-react';
import { tr } from '../data/i18n';
import type {
  AppLanguage,
  Ingredient,
  PurchaseRecord,
  SupplierStore,
} from '../types/perfume';
import {
  buildSupplierSearchUrl,
  DEFAULT_SUPPLIER_STORES,
  detectStorePlatform,
  inferStoreSearchTemplate,
  toSafeHttpUrl,
} from '../utils/shopLinks';
import { generateId } from '../utils/storage';

interface SupplierStoresManagerProps {
  stores: SupplierStore[];
  onChangeStores: (next: SupplierStore[]) => void;
  ingredients: Ingredient[];
  purchases: PurchaseRecord[];
  language: AppLanguage;
  autoFillRfShopUrl?: boolean;
  onChangeAutoFillRfShopUrl?: (enabled: boolean) => void;
  onToast?: (message: string) => void;
}

function getPlatformLabel(platform: SupplierStore['platform'], language: AppLanguage): string {
  if (platform === 'ozon') return 'Ozon';
  if (platform === 'parfclub') return 'Parfclub';
  return tr(language, {
    ru: 'Магазин',
    en: 'Custom store',
    it: 'Negozio',
    es: 'Tienda',
    de: 'Shop',
  });
}

export const SupplierStoresManager: React.FC<SupplierStoresManagerProps> = ({
  stores,
  onChangeStores,
  ingredients,
  purchases,
  language,
  autoFillRfShopUrl = false,
  onChangeAutoFillRfShopUrl,
  onToast,
}) => {
  const [newName, setNewName] = useState('');
  const [newBaseUrl, setNewBaseUrl] = useState('');
  const [newSearchTemplate, setNewSearchTemplate] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [testQuery, setTestQuery] = useState('Ambroxan');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editBaseUrl, setEditBaseUrl] = useState('');
  const [editSearchTemplate, setEditSearchTemplate] = useState('');
  const [editNotes, setEditNotes] = useState('');

  const { ingredientCountBySupplier, purchaseCountBySupplier } = useMemo(() => {
    const ingMap = new Map<string, number>();
    const purMap = new Map<string, number>();
    for (const ing of ingredients) {
      const key = (ing.supplier || '').trim().toLowerCase();
      if (key) ingMap.set(key, (ingMap.get(key) || 0) + 1);
    }
    for (const pur of purchases) {
      const key = (pur.supplier || '').trim().toLowerCase();
      if (key) purMap.set(key, (purMap.get(key) || 0) + 1);
    }
    return { ingredientCountBySupplier: ingMap, purchaseCountBySupplier: purMap };
  }, [ingredients, purchases]);

  const activeCount = stores.filter((s) => s.enabled).length;
  const ozonCount = stores.filter((s) => s.platform === 'ozon').length;
  const missingDefaultsCount = DEFAULT_SUPPLIER_STORES.filter(
    (def) =>
      !stores.some(
        (s) =>
          s.id === def.id ||
          s.baseUrl.replace(/\/+$/, '').toLowerCase() ===
            def.baseUrl.replace(/\/+$/, '').toLowerCase()
      )
  ).length;

  const inferredNewTemplate = useMemo(
    () => inferStoreSearchTemplate(newBaseUrl, newSearchTemplate),
    [newBaseUrl, newSearchTemplate]
  );

  const handleAddStore = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    const rawUrl = newBaseUrl.trim();
    if (!cleanName || !rawUrl) return;
    const candidateUrl = /^[a-z][a-z0-9+.-]*:/i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const normalizedUrl = toSafeHttpUrl(candidateUrl);
    if (!normalizedUrl) {
      onToast?.(
        tr(language, {
          ru: 'Укажите корректную ссылку http:// или https://',
          en: 'Please enter a valid http:// or https:// URL',
          it: 'Inserisci un URL http:// o https:// valido',
          es: 'Introduce una URL http:// o https:// válida',
          de: 'Bitte geben Sie eine gültige http://- oder https://-URL ein',
        })
      );
      return;
    }
    const platform = detectStorePlatform(normalizedUrl);
    const searchTemplate = inferStoreSearchTemplate(normalizedUrl, newSearchTemplate);

    const newStore: SupplierStore = {
      id: generateId('sup'),
      name: cleanName,
      platform,
      baseUrl: normalizedUrl,
      searchTemplate,
      notes: newNotes.trim() || undefined,
      enabled: true,
      isDefault: stores.length === 0,
    };

    onChangeStores([...stores, newStore]);
    setNewName('');
    setNewBaseUrl('');
    setNewSearchTemplate('');
    setNewNotes('');
    onToast?.(
      tr(language, {
        ru: `Магазин «${cleanName}» добавлен`,
        en: `Store "${cleanName}" added`,
        it: `Negozio "${cleanName}" aggiunto`,
        es: `Tienda "${cleanName}" añadida`,
        de: `Shop „${cleanName}“ hinzugefügt`,
      })
    );
  };

  const handleStartEdit = (store: SupplierStore) => {
    setEditingId(store.id);
    setEditName(store.name);
    setEditBaseUrl(store.baseUrl);
    setEditSearchTemplate(store.searchTemplate || '');
    setEditNotes(store.notes || '');
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId || !editName.trim() || !editBaseUrl.trim()) return;
    const rawUrl = editBaseUrl.trim();
    const candidateUrl = /^[a-z][a-z0-9+.-]*:/i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const normalizedUrl = toSafeHttpUrl(candidateUrl);
    if (!normalizedUrl) {
      onToast?.(
        tr(language, {
          ru: 'Укажите корректную ссылку http:// или https://',
          en: 'Please enter a valid http:// or https:// URL',
          it: 'Inserisci un URL http:// o https:// valido',
          es: 'Introduce una URL http:// o https:// válida',
          de: 'Bitte geben Sie eine gültige http://- oder https://-URL ein',
        })
      );
      return;
    }
    const platform = detectStorePlatform(normalizedUrl);
    const searchTemplate = inferStoreSearchTemplate(normalizedUrl, editSearchTemplate);

    onChangeStores(
      stores.map((s) =>
        s.id === editingId
          ? {
              ...s,
              name: editName.trim(),
              platform,
              baseUrl: normalizedUrl,
              searchTemplate,
              notes: editNotes.trim() || undefined,
            }
          : s
      )
    );
    setEditingId(null);
    onToast?.(
      tr(language, {
        ru: 'Магазин обновлён',
        en: 'Store updated',
        it: 'Negozio aggiornato',
        es: 'Tienda actualizada',
        de: 'Shop aktualisiert',
      })
    );
  };

  const handleToggleEnabled = (storeId: string) => {
    const next = stores.map((s) =>
      s.id === storeId ? { ...s, enabled: !s.enabled } : s
    );
    onChangeStores(next);
  };

  const handleSetDefault = (storeId: string) => {
    onChangeStores(
      stores.map((s) => ({
        ...s,
        enabled: s.id === storeId ? true : s.enabled,
        isDefault: s.id === storeId,
      }))
    );
    const chosen = stores.find((s) => s.id === storeId);
    if (chosen) {
      onToast?.(
        tr(language, {
          ru: `Основной магазин для автоссылок: ${chosen.name}`,
          en: `Default auto-link store: ${chosen.name}`,
          it: `Negozio predefinito: ${chosen.name}`,
          es: `Tienda predeterminada: ${chosen.name}`,
          de: `Standard-Shop für Links: ${chosen.name}`,
        })
      );
    }
  };

  const handleDeleteStore = (storeId: string) => {
    const remaining = stores.filter((s) => s.id !== storeId);
    if (remaining.length > 0 && !remaining.some((s) => s.isDefault)) {
      const fallback = remaining.find((s) => s.enabled) || remaining[0];
      onChangeStores(
        remaining.map((s) => ({ ...s, isDefault: s.id === fallback.id }))
      );
    } else {
      onChangeStores(remaining);
    }
    if (editingId === storeId) setEditingId(null);
  };

  const handleRestoreDefaults = () => {
    const existingKeys = new Set(
      stores.map((s) => s.baseUrl.replace(/\/+$/, '').toLowerCase())
    );
    const toAppend = DEFAULT_SUPPLIER_STORES.filter(
      (def) =>
        !stores.some((s) => s.id === def.id) &&
        !existingKeys.has(def.baseUrl.replace(/\/+$/, '').toLowerCase())
    ).map((def) => ({
      ...def,
      isDefault: stores.length === 0 ? def.isDefault : false,
    }));

    if (toAppend.length === 0) return;
    onChangeStores([...stores, ...toAppend]);
    onToast?.(
      tr(language, {
        ru: `Восстановлено магазинов: ${toAppend.length}`,
        en: `Restored stores: ${toAppend.length}`,
        it: `Negozi ripristinati: ${toAppend.length}`,
        es: `Tiendas restauradas: ${toAppend.length}`,
        de: `Wiederhergestellte Shops: ${toAppend.length}`,
      })
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#E1DFDD] pb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#181917]">
            {tr(language, {
              ru: 'Магазины и поставщики',
              en: 'Stores & Suppliers',
              it: 'Negozi e Fornitori',
              es: 'Tiendas y Proveedores',
              de: 'Shops & Lieferanten',
            })}
          </h1>
          <p className="mt-1 text-sm text-[#605E5C]">
            {tr(language, {
              ru: 'Управляйте витринами поставщиков (включая продавцов на Ozon), шаблонами поиска и источником автоссылок.',
              en: 'Manage supplier storefronts (including Ozon sellers), product search templates, and the auto-link source.',
              it: 'Gestisci i negozi fornitori (inclusi i venditori Ozon), i modelli di ricerca e il negozio predefinito.',
              es: 'Gestiona tiendas proveedoras (incluidos vendedores de Ozon), plantillas de búsqueda y tienda predeterminada.',
              de: 'Verwalten Sie Lieferanten-Shops (inkl. Ozon-Verkäufer), Suchvorlagen und den Standard-Shop.',
            })}
          </p>
        </div>

        {missingDefaultsCount > 0 && (
          <button
            type="button"
            onClick={handleRestoreDefaults}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-3 py-2 text-xs font-medium text-[#323130] hover:bg-[#FAF9F8] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
            <span>
              {tr(language, {
                ru: `Добавить встроенные (${missingDefaultsCount})`,
                en: `Restore built-in (${missingDefaultsCount})`,
                it: `Ripristina predefiniti (${missingDefaultsCount})`,
                es: `Restaurar predeterm. (${missingDefaultsCount})`,
                de: `Standard-Shops ergänzen (${missingDefaultsCount})`,
              })}
            </span>
          </button>
        )}
      </div>

      {/* Summary Metrics Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
          <div className="text-xs text-[#605E5C]">
            {tr(language, {
              ru: 'Всего магазинов',
              en: 'Total stores',
              it: 'Negozi totali',
              es: 'Tiendas totales',
              de: 'Shops gesamt',
            })}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181917]">
            {stores.length}
          </div>
        </div>
        <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
          <div className="text-xs text-[#605E5C]">
            {tr(language, {
              ru: 'Активных в списках',
              en: 'Active in lists',
              it: 'Attivi negli elenchi',
              es: 'Activos en listas',
              de: 'Aktiv in Listen',
            })}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#15803D]">
            {activeCount}
          </div>
        </div>
        <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
          <div className="text-xs text-[#605E5C]">
            {tr(language, {
              ru: 'Продавцов на Ozon',
              en: 'Ozon sellers',
              it: 'Venditori Ozon',
              es: 'Vendedores Ozon',
              de: 'Ozon-Verkäufer',
            })}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--theme-accent)]">
            {ozonCount}
          </div>
        </div>
        <div className="rounded-xl border border-[#E1DFDD] bg-white p-4">
          <div className="text-xs text-[#605E5C]">
            {tr(language, {
              ru: 'Позиций с поставщиком',
              en: 'Linked materials',
              it: 'Materiali collegati',
              es: 'Materiales vinculados',
              de: 'Verknüpfte Rohstoffe',
            })}
          </div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#181917]">
            {ingredients.filter((i) => Boolean(i.supplier?.trim())).length}
          </div>
        </div>
      </div>

      {/* Auto-link toggle + Search Test Bar */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {onChangeAutoFillRfShopUrl && (
          <div className="lg:col-span-7 rounded-xl border border-[#E1DFDD] bg-white p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#181917]">
                {tr(language, {
                  ru: 'Автоподстановка ссылок на новые материалы',
                  en: 'Auto-fill product links for new materials',
                  it: 'Compilazione automatica link prodotti',
                  es: 'Autocompletar enlaces en nuevos materiales',
                  de: 'Automatische Produktlinks bei neuen Rohstoffen',
                })}
              </div>
              <p className="mt-0.5 text-xs text-[#605E5C]">
                {tr(language, {
                  ru: 'Использует магазин с отметкой «Основной» ниже для быстрого подбора ссылки.',
                  en: 'Uses the store marked as Default below when creating links automatically.',
                  it: 'Usa il negozio contrassegnato come Predefinito qui sotto.',
                  es: 'Usa la tienda marcada como Predeterminada abajo.',
                  de: 'Verwendet den unten als Standard markierten Shop.',
                })}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoFillRfShopUrl}
              onClick={() => onChangeAutoFillRfShopUrl(!autoFillRfShopUrl)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                autoFillRfShopUrl
                  ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)] text-[var(--theme-accent)]'
                  : 'border-[#E1DFDD] bg-[#FAF9F8] text-[#605E5C] hover:bg-white'
              }`}
            >
              <span>
                {autoFillRfShopUrl
                  ? tr(language, {
                      ru: 'Включено',
                      en: 'Enabled',
                      it: 'Attivo',
                      es: 'Activado',
                      de: 'Aktiviert',
                    })
                  : tr(language, {
                      ru: 'Выключено',
                      en: 'Disabled',
                      it: 'Disattivo',
                      es: 'Desactivado',
                      de: 'Deaktiviert',
                    })}
              </span>
            </button>
          </div>
        )}

        <div
          className={`${
            onChangeAutoFillRfShopUrl ? 'lg:col-span-5' : 'lg:col-span-12'
          } rounded-xl border border-[#E1DFDD] bg-white p-4 flex flex-col justify-center gap-2`}
        >
          <label
            htmlFor="sup-test-query"
            className="text-xs font-medium text-[#605E5C]"
          >
            {tr(language, {
              ru: 'Проверка поиска по магазинам (тестовый компонент)',
              en: 'Test store search link (sample ingredient)',
              it: 'Test link di ricerca (ingrediente di prova)',
              es: 'Probar búsqueda en tiendas (ingrediente)',
              de: 'Shop-Suche testen (Beispiel-Rohstoff)',
            })}
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787A74]" />
            <input
              id="sup-test-query"
              type="text"
              value={testQuery}
              onChange={(e) => setTestQuery(e.target.value)}
              placeholder="Ambroxan, Iso E Super..."
              className="w-full rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] pl-8 pr-3 py-1.5 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Two-Column Workspace: Add Form + Managed Stores List */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <form
          onSubmit={handleAddStore}
          className="lg:col-span-4 rounded-xl border border-[#E1DFDD] bg-white p-5 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-[#EDEBE9] pb-3">
            <Store className="h-4 w-4 text-[var(--theme-accent)]" />
            <h2 className="text-sm font-semibold text-[#181917]">
              {tr(language, {
                ru: 'Добавить магазин или продавца Ozon',
                en: 'Add store or Ozon seller',
                it: 'Aggiungi negozio o venditore Ozon',
                es: 'Añadir tienda o vendedor de Ozon',
                de: 'Shop oder Ozon-Verkäufer hinzufügen',
              })}
            </h2>
          </div>

          <div>
            <label htmlFor="sup-new-name" className="block text-xs font-medium text-[#575955] mb-1">
              {tr(language, {
                ru: 'Название магазина',
                en: 'Store name',
                it: 'Nome negozio',
                es: 'Nombre de tienda',
                de: 'Shop-Name',
              })}
            </label>
            <input
              id="sup-new-name"
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={tr(language, {
                ru: 'Напр.: AromaLab (Ozon)',
                en: 'e.g. AromaLab (Ozon)',
                it: 'es. AromaLab (Ozon)',
                es: 'ej. AromaLab (Ozon)',
                de: 'z. B. AromaLab (Ozon)',
              })}
              className="w-full rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] px-3 py-2 text-sm text-[#181917] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="sup-new-url" className="block text-xs font-medium text-[#575955] mb-1">
              {tr(language, {
                ru: 'Ссылка на витрину / продавца',
                en: 'Storefront / seller URL',
                it: 'URL vetrina / venditore',
                es: 'URL de tienda / vendedor',
                de: 'Shop- / Verkäufer-URL',
              })}
            </label>
            <input
              id="sup-new-url"
              type="text"
              required
              value={newBaseUrl}
              onChange={(e) => setNewBaseUrl(e.target.value)}
              placeholder="https://www.ozon.ru/seller/..."
              className="w-full rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] px-3 py-2 font-mono text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
            />
            {newBaseUrl.trim() && (
              <p className="mt-1 text-[11px] text-[#6B6D68]">
                {tr(language, {
                  ru: `Платформа: ${getPlatformLabel(detectStorePlatform(newBaseUrl), language)}`,
                  en: `Platform: ${getPlatformLabel(detectStorePlatform(newBaseUrl), language)}`,
                  it: `Piattaforma: ${getPlatformLabel(detectStorePlatform(newBaseUrl), language)}`,
                  es: `Plataforma: ${getPlatformLabel(detectStorePlatform(newBaseUrl), language)}`,
                  de: `Plattform: ${getPlatformLabel(detectStorePlatform(newBaseUrl), language)}`,
                })}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="sup-new-template"
              className="block text-xs font-medium text-[#575955] mb-1"
            >
              {tr(language, {
                ru: 'Шаблон ссылки поиска (необяз.)',
                en: 'Search URL template (optional)',
                it: 'Modello URL di ricerca (opz.)',
                es: 'Plantilla URL búsqueda (opc.)',
                de: 'Such-URL-Vorlage (optional)',
              })}
            </label>
            <input
              id="sup-new-template"
              type="text"
              value={newSearchTemplate}
              onChange={(e) => setNewSearchTemplate(e.target.value)}
              placeholder={inferredNewTemplate || 'https://.../?text={query}'}
              className="w-full rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] px-3 py-2 font-mono text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-[#787A74]">
              {tr(language, {
                ru: 'Для ссылок Ozon параметр «?text={query}» подставится автоматически.',
                en: 'For Ozon seller links, "?text={query}" is generated automatically.',
                it: 'Per i link Ozon, "?text={query}" viene generato automaticamente.',
                es: 'Para enlaces de Ozon, "?text={query}" se genera automáticamente.',
                de: 'Für Ozon-Links wird „?text={query}“ automatisch ergänzt.',
              })}
            </p>
          </div>

          <div>
            <label htmlFor="sup-new-notes" className="block text-xs font-medium text-[#575955] mb-1">
              {tr(language, {
                ru: 'Примечание (ассортимент, доставка)',
                en: 'Notes (catalog, shipping)',
                it: 'Note (assortimento, spedizione)',
                es: 'Notas (catálogo, envío)',
                de: 'Notiz (Sortiment, Versand)',
              })}
            </label>
            <input
              id="sup-new-notes"
              type="text"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder={tr(language, {
                ru: 'Напр.: отдушки, флаконы, доставка 2 дня',
                en: 'e.g. aromachemicals, vials, fast shipping',
                it: 'es. molecole, flaconi, consegna rapida',
                es: 'ej. moléculas, frascos, envío rápido',
                de: 'z. B. Riechstoffe, Flakons, schneller Versand',
              })}
              className="w-full rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] px-3 py-2 text-xs text-[#181917] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>
              {tr(language, {
                ru: 'Добавить магазин',
                en: 'Add Store',
                it: 'Aggiungi Negozio',
                es: 'Añadir Tienda',
                de: 'Shop hinzufügen',
              })}
            </span>
          </button>
        </form>

        <div className="lg:col-span-8 space-y-3">
          {stores.length === 0 ? (
            <div className="rounded-xl border border-[#E1DFDD] bg-white p-10 text-center space-y-3">
              <Store className="mx-auto h-6 w-6 text-[#8B8D87]" />
              <p className="text-sm text-[#605E5C]">
                {tr(language, {
                  ru: 'Список магазинов пуст. Добавьте продавца вручную или восстановите встроенные магазины.',
                  en: 'Store directory is empty. Add a supplier manually or restore the built-in stores.',
                  it: 'L’elenco negozi è vuoto. Aggiungi un fornitore o ripristina i predefiniti.',
                  es: 'La lista de tiendas está vacía. Añade un proveedor o restaura los predeterminados.',
                  de: 'Die Shopliste ist leer. Fügen Sie einen Lieferanten hinzu oder stellen Sie Standard-Shops wieder her.',
                })}
              </p>
              <button
                type="button"
                onClick={handleRestoreDefaults}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>
                  {tr(language, {
                    ru: 'Восстановить магазины по умолчанию',
                    en: 'Restore default stores',
                    it: 'Ripristina negozi predefiniti',
                    es: 'Restaurar tiendas predeterminadas',
                    de: 'Standard-Shops wiederherstellen',
                  })}
                </span>
              </button>
            </div>
          ) : (
            stores.map((store) => {
              const ingCount = ingredientCountBySupplier.get(store.name.trim().toLowerCase()) || 0;
              const purCount = purchaseCountBySupplier.get(store.name.trim().toLowerCase()) || 0;
              const isEditing = editingId === store.id;
              const testSearchUrl = buildSupplierSearchUrl(store, testQuery.trim() || 'Ambroxan');

              if (isEditing) {
                return (
                  <form
                    key={store.id}
                    onSubmit={handleSaveEdit}
                    className="rounded-xl border border-[var(--theme-accent)] bg-white p-5 space-y-3"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-medium text-[#575955] mb-1">
                          {tr(language, {
                            ru: 'Название магазина',
                            en: 'Store name',
                            it: 'Nome negozio',
                            es: 'Nombre de tienda',
                            de: 'Shop-Name',
                          })}
                        </label>
                        <input
                          type="text"
                          required
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] px-3 py-1.5 text-sm font-semibold text-[#181917]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#575955] mb-1">
                          {tr(language, {
                            ru: 'Ссылка на витрину',
                            en: 'Storefront URL',
                            it: 'URL vetrina',
                            es: 'URL de tienda',
                            de: 'Shop-URL',
                          })}
                        </label>
                        <input
                          type="text"
                          required
                          value={editBaseUrl}
                          onChange={(e) => setEditBaseUrl(e.target.value)}
                          className="w-full rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] px-3 py-1.5 font-mono text-xs text-[#181917]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-medium text-[#575955] mb-1">
                          {tr(language, {
                            ru: 'Шаблон поиска ({query})',
                            en: 'Search template ({query})',
                            it: 'Modello ricerca ({query})',
                            es: 'Plantilla búsqueda ({query})',
                            de: 'Suchvorlage ({query})',
                          })}
                        </label>
                        <input
                          type="text"
                          value={editSearchTemplate}
                          onChange={(e) => setEditSearchTemplate(e.target.value)}
                          placeholder={inferStoreSearchTemplate(editBaseUrl)}
                          className="w-full rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] px-3 py-1.5 font-mono text-xs text-[#181917]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#575955] mb-1">
                          {tr(language, {
                            ru: 'Примечание',
                            en: 'Notes',
                            it: 'Note',
                            es: 'Notas',
                            de: 'Notiz',
                          })}
                        </label>
                        <input
                          type="text"
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          className="w-full rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] px-3 py-1.5 text-xs text-[#181917]"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-1.5 text-xs font-medium text-[#3F413D] hover:bg-[#F3F2F1]"
                      >
                        {tr(language, {
                          ru: 'Отмена',
                          en: 'Cancel',
                          it: 'Annulla',
                          es: 'Cancelar',
                          de: 'Abbrechen',
                        })}
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>
                          {tr(language, {
                            ru: 'Сохранить',
                            en: 'Save',
                            it: 'Salva',
                            es: 'Guardar',
                            de: 'Speichern',
                          })}
                        </span>
                      </button>
                    </div>
                  </form>
                );
              }

              return (
                <div
                  key={store.id}
                  className={`rounded-xl border bg-white p-5 space-y-3 transition-colors ${
                    store.enabled
                      ? 'border-[#E1DFDD]'
                      : 'border-[#EAEAE6] opacity-70'
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6D68] tabular-nums">
                        <span className="font-medium text-[var(--theme-accent)]">
                          {getPlatformLabel(store.platform, language)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={store.enabled ? 'text-[#15803D] font-medium' : 'text-[#787A74]'}>
                          {store.enabled
                            ? tr(language, {
                                ru: 'Активен',
                                en: 'Enabled',
                                it: 'Attivo',
                                es: 'Activo',
                                de: 'Aktiv',
                              })
                            : tr(language, {
                                ru: 'Отключён',
                                en: 'Disabled',
                                it: 'Disattivato',
                                es: 'Desactivado',
                                de: 'Deaktiviert',
                              })}
                        </span>
                        {store.isDefault && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#181917]">
                              {tr(language, {
                                ru: 'Основной для автоссылок',
                                en: 'Default auto-link store',
                                it: 'Predefinito per link',
                                es: 'Predeterminado para enlaces',
                                de: 'Standard für Auto-Links',
                              })}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>
                          {tr(language, {
                            ru: `Материалов: ${ingCount}`,
                            en: `Materials: ${ingCount}`,
                            it: `Materiali: ${ingCount}`,
                            es: `Materiales: ${ingCount}`,
                            de: `Rohstoffe: ${ingCount}`,
                          })}
                        </span>
                        {purCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              {tr(language, {
                                ru: `Закупок: ${purCount}`,
                                en: `Orders: ${purCount}`,
                                it: `Acquisti: ${purCount}`,
                                es: `Compras: ${purCount}`,
                                de: `Käufe: ${purCount}`,
                              })}
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="text-base font-semibold text-[#181917]">{store.name}</h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {!store.isDefault && (
                        <button
                          type="button"
                          onClick={() => handleSetDefault(store.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] px-2.5 py-1 text-xs font-medium text-[#3F413D] hover:bg-white hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] whitespace-nowrap"
                        >
                          <Star className="h-3 w-3" />
                          <span>
                            {tr(language, {
                              ru: 'Сделать основным',
                              en: 'Set default',
                              it: 'Predefinito',
                              es: 'Predeterminar',
                              de: 'Als Standard',
                            })}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleToggleEnabled(store.id)}
                        className="rounded-lg border border-[#E4E4E0] bg-white px-2.5 py-1 text-xs font-medium text-[#3F413D] hover:bg-[#FAFBF9] whitespace-nowrap"
                      >
                        {store.enabled
                          ? tr(language, {
                              ru: 'Отключить',
                              en: 'Disable',
                              it: 'Disattiva',
                              es: 'Desactivar',
                              de: 'Deaktivieren',
                            })
                          : tr(language, {
                              ru: 'Включить',
                              en: 'Enable',
                              it: 'Attiva',
                              es: 'Activar',
                              de: 'Aktivieren',
                            })}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStartEdit(store)}
                        className="rounded-lg border border-[#E4E4E0] bg-white p-1.5 text-[#787A74] hover:bg-[#FAFBF9] hover:text-[#181917]"
                        aria-label={tr(language, {
                          ru: `Редактировать ${store.name}`,
                          en: `Edit ${store.name}`,
                          it: `Modifica ${store.name}`,
                          es: `Editar ${store.name}`,
                          de: `${store.name} bearbeiten`,
                        })}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteStore(store.id)}
                        className="rounded-lg border border-[#E4E4E0] bg-white p-1.5 text-[#787A74] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                        aria-label={tr(language, {
                          ru: `Удалить ${store.name}`,
                          en: `Delete ${store.name}`,
                          it: `Elimina ${store.name}`,
                          es: `Eliminar ${store.name}`,
                          de: `${store.name} löschen`,
                        })}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {store.notes && (
                    <p className="text-xs text-[#605E5C]">{store.notes}</p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAEAE6] pt-3 text-xs">
                    <div className="min-w-0 flex flex-wrap items-center gap-3">
                      {toSafeHttpUrl(store.baseUrl) && (
                        <a
                          href={toSafeHttpUrl(store.baseUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[var(--theme-accent)] hover:underline break-all"
                        >
                          <span>{store.baseUrl}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      )}
                      {store.searchTemplate && (
                        <span className="font-mono text-[11px] text-[#787A74] truncate max-w-md">
                          {store.searchTemplate}
                        </span>
                      )}
                    </div>

                    {toSafeHttpUrl(testSearchUrl) && (
                      <a
                        href={toSafeHttpUrl(testSearchUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] px-2.5 py-1 text-[11px] font-medium text-[#3F413D] hover:bg-white hover:border-[var(--theme-accent)] hover:text-[var(--theme-accent)] whitespace-nowrap shrink-0"
                      >
                        <Search className="h-3 w-3" />
                        <span>
                          {tr(language, {
                            ru: `Искать «${(testQuery.trim() || 'Ambroxan').slice(0, 18)}»`,
                            en: `Search "${(testQuery.trim() || 'Ambroxan').slice(0, 18)}"`,
                            it: `Cerca "${(testQuery.trim() || 'Ambroxan').slice(0, 18)}"`,
                            es: `Buscar "${(testQuery.trim() || 'Ambroxan').slice(0, 18)}"`,
                            de: `Suchen „${(testQuery.trim() || 'Ambroxan').slice(0, 18)}“`,
                          })}
                        </span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default SupplierStoresManager;
