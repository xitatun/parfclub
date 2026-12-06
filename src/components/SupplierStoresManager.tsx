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
              
              
              
              
            })}
          </h1>
          <p className="mt-1 text-sm text-[#605E5C]">
            {tr(language, {
              ru: 'Управляйте витринами поставщиков (включая продавцов на Ozon), шаблонами поиска и источником автоссылок.',
              
              
              
              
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
                  
                  
                  
                  
                })}
              </div>
              <p className="mt-0.5 text-xs text-[#605E5C]">
                {tr(language, {
                  ru: 'Использует магазин с отметкой «Основной» ниже для быстрого подбора ссылки.',
                  
                  
                  
                  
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
                      
                      
                      
                      
                    })
                  : tr(language, {
                      ru: 'Выключено',
                      
                      
                      
                      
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
                
                
                
                
              })}
            </h2>
          </div>

          <div>
            <label htmlFor="sup-new-name" className="block text-xs font-medium text-[#575955] mb-1">
              {tr(language, {
                ru: 'Название магазина',
                
                
                
                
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
                
                
                
                
              })}
              className="w-full rounded-lg border border-[#E4E4E0] bg-[#FAFBF9] px-3 py-2 text-sm text-[#181917] focus:border-[var(--theme-accent)] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="sup-new-url" className="block text-xs font-medium text-[#575955] mb-1">
              {tr(language, {
                ru: 'Ссылка на витрину / продавца',
                
                
                
                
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
                
                
                
                
              })}
            </p>
          </div>

          <div>
            <label htmlFor="sup-new-notes" className="block text-xs font-medium text-[#575955] mb-1">
              {tr(language, {
                ru: 'Примечание (ассортимент, доставка)',
                
                
                
                
              })}
            </label>
            <input
              id="sup-new-notes"
              type="text"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder={tr(language, {
                ru: 'Напр.: отдушки, флаконы, доставка 2 дня',
                
                
                
                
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
                                
                                
                                
                                
                              })
                            : tr(language, {
                                ru: 'Отключён',
                                
                                
                                
                                
                              })}
                        </span>
                        {store.isDefault && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#181917]">
                              {tr(language, {
                                ru: 'Основной для автоссылок',
                                
                                
                                
                                
                              })}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>
                          {tr(language, {
                            ru: `Материалов: ${ingCount}`,
                            
                            
                            
                            
                          })}
                        </span>
                        {purCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              {tr(language, {
                                ru: `Закупок: ${purCount}`,
                                
                                
                                
                                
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
                              
                              
                              
                              
                            })
                          : tr(language, {
                              ru: 'Включить',
                              
                              
                              
                              
                            })}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStartEdit(store)}
                        className="rounded-lg border border-[#E4E4E0] bg-white p-1.5 text-[#787A74] hover:bg-[#FAFBF9] hover:text-[#181917]"
                        aria-label={tr(language, {
                          ru: `Редактировать ${store.name}`,
                          
                          
                          
                          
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
