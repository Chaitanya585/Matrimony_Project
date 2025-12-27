import { Component, inject, computed, signal, OnInit, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTabsModule } from '@angular/material/tabs';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartData } from 'chart.js';
import { FitnessDataService } from '../../services';
import { getGoalLabel } from '../../models';

@Component({
  selector: 'app-progress',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatTabsModule,
    BaseChartDirective
  ],
  templateUrl: './progress.component.html',
  styleUrl: './progress.component.css'
})
export class ProgressComponent implements OnInit {
  private dataService = inject(FitnessDataService);

  readonly progressStats = this.dataService.progressStats;
  readonly progressHistory = this.dataService.progressHistory;
  readonly userProfile = this.dataService.userProfile;

  readonly Math = Math;

  // Chart configurations
  weightChartData: ChartData<'line'> = { datasets: [] };
  calorieChartData: ChartData<'bar'> = { datasets: [] };
  workoutChartData: ChartData<'doughnut'> = { datasets: [] };

  constructor() {
    // Watch for changes in progress history and update charts
    effect(() => {
      const history = this.progressHistory();
      if (history.length > 0) {
        this.initCharts();
      }
    });
  }

  readonly lineChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'rgba(0,0,0,0.8)',
        padding: 12,
        cornerRadius: 8
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { font: { family: 'Inter' } }
      },
      y: {
        grid: { color: 'rgba(0,0,0,0.05)' },
        ticks: { font: { family: 'Inter' } }
      }
    }
  };

  readonly barChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'rgba(0,0,0,0.8)',
        padding: 12,
        cornerRadius: 8
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { font: { family: 'Inter' } }
      },
      y: {
        grid: { color: 'rgba(0,0,0,0.05)' },
        ticks: { font: { family: 'Inter' } }
      }
    }
  };

  readonly doughnutChartOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { 
        position: 'bottom',
        labels: { font: { family: 'Inter' } }
      },
      tooltip: {
        backgroundColor: 'rgba(0,0,0,0.8)',
        padding: 12,
        cornerRadius: 8
      }
    },
    cutout: '70%'
  };

  getGoalLabel = getGoalLabel;

  async ngOnInit(): Promise<void> {
    // Load progress data first, then initialize charts
    await this.dataService.loadProgressData();
    this.initCharts();
    
    // Set up auto-refresh every 30 seconds for real-time tracking
    setInterval(() => {
      this.dataService.loadProgressData();
    }, 30000);
  }

  private initCharts(): void {
    const history = this.progressHistory();
    
    console.log('Initializing charts with', history.length, 'progress entries');
    
    // Return early if no data
    if (history.length === 0) {
      console.warn('No progress history available for charts');
      // Initialize with empty data
      this.weightChartData = { labels: [], datasets: [] };
      this.calorieChartData = { labels: [], datasets: [] };
      this.workoutChartData = { labels: [], datasets: [] };
      return;
    }
    
    // Weight Chart Data
    const last14Days = history.slice(-14);
    const labels = last14Days.map(e => {
      const d = new Date(e.date);
      return `${d.getMonth() + 1}/${d.getDate()}`;
    });

    this.weightChartData = {
      labels,
      datasets: [{
        data: last14Days.map(e => e.weight),
        borderColor: '#2E7D32',
        backgroundColor: 'rgba(46, 125, 50, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: '#2E7D32'
      }]
    };

    // Calorie Chart Data (last 7 days)
    const last7Days = history.slice(-7);
    const dayLabels = last7Days.map(e => {
      const d = new Date(e.date);
      return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()];
    });

    this.calorieChartData = {
      labels: dayLabels,
      datasets: [
        {
          label: 'Consumed',
          data: last7Days.map(e => e.caloriesConsumed),
          backgroundColor: 'rgba(255, 152, 0, 0.8)',
          borderRadius: 6
        },
        {
          label: 'Target',
          data: last7Days.map(e => e.caloriesTarget),
          backgroundColor: 'rgba(46, 125, 50, 0.3)',
          borderRadius: 6
        }
      ]
    };

    // Workout Doughnut Chart
    const stats = this.progressStats();
    this.workoutChartData = {
      labels: ['Completed', 'Missed'],
      datasets: [{
        data: [
          stats.totalWorkoutsCompleted, 
          Math.max(0, stats.totalWorkoutsPlanned - stats.totalWorkoutsCompleted)
        ],
        backgroundColor: ['#4CAF50', '#E0E0E0'],
        borderWidth: 0
      }]
    };
    
    console.log('Charts initialized successfully');
  }

  getWeightTrend(): { icon: string; label: string; color: string } {
    const change = this.progressStats().weightChange;
    const goal = this.userProfile().goal;

    if (goal === 'weight-loss') {
      if (change < 0) return { icon: 'trending_down', label: 'On Track', color: 'var(--success)' };
      if (change > 0) return { icon: 'trending_up', label: 'Needs Attention', color: 'var(--warning)' };
    } else if (goal === 'muscle-gain') {
      if (change > 0) return { icon: 'trending_up', label: 'On Track', color: 'var(--success)' };
      if (change < 0) return { icon: 'trending_down', label: 'Needs Attention', color: 'var(--warning)' };
    }
    return { icon: 'trending_flat', label: 'Stable', color: 'var(--info)' };
  }

  getAdherenceColor(): string {
    const adherence = this.progressStats().goalAdherencePercentage;
    if (adherence >= 80) return 'var(--success)';
    if (adherence >= 60) return 'var(--warning)';
    return 'var(--error)';
  }
}
