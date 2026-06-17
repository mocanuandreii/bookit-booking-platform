import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../../core/services/api.service';

@Component({
  selector: 'app-register-barber',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 flex items-center justify-center p-4">
      <div class="w-full max-w-md">

        <!-- Header -->
        <div class="text-center mb-8">
          <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600 mb-4 shadow-lg shadow-indigo-500/30">
            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
            </svg>
          </div>
          <h1 class="text-3xl font-bold text-white">Creeaza cont</h1>
          <p class="text-slate-400 mt-1 text-sm">Incepe sa accepti rezervari astazi</p>
        </div>

        <div class="bg-slate-800/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-8 shadow-2xl">

          @if (!success()) {
            <form (ngSubmit)="onSubmit()" class="space-y-4">
              <div>
                <label class="block text-sm font-medium text-slate-300 mb-1.5">Nume complet</label>
                <input type="text" [(ngModel)]="name" name="name" placeholder="Ion Popescu" required
                  class="w-full bg-slate-900/80 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" />
              </div>

              <div>
                <label class="block text-sm font-medium text-slate-300 mb-1.5">Telefon</label>
                <input type="tel" [(ngModel)]="phone" name="phone" placeholder="+40 7XX XXX XXX" required
                  class="w-full bg-slate-900/80 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" />
              </div>

              <div>
                <label class="block text-sm font-medium text-slate-300 mb-1.5">Email</label>
                <input type="email" [(ngModel)]="email" name="email" placeholder="adresa@email.com" required
                  class="w-full bg-slate-900/80 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" />
              </div>

              <div>
                <label class="block text-sm font-medium text-slate-300 mb-1.5">Parola</label>
                <input type="password" [(ngModel)]="password" name="password" placeholder="Minim 8 caractere" required
                  class="w-full bg-slate-900/80 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" />
              </div>

              @if (error()) {
                <div class="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3">
                  <svg class="w-4 h-4 text-red-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"/>
                  </svg>
                  <p class="text-red-400 text-sm">{{ error() }}</p>
                </div>
              }

              <button type="submit" [disabled]="loading()"
                class="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition-all duration-200 shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 mt-2">
                @if (loading()) {
                  <span class="flex items-center justify-center gap-2">
                    <svg class="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                    </svg>
                    Se creeaza contul...
                  </span>
                } @else {
                  Creeaza cont gratuit
                }
              </button>
            </form>

            <p class="text-center text-slate-400 text-sm mt-6">
              Ai deja cont?
              <a routerLink="/auth/login" class="text-indigo-400 hover:text-indigo-300 font-medium ml-1 transition-colors">Autentifica-te</a>
            </p>

          } @else {
            <!-- Success state -->
            <div class="text-center py-4">
              <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/30 mb-4">
                <svg class="w-8 h-8 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                </svg>
              </div>
              <h3 class="text-xl font-bold text-white mb-2">Cont creat!</h3>
              <p class="text-slate-400 text-sm mb-6">Verifica emailul <span class="text-indigo-400 font-medium">{{ email }}</span> pentru confirmare.</p>
              <a routerLink="/auth/login"
                class="inline-block bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-200">
                Mergi la login
              </a>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class RegisterBarberComponent {
  private api = inject(ApiService);

  name = '';
  phone = '';
  email = '';
  password = '';
  loading = signal(false);
  error = signal('');
  success = signal(false);

  onSubmit() {
    this.loading.set(true);
    this.error.set('');
    this.api.post('/barbers/register', { name: this.name, phone: this.phone, email: this.email, password: this.password })
      .subscribe({
        next: () => this.success.set(true),
        error: (err) => this.error.set(err?.error?.error ?? 'Eroare la inregistrare'),
        complete: () => this.loading.set(false),
      });
  }
}
