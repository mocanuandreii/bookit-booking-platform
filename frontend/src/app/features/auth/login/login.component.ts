import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex items-center justify-center p-4">

      <!-- Logo / Brand -->
      <div class="w-full max-w-md">
        <div class="text-center mb-8">
          <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600 mb-4 shadow-lg shadow-indigo-500/30">
            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
            </svg>
          </div>
          <h1 class="text-3xl font-bold text-white">BookIt</h1>
          <p class="text-slate-400 mt-1 text-sm">Rezervari simple, rapide, elegante</p>
        </div>

        <!-- Card -->
        <div class="bg-slate-800/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-8 shadow-2xl">

          <!-- Role tabs -->
          <div class="flex bg-slate-900/60 rounded-xl p-1 mb-6">
            <button
              (click)="role.set('barber')"
              [class]="role() === 'barber'
                ? 'flex-1 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 text-white shadow-lg transition-all duration-200'
                : 'flex-1 py-2.5 text-sm font-medium text-slate-400 hover:text-white transition-colors duration-200'">
              ✂️ Frizer
            </button>
            <button
              (click)="role.set('client')"
              [class]="role() === 'client'
                ? 'flex-1 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 text-white shadow-lg transition-all duration-200'
                : 'flex-1 py-2.5 text-sm font-medium text-slate-400 hover:text-white transition-colors duration-200'">
              👤 Client
            </button>
          </div>

          <form (ngSubmit)="onSubmit()" class="space-y-4">
            <!-- Email -->
            <div>
              <label class="block text-sm font-medium text-slate-300 mb-1.5">Email</label>
              <input
                type="email"
                [(ngModel)]="email"
                name="email"
                placeholder="adresa@email.com"
                required
                class="w-full bg-slate-900/80 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200" />
            </div>

            <!-- Parola -->
            <div>
              <label class="block text-sm font-medium text-slate-300 mb-1.5">Parola</label>
              <input
                type="password"
                [(ngModel)]="password"
                name="password"
                placeholder="••••••••"
                required
                class="w-full bg-slate-900/80 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200" />
            </div>

            <!-- Error -->
            @if (error()) {
              <div class="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3">
                <svg class="w-4 h-4 text-red-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"/>
                </svg>
                <p class="text-red-400 text-sm">{{ error() }}</p>
              </div>
            }

            <!-- Submit -->
            <button
              type="submit"
              [disabled]="loading()"
              class="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition-all duration-200 shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:translate-y-0 mt-2">
              @if (loading()) {
                <span class="flex items-center justify-center gap-2">
                  <svg class="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>
                  Se autentifica...
                </span>
              } @else {
                Intra in cont
              }
            </button>
          </form>

          @if (role() === 'barber') {
            <p class="text-center text-slate-400 text-sm mt-6">
              Nu ai cont?
              <a routerLink="/auth/register-barber" class="text-indigo-400 hover:text-indigo-300 font-medium ml-1 transition-colors">
                Inregistreaza-te ca frizer
              </a>
            </p>
          }
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  role = signal<'barber' | 'client'>('barber');
  email = '';
  password = '';
  loading = signal(false);
  error = signal('');

  async onSubmit() {
    this.loading.set(true);
    this.error.set('');
    try {
      if (this.role() === 'barber') {
        await this.auth.loginBarber(this.email, this.password);
        this.router.navigate(['/barber/dashboard']);
      } else {
        await this.auth.loginClient(this.email, this.password);
        this.router.navigate(['/client/calendar']);
      }
    } catch (err: unknown) {
      this.error.set(err instanceof Error ? err.message : 'Eroare la autentificare');
    } finally {
      this.loading.set(false);
    }
  }
}
