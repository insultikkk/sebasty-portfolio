# SEBASTY

Сайт-портфолио Алишера Рахматова. В проекте сохранены текст и портреты из макета Canva. За анимации отвечают компоненты React Bits Target Cursor, Glow Cursor, Split Text, Scroll Reveal и Staggered Menu.

[Открыть сайт](https://insultikkk.github.io/sebasty-portfolio/)

## Сборка

Требуется Node.js 22 или новее.

```sh
npm ci
npm run build
```

GitHub Pages публикует папку `/docs` из ветки `main`. Веб-сборка загружает портреты в WebP по размеру экрана, а анимации подгружаются отдельно. Автономный файл `dist/SEBASTY.html` можно открыть напрямую в браузере.

- `src/App.jsx` — разделы, текст и настройки анимаций.
- `src/style.css` — оформление и адаптивная сетка.
- `src/assets/` — портреты.
- `src/bits/` — компоненты React Bits, использованные на сайте. Условия их использования указаны в `REACT-BITS-LICENSE.txt`.
