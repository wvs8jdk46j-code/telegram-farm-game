# Fermix — Telegram Mini App MVP

Готовый Vite/React проект фермы с отрисованными экранами и базовой игровой логикой.

## Что есть

- Splash screen
- Главный экран
- Животные
- Курятник / Коровник / Свинарник / Овчарня
- Поля
- Рынок
- Банк
- Задания
- Профиль
- Попапы и toast-уведомления
- Сохранение прогресса в localStorage
- Подготовка под Telegram Mini App через Telegram WebApp SDK

## Запуск локально

```bash
npm install
npm run dev
```

Обычно Vite откроется на:

```text
http://localhost:5173
```

## Деплой на Vercel

1. Загрузи все файлы проекта в GitHub.
2. В Vercel нажми Add New Project.
3. Выбери репозиторий.
4. Framework: Vite.
5. Build command: `npm run build`
6. Output directory: `dist`
7. Нажми Deploy.

## Важно

Сейчас изображения используются как визуальные экраны, а поверх них стоят кликабельные зоны и базовая логика. На следующем этапе можно заменить статичные цифры на полностью живой HUD и отдельные UI-ассеты.
