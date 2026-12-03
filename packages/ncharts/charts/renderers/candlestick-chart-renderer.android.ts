/**
 * Custom candle body rendering based on MPAndroidChart.
 * Original MPAndroidChart implementation by Philipp Jahoda.
 * Licensed under Apache License 2.0.
 */

import { Utils } from '@nativescript/core';
import { CandleDataSetConfig } from '../../common';

export function needsCustomCandleRenderer(configs?: CandleDataSetConfig[]): boolean {
  return configs?.some((cfg) => cfg.candleWidth !== undefined || cfg.candleCornerRadius !== undefined || cfg.candleVerticalPadding !== undefined || cfg.candleMinHeight !== undefined) ?? false;
}

@NativeClass()
export class NSCandleStickChartRenderer extends com.github.mikephil.charting.renderer.CandleStickChartRenderer {
  private _chart: any;
  private _configs?: CandleDataSetConfig[];
  private readonly _paint = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
  private readonly _scaleBuffer = Array.create('float', 2);
  private readonly _pointsBuffer = Array.create('float', 8);

  constructor(chart: any, animator: any, viewPortHandler: any, configs?: CandleDataSetConfig[]) {
    super(chart, animator, viewPortHandler);
    this._chart = chart;
    this._configs = configs;
  }

  public updateConfigs(configs?: CandleDataSetConfig[]): void {
    this._configs = configs;
  }

  public drawData(canvas: android.graphics.Canvas): void {
    const data = this._chart?.getCandleData();
    if (data) {
      const dataSets = data.getDataSets();
      for (let i = 0; i < dataSets.size(); i++) {
        const dataSet = dataSets.get(i) as com.github.mikephil.charting.interfaces.datasets.ICandleDataSet;
        const config = this._configs?.[i];
        // Skip empty datasets to avoid the native MPAndroidChart crash.
        if (dataSet.isVisible() && dataSet.getEntryCount() > 0) {
          if (config && dataSet.getShowCandleBar() && needsCustomCandleRenderer([config])) {
            this.drawCustomDataSet(canvas, dataSet, config);
          } else {
            super.drawDataSet(canvas, dataSet);
          }
        }
      }
    }
  }

  private drawCustomDataSet(canvas: android.graphics.Canvas, dataSet: com.github.mikephil.charting.interfaces.datasets.ICandleDataSet, config: CandleDataSetConfig): void {
    if (dataSet.getEntryCount() > 0) {
      const transformer = this._chart.getTransformer(dataSet.getAxisDependency()) as com.github.mikephil.charting.utils.Transformer;
      const phaseX = Math.max(0, Math.min(1, this.mAnimator.getPhaseX()));
      const phaseY = this.mAnimator.getPhaseY();

      // Calculate candle width in screen coordinates.
      this._scaleBuffer[0] = 1;
      this._scaleBuffer[1] = 0;
      transformer.getValueToPixelMatrix().mapVectors(this._scaleBuffer);

      const scaleX = Math.abs(this._scaleBuffer[0]);
      const nativeWidth = scaleX * (1 - 2 * dataSet.getBarSpace());
      const candleWidth = config.candleWidth !== undefined && Number.isFinite(config.candleWidth) && config.candleWidth > 0 ? Utils.layout.toDevicePixels(config.candleWidth) : nativeWidth;

      if (scaleX > 0 && candleWidth > 0) {
        // Include candles partially overlapping the visible area.
        const halfWidth = candleWidth / (2 * scaleX);
        const lowX = this._chart.getLowestVisibleX() - halfWidth;
        const highX = this._chart.getHighestVisibleX() + halfWidth;

        const minIndex = dataSet.getEntryIndex(lowX, Number.NaN, com.github.mikephil.charting.data.DataSet.Rounding.DOWN);
        const maxIndex = dataSet.getEntryIndex(highX, Number.NaN, com.github.mikephil.charting.data.DataSet.Rounding.UP);

        if (minIndex >= 0 && maxIndex >= minIndex && maxIndex < dataSet.getEntryCount()) {
          // Apply horizontal animation as in MPAndroidChart XBounds.
          const range = Math.floor((maxIndex - minIndex) * phaseX);
          const endIndex = minIndex + range;

          this._paint.setStrokeWidth(dataSet.getShadowWidth());

          for (let i = minIndex; i <= endIndex; i++) {
            const entry = dataSet.getEntryForIndex(i) as com.github.mikephil.charting.data.CandleEntry;
            if (entry) {
              this.drawCandle(canvas, dataSet, entry, i, config, transformer, phaseY, candleWidth);
            }
          }
        }
      }
    }
  }

