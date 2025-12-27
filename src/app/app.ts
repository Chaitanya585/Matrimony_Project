import { Component, inject, signal, viewChild, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { FitnessDataService } from './services';
import { AuthService } from './services/auth.service';

interface NavItem {
  path: string;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
    MatMenuModule,
    MatDividerModule
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.css'
})
export class App {
  private breakpointObserver = inject(BreakpointObserver);
  private dataService = inject(FitnessDataService);
  protected authService = inject(AuthService);
  private platformId = inject(PLATFORM_ID);

  // ViewChild for sidenav reference
  protected sidenav = viewChild<MatSidenav>('sidenav');

  protected readonly title = signal('Smart Fitness');
  protected readonly isMobile = signal(false);
  protected readonly sidenavOpened = signal(this.getInitialSidenavState());
  protected readonly isDarkMode = this.dataService.isDarkMode;
  protected readonly user = this.dataService.user;
  protected readonly isAuthenticated = this.authService.isAuthenticated;

  protected readonly navItems: NavItem[] = [
    { path: '/profile', label: 'Profile', icon: 'person' },
    { path: '/workouts', label: 'Workouts', icon: 'fitness_center' },
    { path: '/meals', label: 'Meals', icon: 'restaurant' },
    { path: '/progress', label: 'Progress', icon: 'trending_up' }
  ];

  constructor() {
    this.breakpointObserver.observe([Breakpoints.Handset, Breakpoints.TabletPortrait])
      .subscribe(result => {
        this.isMobile.set(result.matches);
        // Only auto-close on mobile if user hasn't explicitly set a preference
        if (result.matches) {
          this.sidenavOpened.set(false);
        } else if (isPlatformBrowser(this.platformId)) {
          // On desktop, restore saved state or default to open
          const savedState = localStorage.getItem('sidenavOpened');
          this.sidenavOpened.set(savedState !== null ? savedState === 'true' : true);
        }
      });
  }

  private getInitialSidenavState(): boolean {
    if (isPlatformBrowser(this.platformId)) {
      const savedState = localStorage.getItem('sidenavOpened');
      if (savedState !== null) {
        return savedState === 'true';
      }
    }
    // Default to true for desktop, will be adjusted by breakpoint observer
    return true;
  }

  toggleSidenav(): void {
    const nav = this.sidenav();
    if (nav) {
      nav.toggle();
      // Save t && isPlatformBrowser(this.platformId)he state after toggling
      setTimeout(() => {
        if (nav) {
          const isOpen = nav.opened;
          this.sidenavOpened.set(isOpen);
          localStorage.setItem('sidenavOpened', String(isOpen));
        }
      }, 0);
    }
  }

  closeSidenavIfMobile(): void {
    if (this.isMobile()) {
      const nav = this.sidenav();
      if (nav) {
        nav.close();
      }
    }
  }

  toggleDarkMode(): void {
    this.dataService.toggleDarkMode();
  }

  logout(): void {
    this.authService.logout();
  }

  getInitials(): string {
    const name = this.user().name || this.authService.user()?.name || '';
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }
}
