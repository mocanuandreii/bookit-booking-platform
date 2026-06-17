import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

interface Reservation { date: string; time: string; clientId: string; reservationId: string; }

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950">

      <!-- Navbar -->
      <nav class="border-b border-slate-800 bg-slate-900/80 backdrop-blur-xl sticky top-0 z-10">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
            </div>
            <span class="font-bold text-white text-lg">BookIt</span>
          </div>
          <div class="flex items-center gap-2">
            <a routerLink="/barber/schedule"
              class="flex items-center gap-1.5 px-3 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-all">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
              Orar
            </a>
            <a routerLink="/barber/qr"
              class="flex items-center gap-1.5 px-3 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-all">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z"/>
              </svg>
              QR Code
            </a>
            <button (click)="logout()"
              class="flex items-center gap-1.5 px-3 py-2 text-sm text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all ml-2">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
              </svg>
              Iesire
            </button>
          </div>
        </div>
      </nav>

      <div class="max-w-5xl mx-auto px-4 sm:px-6 py-8">

        <!-- Welcome -->
        <div class="mb-8">
          <h1 class="text-3xl font-bold text-white">Buna ziua! 👋</h1>
          <p class="text-slate-400 mt-1">Iata rezervarile tale pentru astazi, <span class="text-indigo-400 font-medium">{{ today }}</span></p>
        </div>

        <!-- Stats row -->
        <div class="grid grid-cols-3 gap-4 mb-8">
          <div class="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-5">
            <p class="text-slate-400 text-xs font-medium uppercase tracking-wider">Rezervari azi</p>
            <p class="text-3xl font-bold text-white mt-1">{{ reservations().length }}</p>
          </div>
          <div class="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-5">
            <p class="text-slate-400 text-xs font-medium uppercase tracking-wider">Urmatoarea</p>
            <p class="text-3xl font-bold text-indigo-400 mt-1">{{ nextSlot() }}</p>
          </div>
          <div class="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-5">
            <p class="text-slate-400 text-xs font-medium uppercase tracking-wider">Ramase azi</p>
            <p class="text-3xl font-bold text-emerald-400 mt-1">{{ remaining() }}</p>
          </div>
        </div>

        <!-- Reservations -->
        <div class="bg-slate-800/60 border border-slate-700/50 rounded-2xl overflow-hidden">
          <div class="px-6 py-4 border-b border-slate-700/50">
            <h2 class="font-semibold text-white">Programari de azi</h2>
          </div>

          @if (loading()) {
            <div class="flex items-center justify-center py-16">
              <svg class="animate-spin w-8 h-8 text-indigo-400" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
            </div>
          } @else if (reservations().length === 0) {
            <div class="text-center py-16">
              <div class="inline-flex items-center justify-center w-14 h-14 rounded-full bg-slate-700/50 mb-4">
                <svg class="w-7 h-7 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                </svg>
              </div>
              <p class="text-slate-400 font-medium">Nicio rezervare pentru azi</p>
              <p class="text-slate-500 text-sm mt-1">Trimite QR-ul clientilor tai pentru a primi rezervari</p>
              <a routerLink="/barber/qr"
                class="inline-block mt-4 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition-all">
                Vezi QR Code
              </a>
            </div>
          } @else {
            <div class="divide-y divide-slate-700/50">
              @for (r of reservations(); track r.reservationId; let i = $index) {
                <div class="flex items-center gap-4 px-6 py-4 hover:bg-slate-700/20 transition-colors">
                  <div class="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
                    <span class="text-indigo-400 font-bold text-sm">{{ i + 1 }}</span>
                  </div>
                  <div class="flex-1">
                    <p class="text-white font-semibold">{{ r.time }}</p>
                    <p class="text-slate-400 text-sm">Client #{{ r.clientId.slice(0, 8) }}...</p>
                  </div>
                  <span class="px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium rounded-full">
                    Confirmat
                  </span>
                </div>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  today = new Date().toISOString().slice(0, 10);
  reservations = signal<Reservation[]>([]);
  loading = signal(true);

  nextSlot() {
    const now = new Date().toTimeString().slice(0, 5);
    const next = this.reservations().find(r => r.time >= now);
    return next?.time ?? '-';
  }

  remaining() {
    const now = new Date().toTimeString().slice(0, 5);
    return this.reservations().filter(r => r.time >= now).length;
  }

  ngOnInit() {
    const barberId = this.auth.currentUser()?.entityId;
    if (!barberId) return;
    this.api.get<{ success: boolean; data: { reservations: Reservation[] } }>(
      `/barbers/${barberId}/reservations?date=${this.today}`
    ).subscribe({
      next: (res) => this.reservations.set(res.data.reservations),
      error: () => this.reservations.set([]),
      complete: () => this.loading.set(false),
    });
  }

  logout() { this.auth.logout(); }
}
