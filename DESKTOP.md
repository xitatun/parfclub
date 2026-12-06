# Настольная версия (Windows, Tauri)

Веб-приложение «Ателье Эссенций» упаковано в настольное приложение на **Tauri v2**.
Портативный `.exe` не требует установки и работает офлайн.

## Что изменено

- `src-tauri/` — оболочка Tauri (Rust + системный WebView2).
- `shared/storeScraping.ts` — логика поиска по магазинам, общая для веб-сервера и клиента.
- `src/utils/storeApi.ts` — в настольной версии поиск по магазинам выполняется через
  HTTP-плагин Tauri (запросы идут из Rust, без ограничений CORS).
- `src/utils/fileExport.ts` — сохранение экспортируемых файлов через системный диалог
  (в браузере продолжает работать обычное скачивание).
- Шрифты лежат в `public/fonts` и подключаются локально — интернет при запуске не нужен.

## Требования для сборки

- Node.js 20+
- Rust (stable, `x86_64-pc-windows-msvc`)
- Visual Studio Build Tools с нагрузкой «Разработка классических приложений на C++»
- WebView2 Runtime (в Windows 10/11 обычно уже установлен)

## Сборка

```powershell
npm install
npm run tauri:build:portable
```

Готовый портативный exe: `src-tauri/target/release/atelier-essences.exe`.

Если `cargo` не может скачать зависимости из crates.io из-за TLS-ошибок
(`SEC_E_DECRYPT_FAILURE`, `bad record mac`), запустите локальный прокси,
который форсирует IPv4, и повторите сборку:

```powershell
node tools/cargo-ipv4-proxy.mjs   # в отдельном окне
$env:CARGO_HTTP_PROXY = "http://127.0.0.1:8765"
npm run tauri:build:portable
```

Дополнительно можно собрать установщик NSIS:

```powershell
npm run tauri:build
```

## Данные пользователя

Проекты, формулы и настройки хранятся локально (localStorage/IndexedDB WebView2) в
папке данных приложения `com.atelier.essences` в профиле Windows. Для переноса
рабочего пространства используйте встроенные экспорт/резервные копии в JSON.

## Веб-версия

Запуск прежний: `npm run dev` (сервер Express + Vite) или `npm run build` + `npm start`.
