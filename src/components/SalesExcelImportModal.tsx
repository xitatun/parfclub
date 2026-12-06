import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  FileDown,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getSaleChannelLabel } from '../data/constants';
import { tr } from '../data/i18n';
import type { AppCurrency, AppLanguage, PerfumeProject, SaleRecord } from '../types/perfume';
import { formatCurrencyRub } from '../utils/calculations';
import {
  downloadSalesTemplateExcel,
  parseSalesExcelFile,
  type SalesImportParseResult,
} from '../utils/salesExcel';

interface SalesExcelImportModalProps {
  open: boolean;
  onClose: () => void;
  projects: PerfumeProject[];
  language: AppLanguage;
  currency: AppCurrency;
  existingSalesCount: number;
  onImportSales: (records: SaleRecord[], mode: 'append' | 'replace') => void;
}

export function SalesExcelImportModal({
  open,
  onClose,
  projects,
  language,
  currency,
  existingSalesCount,
  onImportSales,
}: SalesExcelImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<'import' | 'guide'>('guide');
  const [dragOver, setDragOver] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<SalesImportParseResult | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [isParsing, setIsParsing] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const handleFile = async (file: File) => {
    setIsParsing(true);
    setParseError(null);
    setSelectedFileName(file.name);
    try {
      const result = await parseSalesExcelFile(file, projects, language);
      setParseResult(result);
      setActiveTab('import');
    } catch (err) {
      setParseResult(null);
      setParseError(
        err instanceof Error
          ? err.message
          : tr(language, {
              ru: 'Не удалось прочитать таблицу. Проверьте формат файла (.xlsx, .xls, .csv).',
              
              
              
              
            })
      );
      setActiveTab('import');
    } finally {
      setIsParsing(false);
    }
  };

  const handleConfirmImport = () => {
    if (!parseResult || parseResult.records.length === 0) return;
    onImportSales(parseResult.records, importMode);
    setParseResult(null);
    setSelectedFileName(null);
    setParseError(null);
    onClose();
  };

  const totalParsedRevenue = parseResult
    ? parseResult.records.reduce((s, r) => s + r.totalRevenue, 0)
    : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={tr(language, {
        ru: 'Импорт продаж из Excel и инструкция',
        
        
        
        
      })}
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#D2D0CE] bg-white shadow-xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E1DFDD] bg-[#FAF9F8] px-5 py-4">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#107C41]">
              <FileSpreadsheet className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#181917]">
                {tr(language, {
                  ru: 'Импорт продаж из Excel и инструкция по подготовке таблицы',
                  
                  
                  
                  
                })}
              </h2>
              <p className="mt-0.5 text-xs text-[#605E5C]">
                {tr(language, {
                  ru: 'Загрузите личную таблицу (.xlsx, .xls, .csv) или скачайте готовый шаблон с примером заполнения.',
                  
                  
                  
                  
                })}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#605E5C] hover:bg-[#EDEBE9] hover:text-[#181917]"
            aria-label={tr(language, {
              ru: 'Закрыть',
              
              
              
              
            })}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-navigation + Quick Template Download */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E1DFDD] px-5 py-2.5 bg-white">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === 'guide'
                  ? 'bg-[var(--theme-accent)] text-white'
                  : 'text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>
                {tr(language, {
                  ru: 'Инструкция по таблице',
                  
                  
                  
                  
                })}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('import')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === 'import'
                  ? 'bg-[var(--theme-accent)] text-white'
                  : 'text-[#605E5C] hover:bg-[#F3F2F1] hover:text-[#181917]'
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>
                {tr(language, {
                  ru: 'Загрузка и предпросмотр',
                  
                  
                  
                  
                })}
                {parseResult && parseResult.records.length > 0
                  ? ` (${parseResult.records.length})`
                  : ''}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => downloadSalesTemplateExcel(projects, language, currency)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#107C41]/30 bg-[#ECFDF5] px-3 py-1.5 text-xs font-medium text-[#15803D] hover:bg-[#D1FAE5] transition-colors"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>
              {tr(language, {
                ru: 'Скачать шаблон (.xlsx)',
                
                
                
                
              })}
            </span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {activeTab === 'guide' && (
            <>
              {/* Key Rules */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3.5 space-y-1">
                  <div className="text-xs font-semibold text-[#181917]">
                    {tr(language, {
                      ru: '1. Структура и форматы файла',
                      
                      
                      
                      
                    })}
                  </div>
                  <p className="text-xs leading-relaxed text-[#605E5C]">
                    {tr(language, {
                      ru: 'Названия столбцов должны быть в первой строке первого листа. Поддерживаются .xlsx, .xls и .csv (UTF-8). Лишние ваши столбцы не мешают импорту.',
                      
                      
                      
                      
                    })}
                  </p>
                </div>

                <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3.5 space-y-1">
                  <div className="text-xs font-semibold text-[#181917]">
                    {tr(language, {
                      ru: '2. Авторасчёт выручки и себестоимости',
                      
                      
                      
                      
                    })}
                  </div>
                  <p className="text-xs leading-relaxed text-[#605E5C]">
                    {tr(language, {
                      ru: 'Можно заполнить только «Цена за шт.» или только «Выручка» — второе посчитается само. Если указать «Код проекта» и оставить себестоимость пустой, программа возьмёт её из формулы.',
                      
                      
                      
                      
                    })}
                  </p>
                </div>
              </div>

              {/* Column Reference Table */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#605E5C]">
                  {tr(language, {
                    ru: 'Поддерживаемые столбцы вашей таблицы',
                    
                    
                    
                    
                  })}
                </h3>
                <div className="overflow-x-auto rounded-lg border border-[#E1DFDD]">
                  <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E1DFDD] bg-[#FAF9F8] text-[11px] font-semibold text-[#605E5C]">
                        <th className="py-2 px-3">
                          {tr(language, {
                            ru: 'Название столбца',
                            
                            
                            
                            
                          })}
                        </th>
                        <th className="py-2 px-3">
                          {tr(language, {
                            ru: 'Обязательность',
                            
                            
                            
                            
                          })}
                        </th>
                        <th className="py-2 px-3">
                          {tr(language, {
                            ru: 'Пример',
                            
                            
                            
                            
                          })}
                        </th>
                        <th className="py-2 px-3">
                          {tr(language, {
                            ru: 'Как обрабатывается',
                            
                            
                            
                            
                          })}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDEBE9] text-[#181917]">
                      <tr>
                        <td className="py-2 px-3 font-medium">
                          {tr(language, {
                            ru: 'Аромат / Позиция / Товар',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 font-medium text-[var(--theme-accent)]">
                          {tr(language, {
                            ru: 'Обязательно*',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-[#605E5C]">
                          {tr(language, {
                            ru: 'Утренний кедр EDP 30 мл',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 text-[#605E5C]">
                          {tr(language, {
                            ru: '*Если пусто, подставится название проекта по Коду',
                            
                            
                            
                            
                          })}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-medium">
                          {tr(language, {
                            ru: 'Цена за шт. / Выручка',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 font-medium text-[var(--theme-accent)]">
                          {tr(language, {
                            ru: 'Хотя бы одно',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-[#605E5C]">
                          4500 / 9000
                        </td>
                        <td className="py-2 px-3 text-[#605E5C]">
                          {tr(language, {
                            ru: 'Пробелы, запятые и значки валют (₽, $, €) очищаются автоматически',
                            
                            
                            
                            
                          })}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-medium">
                          {tr(language, {
                            ru: 'Дата',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 text-[#605E5C]">
                          {tr(language, {
                            ru: 'Желательно',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-[#605E5C]">
                          12.11.2026 / 2026-11-12
                        </td>
                        <td className="py-2 px-3 text-[#605E5C]">
                          {tr(language, {
                            ru: 'Понимает даты Excel, ДД.ММ.ГГГГ и ГГГГ-ММ-ДД',
                            
                            
                            
                            
                          })}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-medium">
                          {tr(language, {
                            ru: 'Код проекта',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 text-[#605E5C]">
                          {tr(language, {
                            ru: 'Необязательно',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-[#605E5C]">
                          {projects[0]?.code || 'AE-01'}
                        </td>
                        <td className="py-2 px-3 text-[#605E5C]">
                          {tr(language, {
                            ru: 'Связывает продажу с проектом и считает себестоимость',
                            
                            
                            
                            
                          })}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-medium">
                          {tr(language, {
                            ru: 'Объём (мл) / Кол-во (шт)',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 text-[#605E5C]">
                          {tr(language, {
                            ru: 'Необязательно',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-[#605E5C]">30 / 2</td>
                        <td className="py-2 px-3 text-[#605E5C]">
                          {tr(language, {
                            ru: 'По умолчанию: 30 мл (или объём проекта) и 1 шт.',
                            
                            
                            
                            
                          })}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-medium">
                          {tr(language, {
                            ru: 'Канал продаж',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 text-[#605E5C]">
                          {tr(language, {
                            ru: 'Необязательно',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 text-[11px] text-[#605E5C]">
                          {tr(language, {
                            ru: 'Прямой, Бутик, Ozon/WB, Ярмарка, Подарок',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 text-[#605E5C]">
                          {tr(language, {
                            ru: 'Распознаётся по ключевым словам (Ozon, WB, шоурум, ярмарка, промо)',
                            
                            
                            
                            
                          })}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-medium">
                          {tr(language, {
                            ru: 'Себест. / Клиент / Комментарий',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 text-[#605E5C]">
                          {tr(language, {
                            ru: 'Необязательно',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 text-[11px] text-[#605E5C]">
                          {tr(language, {
                            ru: '950 / Заказ №104',
                            
                            
                            
                            
                          })}
                        </td>
                        <td className="py-2 px-3 text-[#605E5C]">
                          {tr(language, {
                            ru: 'Ручная себестоимость за 1 шт. перекрывает авторасчёт по проекту',
                            
                            
                            
                            
                          })}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Studio Project Codes Cheat Sheet */}
              {projects.length > 0 && (
                <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-[#181917]">
                    {tr(language, {
                      ru: 'Коды ваших текущих проектов (для столбца «Код проекта»)',
                      
                      
                      
                      
                    })}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {projects.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between gap-2 rounded border border-[#E1DFDD] bg-white px-3 py-1.5 text-xs"
                      >
                        <span className="truncate text-[#181917]">{p.title}</span>
                        <span className="font-mono font-semibold text-[var(--theme-accent)] shrink-0">
                          {p.code}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveTab('import')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>
                    {tr(language, {
                      ru: 'Перейти к загрузке файла',
                      
                      
                      
                      
                    })}
                  </span>
                </button>
              </div>
            </>
          )}

          {activeTab === 'import' && (
            <>
              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleFile(file);
                }}
                className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
                  dragOver
                    ? 'border-[var(--theme-accent)] bg-[var(--theme-accent-soft)]'
                    : 'border-[#D2D0CE] bg-[#FAF9F8]'
                }`}
              >
                <FileSpreadsheet className="mx-auto h-8 w-8 text-[#107C41]" />
                <div className="mt-2 text-sm font-semibold text-[#181917]">
                  {isParsing
                    ? tr(language, {
                        ru: 'Чтение таблицы...',
                        
                        
                        
                        
                      })
                    : selectedFileName
                      ? selectedFileName
                      : tr(language, {
                          ru: 'Перетащите файл Excel или CSV сюда',
                          
                          
                          
                          
                        })}
                </div>
                <p className="mt-1 text-xs text-[#605E5C]">
                  {tr(language, {
                    ru: 'Поддерживаются таблицы .xlsx, .xls и .csv, подготовленные по инструкции.',
                    
                    
                    
                    
                  })}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>
                      {tr(language, {
                        ru: 'Выбрать файл',
                        
                        
                        
                        
                      })}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('guide')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E1DFDD] bg-white px-3.5 py-2 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1]"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[#605E5C]" />
                    <span>
                      {tr(language, {
                        ru: 'Открыть инструкцию',
                        
                        
                        
                        
                      })}
                    </span>
                  </button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleFile(file);
                      e.target.value = '';
                    }
                  }}
                />
              </div>

              {parseError && (
                <div className="flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs text-[#B91C1C]">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{parseError}</span>
                </div>
              )}

              {parseResult && (
                <div className="space-y-4">
                  {/* Summary Strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3">
                      <div className="text-[11px] text-[#605E5C]">
                        {tr(language, {
                          ru: 'Готово к импорту',
                          
                          
                          
                          
                        })}
                      </div>
                      <div className="mt-0.5 font-mono text-lg font-bold text-[#15803D] tabular-nums">
                        {parseResult.records.length}{' '}
                        {tr(language, {
                          ru: 'записей',
                          
                          
                          
                          
                        })}
                      </div>
                      <div className="text-[11px] text-[#797775]">
                        {tr(language, {
                          ru: 'Лист',
                          
                          
                          
                          
                        })}
                        : {parseResult.sheetName}
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3">
                      <div className="text-[11px] text-[#605E5C]">
                        {tr(language, {
                          ru: 'Сумма выручки',
                          
                          
                          
                          
                        })}
                      </div>
                      <div className="mt-0.5 font-mono text-lg font-bold text-[#181917] tabular-nums">
                        {formatCurrencyRub(totalParsedRevenue, language, currency)}
                      </div>
                      <div className="text-[11px] text-[#797775] tabular-nums">
                        {tr(language, {
                          ru: 'Связано с проектами',
                          
                          
                          
                          
                        })}
                        : {parseResult.matchedProjectCount}
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#E1DFDD] bg-[#FAF9F8] p-3">
                      <div className="text-[11px] text-[#605E5C]">
                        {tr(language, {
                          ru: 'Пропущено строк',
                          
                          
                          
                          
                        })}
                      </div>
                      <div
                        className={`mt-0.5 font-mono text-lg font-bold tabular-nums ${
                          parseResult.skippedRows.length > 0 ? 'text-[#B45309]' : 'text-[#181917]'
                        }`}
                      >
                        {parseResult.skippedRows.length}
                      </div>
                      <div className="text-[11px] text-[#797775]">
                        {parseResult.skippedRows.length === 0
                          ? tr(language, {
                              ru: 'Все строки распознаны',
                              
                              
                              
                              
                            })
                          : tr(language, {
                              ru: 'Причины указаны ниже',
                              
                              
                              
                              
                            })}
                      </div>
                    </div>
                  </div>

                  {/* Import Mode */}
                  <div className="rounded-lg border border-[#E1DFDD] bg-white p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <span className="text-xs font-semibold text-[#181917]">
                      {tr(language, {
                        ru: 'Режим импорта:',
                        
                        
                        
                        
                      })}
                    </span>
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <label className="inline-flex items-center gap-2 cursor-pointer text-[#181917]">
                        <input
                          type="radio"
                          name="sales-import-mode"
                          checked={importMode === 'append'}
                          onChange={() => setImportMode('append')}
                          className="accent-[var(--theme-accent)]"
                        />
                        <span>
                          {tr(language, {
                            ru: `Добавить к текущим (${existingSalesCount})`,
                            
                            
                            
                            
                          })}
                        </span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer text-[#181917]">
                        <input
                          type="radio"
                          name="sales-import-mode"
                          checked={importMode === 'replace'}
                          onChange={() => setImportMode('replace')}
                          className="accent-[var(--theme-accent)]"
                        />
                        <span>
                          {tr(language, {
                            ru: 'Заменить текущий журнал',
                            
                            
                            
                            
                          })}
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Skipped Warnings */}
                  {parseResult.skippedRows.length > 0 && (
                    <div className="rounded-lg border border-[#FCD34D] bg-[#FFFBEB] p-3.5 text-xs text-[#92400E] space-y-1">
                      <div className="font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>
                          {tr(language, {
                            ru: 'Некоторые строки не были импортированы:',
                            
                            
                            
                            
                          })}
                        </span>
                      </div>
                      <ul className="list-disc pl-5 space-y-0.5">
                        {parseResult.skippedRows.slice(0, 6).map((sk) => (
                          <li key={sk.rowNumber}>
                            {tr(language, {
                              ru: `Строка ${sk.rowNumber}`,
                              
                              
                              
                              
                            })}
                            : {sk.reason}
                          </li>
                        ))}
                        {parseResult.skippedRows.length > 6 && (
                          <li>
                            {tr(language, {
                              ru: `...и ещё ${parseResult.skippedRows.length - 6}`,
                              
                              
                              
                              
                            })}
                          </li>
                        )}
                      </ul>
                    </div>
                  )}

                  {/* Preview Table */}
                  {parseResult.records.length > 0 && (
                    <div className="overflow-x-auto rounded-lg border border-[#E1DFDD]">
                      <table className="w-full min-w-[620px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#E1DFDD] bg-[#FAF9F8] text-[11px] font-semibold text-[#605E5C]">
                            <th className="py-2 px-3">
                              {tr(language, {
                                ru: 'Дата',
                                
                                
                                
                                
                              })}
                            </th>
                            <th className="py-2 px-3">
                              {tr(language, {
                                ru: 'Аромат',
                                
                                
                                
                                
                              })}
                            </th>
                            <th className="py-2 px-3">
                              {tr(language, {
                                ru: 'Канал',
                                
                                
                                
                                
                              })}
                            </th>
                            <th className="py-2 px-3 text-right">
                              {tr(language, {
                                ru: 'Объём',
                                
                                
                                
                                
                              })}
                            </th>
                            <th className="py-2 px-3 text-right">
                              {tr(language, {
                                ru: 'Кол-во',
                                
                                
                                
                                
                              })}
                            </th>
                            <th className="py-2 px-3 text-right">
                              {tr(language, {
                                ru: 'Выручка',
                                
                                
                                
                                
                              })}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EDEBE9]">
                          {parseResult.records.slice(0, 8).map((rec) => (
                            <tr key={rec.id} className="hover:bg-[#FAF9F8]">
                              <td className="py-2 px-3 font-mono tabular-nums text-[#605E5C]">
                                {rec.date}
                              </td>
                              <td className="py-2 px-3 font-medium text-[#181917]">
                                {rec.fragranceName}
                              </td>
                              <td className="py-2 px-3 text-[#605E5C]">
                                {getSaleChannelLabel(rec.channel, language)}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums text-[#605E5C]">
                                {rec.bottleMl}{' '}
                                {tr(language, {
                                  ru: 'мл',
                                  
                                  
                                  
                                  
                                })}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums text-[#181917]">
                                {rec.quantity}{' '}
                                {tr(language, {
                                  ru: 'шт',
                                  
                                  
                                  
                                  
                                })}
                              </td>
                              <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums text-[#181917]">
                                {formatCurrencyRub(rec.totalRevenue, language, currency)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {parseResult.records.length > 8 && (
                        <div className="border-t border-[#EDEBE9] bg-[#FAF9F8] px-3 py-2 text-[11px] text-[#605E5C]">
                          {tr(language, {
                            ru: `Показаны первые 8 из ${parseResult.records.length} записей`,
                            
                            
                            
                            
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E1DFDD] bg-[#FAF9F8] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E1DFDD] bg-white px-4 py-2 text-xs font-medium text-[#181917] hover:bg-[#F3F2F1]"
          >
            {tr(language, {
              ru: 'Закрыть',
              
              
              
              
            })}
          </button>

          {parseResult && parseResult.records.length > 0 && (
            <button
              type="button"
              onClick={handleConfirmImport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>
                {tr(language, {
                  ru: `Импортировать продажи (${parseResult.records.length})`,
                  
                  
                  
                  
                })}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
