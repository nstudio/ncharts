## 1.1.5 (2026-11-30)

### 🚀 Features
- support for fixed viewport offsets (`viewPortOffsets`) on iOS and Android.
- support for individual circle colors (`circleColors`) in line datasets.
- support for configurable circle hole radius on both platforms.
- custom CandleStick renderers for iOS and Android with support for:
    - Fixed candle body width (`candleWidth`).
    - Rounded candle body corners (`candleCornerRadius`).
    - Vertical candle body padding (`candleVerticalPadding`).
    - Minimum candle body height (`candleMinHeight`).

## 1.1.4 (2026-11-30)

### 🩹 Fixes

- fix Android CombinedChartRenderer initialization crash caused by overriding a native method invoked during superclass construction ([#8](https://github.com/nstudio/ncharts/pull/8))
- fix custom renderer initialization order to preserve custom sub-renderers after chart data updates ([#8](https://github.com/nstudio/ncharts/pull/8))
- fix dataset configuration index alignment when optional bar dataset configurations are missing ([#8](https://github.com/nstudio/ncharts/pull/8))

### ❤️ Thank You

- @cjohn001

## 1.1.3 (2026-11-30)

### 🩹 Fixes

- Angular: the `(select)` output is typed as the `ChartSelectEvent` it emits (`event.data` holds the `ChartSelectData`), so templates type-check under Angular 22's strict templates

## 1.1.2 (2026-11-30)

### 🩹 Fixes

- fix duplicate axis value formatter initialization on Android and iOS ([#7](https://github.com/nstudio/ncharts/pull/7))
- fix Android runtime crash when using string arrays as x-axis labels ([#7](https://github.com/nstudio/ncharts/pull/7))
- fix TypeScript type safety for Android limit line color configuration ([#7](https://github.com/nstudio/ncharts/pull/7))
- Android: string-array labels on a y axis, and `resolveAxisValueFormatterAndroid` with a `string[]`, no longer crash; the labels reach `IndexAxisValueFormatter` as a Java `String[]`

### ❤️ Thank You

- @cjohn001
- Nathan Walker

## 1.1.1 (2026-11-30)

### 🩹 Fixes

- value formatter expressions (`valueFormatterTransformExpression`) are evaluated by a small arithmetic parser instead of `eval`, so apps compiled with `@nstudio/nativescript-compiler` (9.2.0-alpha.24 or later) accept the plugin ([nativescript-compiler#40](https://github.com/nstudio/nativescript-compiler/issues/40))

### 🚀 Features

- `valueFormatterTransform`: an axis or value formatter option that takes a `(y: number) => number` function, the typed alternative to `valueFormatterTransformExpression`

### 📖 Docs

- the Angular example imports `LineChartDirective`

### ❤️ Thank You

- Nathan Walker

## 1.1.0 (2026-06-07)

### 🚀 Features

- valueFormatter options ([6164d97](https://github.com/nstudio/ncharts/commit/6164d97))
- api extensions, marker support, styling improvements ([#5](https://github.com/nstudio/ncharts/pull/5))

### ❤️ Thank You

- cjohn001 @cjohn001
- Nathan Walker

## 1.0.2 (2026-02-16)

### 🚀 Features

- support valueTextColor and textColor to customize text label color ([#2](https://github.com/nstudio/ncharts/pull/2))

### ❤️ Thank You

- Nathan Walker

## 1.0.1 (2026-01-26)

### 🩹 Fixes

- **android:** radar chart crash ([da79ebf](https://github.com/nstudio/ncharts/commit/da79ebf))
- **android:** scatter chart crash ([8da9842](https://github.com/nstudio/ncharts/commit/8da9842))

### ❤️ Thank You

- Nathan Walker
- Osei Fortune @triniwiz

## 1.0.0 (2026-01-26)

### 🚀 Features

- support react, solid, svelte and vue ([0bba783](https://github.com/nstudio/ncharts/commit/0bba783))
- ncharts ([35a2bd7](https://github.com/nstudio/ncharts/commit/35a2bd7))

### ❤️ Thank You

- Nathan Walker
- Osei Fortune @triniwiz