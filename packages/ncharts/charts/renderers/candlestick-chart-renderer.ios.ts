/**
 * Custom candle body rendering based on DGCharts.
 * Original DGCharts implementation:
 * Copyright 2015 Daniel Cohen Gindi & Philipp Jahoda
 * Licensed under Apache License 2.0
 */

import { CandleDataSetConfig } from '../../common';

export function needsCustomCandleRenderer(configs?: CandleDataSetConfig[]): boolean {
  return configs?.some((cfg) => cfg.candleWidth !== undefined || cfg.candleCornerRadius !== undefined || cfg.candleVerticalPadding !== undefined || cfg.candleMinHeight !== undefined) ?? false;
}

@NativeClass()
export class NSCandleStickChartRenderer extends CandleStickChartRenderer {
  private _configs?: CandleDataSetConfig[];

  public static createRenderer(chart: CombinedChartView | CandleStickChartView, configs?: CandleDataSetConfig[]): NSCandleStickChartRenderer {
    const renderer = NSCandleStickChartRenderer.alloc().initWithDataProviderAnimatorViewPortHandler(chart, chart.chartAnimator, chart.viewPortHandler) as NSCandleStickChartRenderer;
    renderer._configs = configs;
    return renderer;
  }

  public updateConfigs(configs?: CandleDataSetConfig[]): void {
    this._configs = configs;
  }

  public drawDataWithContext(context: any): void {
    const chart = this.dataProvider as CombinedChartView | CandleStickChartView;
    const data = chart?.candleData;
    if (data) {
      // Reset accessibility elements for native dataset rendering.
      this.accessibleChartElements = NSMutableArray.alloc().init();
      for (let i = 0; i < data.dataSets.count; i++) {
        const dataSet = data.dataSets.objectAtIndex(i) as CandleChartDataSetProtocol;
        const config = this._configs?.[i];
        if (dataSet.isVisible) {
          if (config && dataSet.showCandleBar && needsCustomCandleRenderer([config])) {
            this.drawCustomDataSet(context, chart, dataSet, config);
          } else {
            super.drawDataSetWithContextDataSet(context, dataSet);
          }
        }
      }
    }
  }

