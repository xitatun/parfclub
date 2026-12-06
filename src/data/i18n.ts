import type { AppLanguage, ThemeColorKey } from '../types/perfume';

export function tr<T>(lang: AppLanguage, dict: Record<AppLanguage, T>): T {
  return dict[lang];
}

export function detectSystemLanguage(): AppLanguage {
  return 'ru';
}

export const LANGUAGE_OPTIONS: {
  key: AppLanguage;
  title: string;
  sub: Record<AppLanguage, string>;
}[] = [
  {
    key: 'ru',
    title: 'Русский',
    sub: {
      ru: 'Основной язык мастерской',
    },
  },
];

export const THEME_COLOR_OPTIONS: {
  key: ThemeColorKey;
  labelRu: string;
  labels: Record<AppLanguage, string>;
  swatchClass: string;
  hex: string;
}[] = [
  {
    key: 'cobalt',
    labelRu: 'Классический синий (Word)',
    labels: {
      ru: 'Классический синий (Word)',
      
      
      
      
    },
    swatchClass: 'bg-[#185ABD]',
    hex: '#185ABD',
  },
  {
    key: 'emerald',
    labelRu: 'Ботанический изумрудный',
    labels: {
      ru: 'Ботанический изумрудный',
      
      
      
      
    },
    swatchClass: 'bg-[#107C41]',
    hex: '#107C41',
  },
  {
    key: 'plum',
    labelRu: 'Ирисовый сливовый',
    labels: {
      ru: 'Ирисовый сливовый',
      
      
      
      
    },
    swatchClass: 'bg-[#6B21A8]',
    hex: '#6B21A8',
  },
  {
    key: 'terracotta',
    labelRu: 'Смолистый янтарный',
    labels: {
      ru: 'Смолистый янтарный',
      
      
      
      
    },
    swatchClass: 'bg-[#B45309]',
    hex: '#B45309',
  },
  {
    key: 'slate',
    labelRu: 'Графитовый минимализм',
    labels: {
      ru: 'Графитовый минимализм',
      
      
      
      
    },
    swatchClass: 'bg-[#323130]',
    hex: '#323130',
  },
];

export const UI_TEXT: Record<
  AppLanguage,
  {
    brand: string;
    untitled: string;
    homeProjectsTitle: string;
    ingredientsTitle: string;
    budgetTitle: string;
    statisticsTitle: string;
    salesTitle: string;
    dilutionTitle: string;
    save: string;
    open: string;
    print: string;
    undo: string;
    redo: string;
    fileTab: string;
    ribbonHome: string;
    ribbonOlfactory: string;
    ribbonJournal: string;
    ribbonDilution: string;
    ribbonIngredients: string;
    ribbonBudget: string;
    ribbonStatistics: string;
    ribbonSales: string;
    ribbonView: string;
    newProject: string;
    copyProject: string;
    deleteProject: string;
    navPane: string;
    zoom: string;
    projectsCount: string;
    ingredientsCount: string;
    historyLabel: string;
    undos: string;
    redos: string;
    navTitle: string;
    navSearchPlaceholder: string;
    navSections: string;
    navAllProjects: string;
    navIngredients: string;
    navDilution: string;
    navBudget: string;
    navStatistics: string;
    navSales: string;
    navProjectsList: string;
    navNoMatches: string;
    viewCleanSheet: string;
    viewFullWidth: string;
    viewReset: string;
    viewShowNav: string;
    viewShowStatus: string;
    viewShowDescriptions: string;
    viewShowMetrics: string;
    viewShowExtraCols: string;
    viewShowUrlBar: string;
    lightMode: string;
    darkMode: string;
    toggleColorMode: string;
    quickSearchIngredients: string;
    projectHistoryPane: string;
  }
> = {
  ru: {
    brand: 'Ателье Эссенций',
    untitled: 'Без названия',
    homeProjectsTitle: 'Проекты мастерской',
    ingredientsTitle: 'База ингредиентов',
    budgetTitle: 'Смета и журнал закупок',
    statisticsTitle: 'Статистика мастерской',
    salesTitle: 'Статистика продаж',
    dilutionTitle: 'Калькулятор разбавления ингредиентов',
    save: 'Сохранить',
    open: 'Открыть',
    print: 'Печать',
    undo: 'Отменить',
    redo: 'Вернуть',
    fileTab: 'Файл',
    ribbonHome: 'Проекты',
    ribbonOlfactory: 'Ольфакторная карта',
    ribbonJournal: 'Записи и пробы',
    ribbonDilution: 'Разбавление',
    ribbonIngredients: 'Ингредиенты',
    ribbonBudget: 'Смета и закупки',
    ribbonStatistics: 'Статистика',
    ribbonSales: 'Статистика продаж',
    ribbonView: 'Вид',
    newProject: 'Новый проект',
    copyProject: 'Копия',
    deleteProject: 'Удалить',
    navPane: 'Навигация',
    zoom: 'Масштаб:',
    projectsCount: 'Проектов',
    ingredientsCount: 'Ингредиентов',
    historyLabel: 'История правок',
    undos: 'отмен',
    redos: 'возвратов',
    navTitle: 'Навигация',
    navSearchPlaceholder: 'Поиск в документе...',
    navSections: 'Разделы мастерской',
    navAllProjects: 'Все проекты',
    navIngredients: 'База ингредиентов',
    navDilution: 'Калькулятор разбавления',
    navBudget: 'Смета и закупки',
    navStatistics: 'Статистика',
    navSales: 'Статистика продаж',
    navProjectsList: 'Проекты (заголовки)',
    navNoMatches: 'Совпадений нет',
    viewCleanSheet: 'Чистый лист',
    viewFullWidth: 'Во всю ширину',
    viewReset: 'Сбросить вид',
    viewShowNav: 'Панель навигации слева',
    viewShowStatus: 'Нижняя строка состояния',
    viewShowDescriptions: 'Подзаголовки разделов',
    viewShowMetrics: 'Сводка метрик в проекте',
    viewShowExtraCols: 'Доп. колонки сырья (CAS, IFRA, полка)',
    viewShowUrlBar: 'Панель магазина и ссылки в сырье',
    lightMode: 'Светлая тема',
    darkMode: 'Тёмная тема',
    toggleColorMode: 'Переключить светлую/тёмную тему',
    quickSearchIngredients: 'Поиск ингредиентов',
    projectHistoryPane: 'История правок',
  },
  
  
  
  
};
