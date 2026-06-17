import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

interface Reservation { reservationId: string; date: string; time: string; status: 'CONFIRMED' | 'CANCELLED'; }

@Component({
  selector: 'app-reservations',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-violet-950">

      <nav class="border-b border-slate-800 bg-slate-900/80 backdrop-blur-xl sticky top-0 z-10">
        <div class="max-w-2xl mx-auto px-4 flex items-center h-16">
          <a routerLink="/client/calendar" class="flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-sm">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
            </svg>
            Calendar
          </a>
          <h1 class="font-semibold text-white mx-auto">Rezervarile mele</h1>
          <div class="w-20"></div>
        </div>
      </nav>

      <div class="max-w-2xl mx-auto px-4 py-8">

        @if (loading()) {
          <div class="flex items-center justify-center py-20">
            <svg class="animate-spin w-8 h-8 text-violet-400" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
            </svg>
          </div>

        } @else if (reservations().length === 0) {
          <div class="text-center py-20">
            <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-800 border border-slate-700 mb-4">
              <svg class="w-8 h-8 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
            </div>
            <p class="text-white font-semibold text-lg">Nicio rezervare inca</p>
            <p class="text-slate-400 text-sm mt-2 mb-6">Rezerva primul tau slot din calendar</p>
            <a routerLink="/client/calendar"
              class="inline-block bg-violet-600 hover:bg-violet-500 text-white font-semibold px-5 py-2.5 rounded-xl transition-all">
              Mergi la calendar
            </a>
          </div>

        } @else {
          <div class="space-y-3">
            @for (r of reservations(); track r.reservationId) {
              <div [class]="r.status === 'CANCELLED'
                ? 'bg-slate-800/30 border border-slate-700/30 rounded-2xl p-5 opacity-50'
                : 'bg-slate-800/60 border border-slate-700/50 rounded-2xl p-5'">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-4">
                    <!-- Time badge -->
                    <div class="w-14 h-14 rounded-2xl bg-violet-600/20 border border-violet-500/30 flex flex-col items-center justify-center shrink-0">
                      <span class="text-violet-400 font-bold text-base leading-tight">{{ r.time }}</span>
                    </div>
                    <div>
                      <p class="text-white font-semibold">{{ formatDate(r.date) }}</p>
                      <p class="text-slate-400 text-sm mt-0.5">{{ r.date }}</p>
                    </div>
                  </div>

                  <div class="flex items-center gap-3">
                    <span [class]="r.status === 'CONFIRMED'
                      ? 'px-3 py-1 text-xs font-semibold bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full'
                      : 'px-3 py-1 text-xs font-semibold bg-red-500/10 border border-red-500/30 text-red-400 rounded-full'">
                      {{ r.status === 'CONFIRMED' ? 'Confirmata' : 'Anulata' }}
                    </span>

                    @if (r.status === 'CONFIRMED') {
                      <button (click)="cancel(r.reservationId)" [disabled]="cancelling()"
                        class="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-50">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
                        </svg>
                      </button>
                    }
                  </div>
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class ReservationsComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  reservations = signal<Reservation[]>([]);
  loading = signal(true);
  cancelling = signal(false);

  formatDate(date: string) {
    const d = new Date(date);
    return d.toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  ngOnInit() {
    const clientId = this.auth.currentUser()?.entityId;
    if (!clientId) { this.loading.set(false); return; }
    this.api.get<{ success: boolean; data: { reservations: Reservation[] } }>(
      `/clients/${clientId}/reservations`
    ).subscribe({
      next: (res) => this.reservations.set(res.data.reservations),
      error: () => {},
      complete: () => this.loading.set(false),
    });
  }

  cancel(reservationId: string) {
    if (!confirm('Sigur vrei sa anulezi aceasta rezervare?')) return;
    this.cancelling.set(true);
    this.api.delete(`/reservations/${reservationId}`).subscribe({
      next: () => this.reservations.update(list =>
        list.map(r => r.reservationId === reservationId ? { ...r, status: 'CANCELLED' as const } : r)
      ),
      error: (err) => alert(err?.error?.error ?? 'Eroare la anulare'),
      complete: () => this.cancelling.set(false),
    });
  }
}