  private drawCustomDataSet(context: any, chart: CombinedChartView | CandleStickChartView, dataSet: CandleChartDataSetProtocol, config: CandleDataSetConfig): void {
    if (dataSet.entryCount > 0) {
      const transformer = chart.getTransformerForAxis(dataSet.axisDependency);
      const matrix = transformer.valueToPixelMatrix;

      const phaseX = Math.max(0, Math.min(1, chart.chartAnimator.phaseX));
      const phaseY = chart.chartAnimator.phaseY;

      // Calculate candle width in screen coordinates.
      const scaleX = Math.abs(matrix.a);
      const nativeWidth = scaleX * (1 - 2 * dataSet.barSpace);

      const candleWidth = config.candleWidth !== undefined && Number.isFinite(config.candleWidth) && config.candleWidth > 0 ? config.candleWidth : nativeWidth;

      if (scaleX > 0 && candleWidth > 0) {
        // Include candles partially overlapping the visible area.
        const halfWidth = candleWidth / (2 * scaleX);

        const lowX = chart.lowestVisibleX - halfWidth;
        const highX = chart.highestVisibleX + halfWidth;

        const minIndex = dataSet.entryIndexWithXClosestToYRounding(lowX, Number.NaN, ChartDataSetRounding.Down);

        const maxIndex = dataSet.entryIndexWithXClosestToYRounding(highX, Number.NaN, ChartDataSetRounding.Up);

        if (minIndex >= 0 && maxIndex >= minIndex && maxIndex < dataSet.entryCount) {
          // Apply horizontal animation as in DGCharts XBounds.
          const range = Math.floor((maxIndex - minIndex) * phaseX);
          const endIndex = minIndex + range;

          CGContextSaveGState(context);

          try {
            CGContextSetLineWidth(context, dataSet.shadowWidth);

            for (let i = minIndex; i <= endIndex; i++) {
              const entry = dataSet.entryForIndex(i) as CandleChartDataEntry;

              if (entry) {
                this.drawCandle(context, dataSet, entry, i, config, matrix, phaseY, candleWidth);
              }
            }
          } finally {
            CGContextRestoreGState(context);
          }
        }
      }
    }
  }
  private drawCandle(context: any, dataSet: CandleChartDataSetProtocol, entry: CandleChartDataEntry, index: number, config: CandleDataSetConfig, matrix: CGAffineTransform, phaseY: number, candleWidth: number): void {
    // Transform candle values into screen coordinates.
    const open = CGPointApplyAffineTransform(CGPointMake(entry.x, entry.open * phaseY), matrix);
    const close = CGPointApplyAffineTransform(CGPointMake(entry.x, entry.close * phaseY), matrix);
    const high = CGPointApplyAffineTransform(CGPointMake(entry.x, entry.high * phaseY), matrix);
    const low = CGPointApplyAffineTransform(CGPointMake(entry.x, entry.low * phaseY), matrix);
    // Determine vertical padding and minimum height in screen coordinates.
    const configuredPadding = config.candleVerticalPadding ?? 0;
    const padding = Number.isFinite(configuredPadding) ? Math.max(0, configuredPadding) : 0;
    const configuredMinHeight = config.candleMinHeight ?? 0;
    const minHeight = Number.isFinite(configuredMinHeight) ? Math.max(0, configuredMinHeight) : 0;
    // Calculate candle body geometry.
    const bodyTop = Math.min(open.y, close.y);
    const bodyBottom = Math.max(open.y, close.y);
    const bodyHeight = bodyBottom - bodyTop;
    const centerY = (bodyTop + bodyBottom) / 2;
    const height = Math.max(bodyHeight + 2 * padding, minHeight);
    const top = centerY - height / 2;
    const bottom = centerY + height / 2;
    const rect = CGRectMake(open.x - candleWidth / 2, top, candleWidth, height);
    const bodyExpanded = height > bodyHeight;
    // Limit corner radius to the available body dimensions.
    const configuredRadius = config.candleCornerRadius ?? 0;
    const radius = Number.isFinite(configuredRadius) ? Math.max(0, Math.min(configuredRadius, candleWidth / 2, height / 2)) : 0;
    // Determine candle color and fill style.
    const defaultColor = dataSet.colorAtIndex(index);
    let color = defaultColor;
    let filled = false;
    if (entry.open > entry.close) {
      color = dataSet.decreasingColor ?? defaultColor;
      filled = dataSet.decreasingFilled;
    } else if (entry.open < entry.close) {
      color = dataSet.increasingColor ?? defaultColor;
      filled = dataSet.increasingFilled;
    } else {
      color = dataSet.neutralColor ?? defaultColor;
      filled = height > 0;
    }
    const shadowColor = dataSet.shadowColorSameAsCandle ? color : (dataSet.shadowColor ?? defaultColor);
    // Select shadow endpoints based on values to support inverted axes.
    let highBodyPoint = entry.open >= entry.close ? open : close;
    let lowBodyPoint = entry.open <= entry.close ? open : close;
    // Keep shadows outside the expanded candle body.
    if (bodyExpanded) {
      const highAtTop = high.y <= low.y;
      highBodyPoint = CGPointMake(high.x, highAtTop ? Math.max(high.y, top) : Math.min(high.y, bottom));
      lowBodyPoint = CGPointMake(low.x, highAtTop ? Math.min(low.y, bottom) : Math.max(low.y, top));
    }
    this.drawCandleShadow(context, high, low, highBodyPoint, lowBodyPoint, shadowColor);
    this.drawCandleBody(context, rect, radius, color, filled, entry.open === entry.close && height === 0);
  }

  private drawCandleShadow(context: any, high: CGPoint, low: CGPoint, highBodyPoint: CGPoint, lowBodyPoint: CGPoint, color: UIColor): void {
    CGContextSetStrokeColorWithColor(context, color.CGColor);
    CGContextBeginPath(context);
    CGContextMoveToPoint(context, high.x, high.y);
    CGContextAddLineToPoint(context, highBodyPoint.x, highBodyPoint.y);
    CGContextMoveToPoint(context, low.x, low.y);
    CGContextAddLineToPoint(context, lowBodyPoint.x, lowBodyPoint.y);
    CGContextStrokePath(context);
  }

  private drawCandleBody(context: any, rect: CGRect, radius: number, color: UIColor, filled: boolean, neutral: boolean): void {
    if (neutral) {
      // Draw a horizontal line for identical open/close values.
      CGContextSetStrokeColorWithColor(context, color.CGColor);
      CGContextBeginPath(context);
      CGContextMoveToPoint(context, rect.origin.x, rect.origin.y);
      CGContextAddLineToPoint(context, rect.origin.x + rect.size.width, rect.origin.y);
      CGContextStrokePath(context);
    } else if (radius > 0) {
      // Draw a rounded candle body.
      const path = UIBezierPath.bezierPathWithRoundedRectCornerRadius(rect, radius);
      CGContextBeginPath(context);
      CGContextAddPath(context, path.CGPath);
      if (filled) {
        CGContextSetFillColorWithColor(context, color.CGColor);
        CGContextFillPath(context);
      } else {
        CGContextSetStrokeColorWithColor(context, color.CGColor);
        CGContextStrokePath(context);
      }
    } else {
      // Draw a standard rectangular candle body.
      if (filled) {
        CGContextSetFillColorWithColor(context, color.CGColor);
        CGContextFillRect(context, rect);
      } else {
        CGContextSetStrokeColorWithColor(context, color.CGColor);
        CGContextStrokeRect(context, rect);
      }
    }
  }
}
