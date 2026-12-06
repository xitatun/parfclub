import { CheckCircle2, Download, MonitorDown, RefreshCw, WifiOff, X } from 'lucide-react';
import { useState } from 'react';
import { tr } from '../data/i18n';
import { useOfflineReadiness, useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import type { AppLanguage } from '../types/perfume';

const PWA_TEXT: Record<
  AppLanguage,
  {
    install: string;
    modalTitle: string;
    closeWindow: string;
    iosIntro: string;
    iosStep1: string;
    iosStep2Prefix: string;
    iosStep2Bold: string;
    iosStep2Suffix: string;
    iosStep3Prefix: string;
    iosStep3Bold1: string;
    iosStep3Mid: string;
    iosStep3Bold2: string;
    desktopIntroPrefix: string;
    desktopIntroBold: string;
    desktopStep1Prefix: string;
    desktopStep1Mid: string;
    desktopStep2Prefix: string;
    desktopStep2Em: string;
    gotIt: string;
    offline: string;
    offlineBadge: string;
    offlineSectionTitle: string;
    offlineSectionDesc: string;
    statusOnline: string;
    statusOffline: string;
    swReadyLabel: (count: number) => string;
    swPendingLabel: string;
    refreshCacheBtn: string;
    checkingCacheBtn: string;
    applyUpdateBtn: string;
  }
> = {
  ru: {
    install: 'Установить',
    modalTitle: 'Установка приложения на устройство',
    closeWindow: 'Закрыть окно',
    iosIntro: 'Чтобы установить «Ателье Эссенций» на iPhone или iPad как отдельное приложение:',
    iosStep1: 'Откройте ссылку приложения в браузере Safari (вне встроенного предпросмотра).',
    iosStep2Prefix: 'Нажмите кнопку ',
    iosStep2Bold: 'Поделиться',
    iosStep2Suffix: ' в нижней панели Safari.',
    iosStep3Prefix: 'Выберите ',
    iosStep3Bold1: 'На экран «Домой»',
    iosStep3Mid: ' и нажмите ',
    iosStep3Bold2: 'Добавить',
    desktopIntroPrefix: 'Приложение поддерживает установку как самостоятельная программа (PWA) с работой офлайн на ',
    desktopIntroBold: 'Windows, macOS, Linux и Android',
    desktopStep1Prefix: 'Откройте публичную ссылку приложения в отдельной вкладке ',
    desktopStep1Mid: ' или ',
    desktopStep2Prefix: 'Нажмите на значок установки в правой части адресной строки (или меню браузера → ',
    desktopStep2Em: 'Установить приложение «Ателье Эссенций»',
    gotIt: 'Понятно',
    offline: 'Автономный режим — все проекты и изменения сохраняются локально',
    offlineBadge: 'Офлайн',
    offlineSectionTitle: 'Работа офлайн и локальный кэш (PWA)',
    offlineSectionDesc:
      'Интерфейс, калькуляторы, экспорт PDF/Excel и ваша база сохраняются в браузере и продолжают работать без интернета.',
    statusOnline: 'Подключение к сети активно',
    statusOffline: 'Вы работаете в офлайн-режиме',
    swReadyLabel: (count) =>
      count > 0
        ? `Готово к работе без интернета (в кэше: ${count})`
        : 'Готово к работе без интернета',
    swPendingLabel: 'Кэш готовится — нажмите «Обновить кэш» для проверки',
    refreshCacheBtn: 'Обновить офлайн-кэш',
    checkingCacheBtn: 'Проверка...',
    applyUpdateBtn: 'Применить обновление',
  },
  
  
  
  
};

export function PWAInstallButton({ language = 'ru' }: { language?: AppLanguage }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const t = tr(language, PWA_TEXT);

  if (isInstalled) {
    return !isOnline ? (
      <span className="inline-flex items-center gap-1 rounded bg-white/15 px-2 py-1 text-[11px] font-medium text-white whitespace-nowrap shrink-0">
        <WifiOff className="h-3 w-3" />
        <span>{t.offlineBadge}</span>
      </span>
    ) : null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E0] bg-white px-3 py-1.5 text-xs font-medium text-[#181917] transition-colors hover:bg-[#F7F7F5] whitespace-nowrap shrink-0"
      >
        <MonitorDown className="h-3.5 w-3.5 text-[var(--theme-accent)]" />
        <span>{t.install}</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181917]/40 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#E4E4E0] bg-white p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-lg font-semibold text-[#181917]">{t.modalTitle}</h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="rounded-lg p-1 text-[#575955] hover:bg-[#F1F1EE]"
                aria-label={t.closeWindow}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-2 text-sm leading-relaxed text-[#3F413D]">
                <p>{t.iosIntro}</p>
                <ol className="list-decimal pl-5 space-y-1.5">
                  <li>{t.iosStep1}</li>
                  <li>
                    {t.iosStep2Prefix}
                    <strong>{t.iosStep2Bold}</strong>
                    {t.iosStep2Suffix}
                  </li>
                  <li>
                    {t.iosStep3Prefix}
                    <strong>{t.iosStep3Bold1}</strong>
                    {t.iosStep3Mid}
                    <strong>{t.iosStep3Bold2}</strong>.
                  </li>
                </ol>
              </div>
            ) : (
              <div className="space-y-2.5 text-sm leading-relaxed text-[#3F413D]">
                <p>
                  {t.desktopIntroPrefix}
                  <strong>{t.desktopIntroBold}</strong>:
                </p>
                <ol className="list-decimal pl-5 space-y-1.5">
                  <li>
                    {t.desktopStep1Prefix}
                    <strong>Chrome</strong>
                    {t.desktopStep1Mid}
                    <strong>Edge</strong>.
                  </li>
                  <li>
                    {t.desktopStep2Prefix}
                    <em>{t.desktopStep2Em}</em>).
                  </li>
                </ol>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 border-t border-[#EAEAE6] pt-3">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="rounded-lg bg-[var(--theme-accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)]"
              >
                {t.gotIt}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineStatusCard({ language = 'ru' }: { language?: AppLanguage }) {
  const {
    isOnline,
    isOfflineReady,
    needsRefresh,
    cachedFilesCount,
    isChecking,
    refreshOfflineCache,
    applyUpdate,
  } = useOfflineReadiness();
  const t = tr(language, PWA_TEXT);

  return (
    <section className="rounded-xl border border-[#E1DFDD] bg-white p-6 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          {isOnline ? (
            <CheckCircle2 className="h-5 w-5 text-[#15803D] shrink-0 mt-0.5" />
          ) : (
            <WifiOff className="h-5 w-5 text-[#B45309] shrink-0 mt-0.5" />
          )}
          <div>
            <h2 className="text-base font-semibold text-[#181917]">{t.offlineSectionTitle}</h2>
            <p className="mt-0.5 text-xs text-[#605E5C]">{t.offlineSectionDesc}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <PWAInstallButton language={language} />
          <button
            type="button"
            onClick={() => void refreshOfflineCache()}
            disabled={isChecking || !isOnline}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E0] bg-[#FAF9F8] px-3 py-1.5 text-xs font-medium text-[#181917] hover:bg-white disabled:opacity-40 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin' : ''}`} />
            <span>{isChecking ? t.checkingCacheBtn : t.refreshCacheBtn}</span>
          </button>
          {needsRefresh && (
            <button
              type="button"
              onClick={() => void applyUpdate()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--theme-accent-hover)] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.applyUpdateBtn}</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#EDEBE9] pt-3 text-xs">
        <span className={isOnline ? 'font-medium text-[#15803D]' : 'font-medium text-[#B45309]'}>
          {isOnline ? t.statusOnline : t.statusOffline}
        </span>
        <span aria-hidden="true" className="text-[#C8C8C2]">
          ·
        </span>
        <span className="text-[#605E5C] tabular-nums">
          {isOfflineReady ? t.swReadyLabel(cachedFilesCount) : t.swPendingLabel}
        </span>
      </div>
    </section>
  );
}

export function OfflineIndicator({ language = 'ru' }: { language?: AppLanguage }) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      data-capture-ignore="true"
      className="print:hidden fixed bottom-10 left-4 z-40 flex items-center gap-2 rounded-lg border border-[#B45309]/30 bg-white px-3.5 py-2 text-xs font-medium text-[#B45309] shadow-md"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>{tr(language, PWA_TEXT).offline}</span>
    </div>
  );
}
