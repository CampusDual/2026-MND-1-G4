import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges } from '@angular/core';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartDataCustomTypesPerDataset,
  ChartOptions,
  LinearScale,
  LineController,
  LineElement,
  Plugin,
  PointElement,
  Tooltip
} from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { MonthlyChartData, MonthlyChartPoint, MonthlyChartUnit } from './monthly-chart.models';

type MonthlyChartType = 'bar' | 'line';
type MonthlyChartValues = (number | null)[];

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip
);

/** Presenta series mensuales como barras apiladas y una línea con doble escala. */
@Component({
  selector: 'app-monthly-analysis-chart',
  standalone: true,
  imports: [CommonModule, BaseChartDirective],
  templateUrl: './monthly-analysis-chart.component.html',
  styleUrl: './monthly-analysis-chart.component.scss'
})
export class MonthlyAnalysisChartComponent implements OnChanges {
  @Input({ required: true }) data!: MonthlyChartData;

  chartData: ChartDataCustomTypesPerDataset<MonthlyChartType, MonthlyChartValues, string> = {
    labels: [],
    datasets: []
  };
  chartOptions: ChartOptions<MonthlyChartType> = {};

  private readonly lineValueLabelsPlugin: Plugin<MonthlyChartType> = {
    id: 'monthly-line-value-labels',
    afterDatasetsDraw: (chart): void => {
      const datasetIndex: number = chart.data.datasets.findIndex(
        (dataset) => dataset.type === 'line'
      );
      if (datasetIndex < 0) {
        return;
      }

      const dataset = chart.data.datasets[datasetIndex];
      const metadata = chart.getDatasetMeta(datasetIndex);
      const context: CanvasRenderingContext2D = chart.ctx;
      context.save();
      context.font = '600 10px sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'bottom';
      context.fillStyle = '#70513d';

      metadata.data.forEach((element, index: number) => {
        const value = dataset.data[index];
        if (typeof value !== 'number') {
          return;
        }
        const { x, y } = element.tooltipPosition(true);
        if (x === null || y === null) {
          return;
        }
        context.fillText(
          this.formatValue(value, this.data.lineUnit),
          x,
          Math.max(chart.chartArea.top + 12, y - 7)
        );
      });
      context.restore();
    }
  };

  readonly plugins: Plugin<MonthlyChartType>[] = [this.lineValueLabelsPlugin];

  get barLegend(): MonthlyChartPoint['bars'] {
    return this.data.points[0]?.bars ?? [];
  }

  ngOnChanges(): void {
    this.chartData = this.createChartData();
    this.chartOptions = this.createChartOptions();
  }

  formatValue(value: number, unit: MonthlyChartUnit, compact: boolean = false): string {
    if (unit === 'currency') {
      return new Intl.NumberFormat('es-ES', {
        style: 'currency',
        currency: 'EUR',
        notation: compact ? 'compact' : 'standard',
        maximumFractionDigits: compact ? 1 : 2
      }).format(value / 100);
    }
    if (unit === 'percent') {
      return `${value.toFixed(compact ? 0 : 1)} %`;
    }
    return new Intl.NumberFormat('es-ES', {
      notation: compact ? 'compact' : 'standard',
      maximumFractionDigits: compact ? 1 : 0
    }).format(value);
  }

