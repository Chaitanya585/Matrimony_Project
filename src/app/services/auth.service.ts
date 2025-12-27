import { Injectable, signal, computed, inject, PLATFORM_ID, afterNextRender } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { firstValueFrom } from 'rxjs';

const API_BASE = '/api/auth';
const TOKEN_KEY = 'fitness_tracker_token';
const USER_KEY = 'fitness_tracker_user';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'trainer' | 'admin';
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  height: number;
  weight: number;
  goal: 'weight-loss' | 'muscle-gain' | 'maintenance';
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private platformId = inject(PLATFORM_ID);

  // Auth State
  private tokenSignal = signal<string | null>(null);
  private userSignal = signal<AuthUser | null>(null);
  private loadingSignal = signal<boolean>(false);
  private errorSignal = signal<string | null>(null);

  // Public readonly signals
  readonly token = this.tokenSignal.asReadonly();
  readonly user = this.userSignal.asReadonly();
  readonly isLoading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  private isInitialized = signal<boolean>(false);
  readonly initialized = this.isInitialized.asReadonly();
  
  readonly isAuthenticated = computed(() => !!this.tokenSignal() && !!this.userSignal());
  readonly isAdmin = computed(() => this.userSignal()?.role === 'admin');
  readonly isTrainer = computed(() => this.userSignal()?.role === 'trainer' || this.userSignal()?.role === 'admin');

  constructor() {
    // Load auth immediately if in browser - synchronous during construction
    if (isPlatformBrowser(this.platformId)) {
      this.loadStoredAuthSync();
      this.isInitialized.set(true);
    } else {
      // On server, mark as initialized but don't load auth
      this.isInitialized.set(true);
    }
    
    // Also load after next render to handle SSR hydration
    afterNextRender(() => {
      if (!this.isInitialized()) {
        this.loadStoredAuthSync();
        this.isInitialized.set(true);
      }
    });
  }

  private loadStoredAuthSync(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    try {
      const storedToken = localStorage.getItem(TOKEN_KEY);
      const storedUser = localStorage.getItem(USER_KEY);

      if (storedToken && storedUser) {
        this.tokenSignal.set(storedToken);
        this.userSignal.set(JSON.parse(storedUser));
        console.log('Auth loaded from localStorage:', { user: JSON.parse(storedUser).email });
      } else {
        console.log('No auth found in localStorage');
      }
    } catch (error) {
      console.error('Error loading stored auth:', error);
      this.clearAuth();
    }
  }

  private loadStoredAuth(): void {
    this.loadStoredAuthSync();
  }

  private saveAuth(token: string, user: AuthUser): void {
    if (!isPlatformBrowser(this.platformId)) return;

    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    this.tokenSignal.set(token);
    this.userSignal.set(user);
  }

  private clearAuth(): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
    this.tokenSignal.set(null);
    this.userSignal.set(null);
  }

  async login(credentials: LoginCredentials): Promise<boolean> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      console.log('Sending login request to:', `${API_BASE}/login`);
      console.log('With credentials:', { email: credentials.email, password: '***' });
      
      const response = await firstValueFrom(
        this.http.post<AuthResponse>(`${API_BASE}/login`, credentials)
      );

      console.log('Login successful:', response);
      this.saveAuth(response.token, response.user);
      this.router.navigate(['/profile']);
      return true;
    } catch (error: any) {
      console.error('Login error:', error);
      console.error('Error status:', error.status);
      console.error('Error response:', error.error);
      
      const message = error.error?.error || error.error?.message || error.message || 'Login failed';
      this.errorSignal.set(message);
      return false;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  async register(data: RegisterData): Promise<boolean> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const response = await firstValueFrom(
        this.http.post<AuthResponse>(`${API_BASE}/register`, data)
      );

      this.saveAuth(response.token, response.user);
      this.router.navigate(['/profile']);
      return true;
    } catch (error: any) {
      const message = error.error?.error || error.message || 'Registration failed';
      this.errorSignal.set(message);
      return false;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  async validateToken(): Promise<boolean> {
    const token = this.tokenSignal();
    if (!token) return false;

    try {
      const response = await firstValueFrom(
        this.http.get<{ valid: boolean; user: AuthUser }>(`${API_BASE}/validate`)
      );

      if (response.valid && response.user) {
        this.userSignal.set(response.user);
        return true;
      } else {
        this.clearAuth();
        return false;
      }
    } catch (error) {
      this.clearAuth();
      return false;
    }
  }

  logout(): void {
    this.clearAuth();
    this.router.navigate(['/login']);
  }

  clearError(): void {
    this.errorSignal.set(null);
  }

  getAuthHeaders(): { Authorization: string } | {} {
    const token = this.tokenSignal();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }
}