  private drawCandle(canvas: android.graphics.Canvas, dataSet: com.github.mikephil.charting.interfaces.datasets.ICandleDataSet, entry: com.github.mikephil.charting.data.CandleEntry, index: number, config: CandleDataSetConfig, transformer: com.github.mikephil.charting.utils.Transformer, phaseY: number, candleWidth: number): void {
    const x = entry.getX();
    const open = entry.getOpen();
    const close = entry.getClose();
    const high = entry.getHigh();
    const low = entry.getLow();

    // Transform candle values into screen coordinates.
    const points = this._pointsBuffer;
    points[0] = x;
    points[1] = open * phaseY;
    points[2] = x;
    points[3] = close * phaseY;
    points[4] = x;
    points[5] = high * phaseY;
    points[6] = x;
    points[7] = low * phaseY;
    transformer.pointValuesToPixel(points);

    const centerX = points[0];
    const openY = points[1];
    const closeY = points[3];
    const highY = points[5];
    const lowY = points[7];

    // Determine vertical padding and minimum height in screen coordinates.
    const configuredPadding = config.candleVerticalPadding ?? 0;
    const padding = Number.isFinite(configuredPadding) ? Utils.layout.toDevicePixels(Math.max(0, configuredPadding)) : 0;
    const configuredMinHeight = config.candleMinHeight ?? 0;
    const minHeight = Number.isFinite(configuredMinHeight) ? Utils.layout.toDevicePixels(Math.max(0, configuredMinHeight)) : 0;

    // Calculate candle body geometry.
    const bodyTop = Math.min(openY, closeY);
    const bodyBottom = Math.max(openY, closeY);
    const bodyHeight = bodyBottom - bodyTop;
    const centerY = (bodyTop + bodyBottom) / 2;
    const height = Math.max(bodyHeight + 2 * padding, minHeight);
    const top = centerY - height / 2;
    const bottom = centerY + height / 2;
    const left = centerX - candleWidth / 2;
    const right = centerX + candleWidth / 2;
    const bodyExpanded = height > bodyHeight;

    // Limit corner radius to the available body dimensions.
    const configuredRadius = config.candleCornerRadius ?? 0;
    const radius = Number.isFinite(configuredRadius) ? Math.max(0, Math.min(Utils.layout.toDevicePixels(configuredRadius), candleWidth / 2, height / 2)) : 0;

    // Determine candle color and paint style.
    const defaultColor = dataSet.getColor(index);
    let color = defaultColor;
    let style = android.graphics.Paint.Style.FILL;

    if (open > close) {
      color = this.resolveColor(dataSet.getDecreasingColor(), defaultColor);
      style = dataSet.getDecreasingPaintStyle();
    } else if (open < close) {
      color = this.resolveColor(dataSet.getIncreasingColor(), defaultColor);
      style = dataSet.getIncreasingPaintStyle();
    } else {
      color = this.resolveColor(dataSet.getNeutralColor(), defaultColor);
      style = height > 0 ? android.graphics.Paint.Style.FILL : android.graphics.Paint.Style.STROKE;
    }

    const shadowColor = dataSet.getShadowColorSameAsCandle() ? color : this.resolveColor(dataSet.getShadowColor(), defaultColor);

    // Select shadow endpoints based on values to support inverted axes.
    let highBodyY = open >= close ? openY : closeY;
    let lowBodyY = open <= close ? openY : closeY;

    // Keep shadows outside the expanded candle body.
    if (bodyExpanded) {
      const highAtTop = highY <= lowY;
      highBodyY = highAtTop ? Math.max(highY, top) : Math.min(highY, bottom);
      lowBodyY = highAtTop ? Math.min(lowY, bottom) : Math.max(lowY, top);
    }

    this.drawCandleShadow(canvas, centerX, highY, lowY, highBodyY, lowBodyY, shadowColor);
    this.drawCandleBody(canvas, left, top, right, bottom, radius, color, style, open === close && height === 0);
  }

  private resolveColor(color: number, defaultColor: number): number {
    const colorTemplate = com.github.mikephil.charting.utils.ColorTemplate;
    return color === colorTemplate.COLOR_NONE || color === colorTemplate.COLOR_SKIP ? defaultColor : color;
  }

  private drawCandleShadow(canvas: android.graphics.Canvas, x: number, highY: number, lowY: number, highBodyY: number, lowBodyY: number, color: number): void {
    this._paint.setColor(color);
    this._paint.setStyle(android.graphics.Paint.Style.STROKE);
    canvas.drawLine(x, highY, x, highBodyY, this._paint);
    canvas.drawLine(x, lowY, x, lowBodyY, this._paint);
  }

  private drawCandleBody(canvas: android.graphics.Canvas, left: number, top: number, right: number, bottom: number, radius: number, color: number, style: android.graphics.Paint.Style, neutral: boolean): void {
    this._paint.setColor(color);
    if (neutral) {
      // Draw a horizontal line for identical open/close values.
      this._paint.setStyle(android.graphics.Paint.Style.STROKE);
      canvas.drawLine(left, top, right, top, this._paint);
    } else {
      this._paint.setStyle(style);
      if (radius > 0) {
        // Draw a rounded candle body.
        canvas.drawRoundRect(left, top, right, bottom, radius, radius, this._paint);
      } else {
        // Draw a standard rectangular candle body.
        canvas.drawRect(left, top, right, bottom, this._paint);
      }
    }
  }
}