  private createChartData():
    ChartDataCustomTypesPerDataset<MonthlyChartType, MonthlyChartValues, string> {
    const labels: string[] = this.data.points.map((point: MonthlyChartPoint) =>
      point.isCurrentMonth ? `${point.label} (en curso)` : point.label
    );
    const barDatasets = this.barLegend.map((bar, barIndex: number) => ({
      type: 'bar' as const,
      label: bar.label,
      data: this.data.points.map((point: MonthlyChartPoint) =>
        point.bars[barIndex]?.value ?? 0
      ),
      backgroundColor: this.data.points.map((point: MonthlyChartPoint) =>
        this.withOpacity(point.bars[barIndex]?.color ?? bar.color, point.isCurrentMonth ? 0.55 : 1)
      ),
      borderRadius: 4,
      borderSkipped: false,
      stack: 'monthly-bars',
      yAxisID: 'y',
      categoryPercentage: 0.78,
      barPercentage: 0.9,
      maxBarThickness: 42
    }));

    return {
      labels,
      datasets: [
        ...barDatasets,
        {
          type: 'line',
          label: this.data.lineLabel,
          data: this.data.points.map((point: MonthlyChartPoint) => point.lineValue),
          borderColor: '#b17445',
          backgroundColor: '#b17445',
          borderWidth: 2,
          pointRadius: 3,
          pointHoverRadius: 5,
          pointBackgroundColor: '#fff',
          pointBorderColor: '#9c6037',
          pointBorderWidth: 2,
          tension: 0.3,
          fill: false,
          yAxisID: 'y1'
        }
      ]
    };
  }

  private createChartOptions(): ChartOptions<MonthlyChartType> {
    const maxBars: number = Math.max(
      1,
      ...this.data.points.map((point: MonthlyChartPoint) =>
        point.bars.reduce((sum: number, bar) => sum + bar.value, 0)
      )
    );
    const barMaximum: number = maxBars * 1.1;
    const lineValues: number[] = this.data.points.map((point: MonthlyChartPoint) =>
      point.lineValue
    );
    const lineMinimum: number = Math.min(...lineValues);
    const lineMaximum: number = Math.max(...lineValues);
    const percentageScale = this.data.lineUnit === 'percent'
      ? {
        min: Math.max(0, Math.floor((lineMinimum - 5) / 10) * 10),
        max: Math.min(100, Math.ceil((lineMaximum + 5) / 10) * 10)
      }
      : { min: 0, max: Math.max(1, lineMaximum * 1.1) };
    if (percentageScale.max <= percentageScale.min) {
      percentageScale.max = Math.min(100, percentageScale.min + 10);
    }

    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 200 },
      interaction: { mode: 'index', intersect: false },
      layout: { padding: { top: 16, right: 2, left: 2 } },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (items) => items[0]?.label ?? '',
            label: (item) => {
              const unit: MonthlyChartUnit = item.dataset.type === 'line'
                ? this.data.lineUnit
                : this.data.barUnit;
              return `${item.dataset.label ?? ''}: ${
                this.formatValue(Number(item.parsed.y), unit)
              }`;
            }
          }
        }
      },
      scales: {
        x: {
          stacked: true,
          grid: { display: false },
          ticks: {
            autoSkip: false,
            maxRotation: 0,
            minRotation: 0,
            color: '#83766d',
            font: { size: 10 }
          }
        },
        y: {
          type: 'linear',
          position: 'left',
          stacked: true,
          beginAtZero: true,
          min: 0,
          max: barMaximum,
          title: {
            display: true,
            text: this.data.barLabel,
            color: '#83766d',
            font: { size: 10 }
          },
          grid: { color: '#f0ece7' },
          ticks: {
            color: '#92867d',
            font: { size: 9 },
            callback: (value) => this.formatValue(Number(value), this.data.barUnit, true)
          }
        },
        y1: {
          type: 'linear',
          position: 'right',
          min: percentageScale.min,
          max: percentageScale.max,
          title: {
            display: true,
            text: this.data.lineLabel,
            color: '#83766d',
            font: { size: 10 }
          },
          grid: { drawOnChartArea: false },
          ticks: {
            color: '#92867d',
            font: { size: 9 },
            callback: (value) => this.formatValue(Number(value), this.data.lineUnit, true)
          }
        }
      }
    };
  }

  private withOpacity(color: string, opacity: number): string {
    const hexColor: RegExpMatchArray | null = color.match(/^#([0-9a-f]{6})$/i);
    if (!hexColor?.[1]) {
      return color;
    }
    const value: string = hexColor[1];
    const red: number = Number.parseInt(value.slice(0, 2), 16);
    const green: number = Number.parseInt(value.slice(2, 4), 16);
    const blue: number = Number.parseInt(value.slice(4, 6), 16);
    return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
  }
}
