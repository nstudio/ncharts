import { BarDataSetConfig, CandleDataSetConfig, PlotBandConfig } from '../../common';
import { NSBarChartRenderer } from './bar-chart-renderer.android';
import { PlotBandDrawer } from './plotband-drawer.android';
import { NSCandleStickChartRenderer, needsCustomCandleRenderer } from './candlestick-chart-renderer.android';

// ATTENTION: on Android do not updateBarConfigs on existing renderer but recreate it.
// calling createRenderes on already active chart will crash
@NativeClass()
export class NSCombinedChartRenderer extends com.github.mikephil.charting.renderer.CombinedChartRenderer {
  private _configs?: BarDataSetConfig[];
  private _candleConfigs?: CandleDataSetConfig[];
  private _plotBandDrawer: PlotBandDrawer;
  private _prevRenderer: any;
  private _chart: any;

  constructor(chart: any, animator: any, viewPortHandler: any, configs?: BarDataSetConfig[], plotBands?: PlotBandConfig[], candleConfigs?: CandleDataSetConfig[]) {
    super(chart, animator, viewPortHandler);
    this._chart = chart;
    this._configs = configs;
    this._candleConfigs = candleConfigs;
    this._plotBandDrawer = new PlotBandDrawer(chart, plotBands);
    this.createCustomRenderers();
  }

  static create(chartView: any, configs?: BarDataSetConfig[], plotBands?: PlotBandConfig[], candleConfigs?: CandleDataSetConfig[]): NSCombinedChartRenderer {
    const chart = chartView?.android ?? chartView?.nativeView?.android ?? chartView;

    const context = chart.getContext() as android.content.Context;
    com.github.mikephil.charting.utils.Utils.init(context);

    const r = new NSCombinedChartRenderer(chart, chart.getAnimator(), chart.getViewPortHandler(), configs, plotBands, candleConfigs);

    r._prevRenderer = chart.getRenderer();
    chart.setRenderer(r);
    chart.invalidate();
    return r;
  }

  public detach(): void {
    if (this._chart && this._prevRenderer) {
      this._chart.setRenderer(this._prevRenderer);
      this._prevRenderer = null;
      this._chart.invalidate();
    }
  }

  public updatePlotBands(plotBands?: PlotBandConfig[]): void {
    this._plotBandDrawer.update(plotBands);
    this._chart?.invalidate();
  }

  private createCustomRenderers(): void {
    const size = this.mRenderers.size();
    const needsCandleRenderer = needsCustomCandleRenderer(this._candleConfigs);
    for (let i = 0; i < size; i++) {
      const currentRenderer = this.mRenderers.get(i);
      if (currentRenderer instanceof com.github.mikephil.charting.renderer.BarChartRenderer && !(currentRenderer instanceof NSBarChartRenderer)) {
        const customBarRenderer = new NSBarChartRenderer(this._chart, this.mAnimator, this.mViewPortHandler, this._configs);
        this.mRenderers.set(i, customBarRenderer);
      } else if (needsCandleRenderer && currentRenderer instanceof com.github.mikephil.charting.renderer.CandleStickChartRenderer && !(currentRenderer instanceof NSCandleStickChartRenderer)) {
        const customCandleRenderer = new NSCandleStickChartRenderer(this._chart, this.mAnimator, this.mViewPortHandler, this._candleConfigs);
        this.mRenderers.set(i, customCandleRenderer);
      }
    }
  }

  public drawData(c: any): void {
    this._plotBandDrawer.drawFillsAndTextBelowData(c);
    super.drawData(c);
    this._plotBandDrawer.drawTextAboveData(c);
  }
}
