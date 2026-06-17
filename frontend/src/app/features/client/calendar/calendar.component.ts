import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

interface Slot { time: string; status: 'AVAILABLE' | 'BOOKED'; }

const DAY_NAMES = ['Dum', 'Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sam'];
const MONTH_NAMES = ['Ian', 'Feb', 'Mar', 'Apr', 'Mai', 'Iun', 'Iul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-violet-950">

      <!-- Navbar -->
      <nav class="border-b border-slate-800 bg-slate-900/80 backdrop-blur-xl sticky top-0 z-10">
        <div class="max-w-2xl mx-auto px-4 flex items-center justify-between h-16">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center">
              <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
            </div>
            <span class="font-bold text-white">BookIt</span>
          </div>
          <div class="flex items-center gap-2">
            <a routerLink="/client/reservations"
              class="text-sm text-slate-400 hover:text-white px-3 py-2 hover:bg-slate-800 rounded-lg transition-all">
              Rezervarile mele
            </a>
            <button (click)="logout()"
              class="text-sm text-slate-400 hover:text-red-400 px-3 py-2 hover:bg-red-500/10 rounded-lg transition-all">
              Iesire
            </button>
          </div>
        </div>
      </nav>

      <div class="max-w-2xl mx-auto px-4 py-8">

        <!-- Date selector -->
        <div class="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-4 mb-6">
          <div class="flex items-center justify-between mb-4">
            <button (click)="prevDay()" [disabled]="selectedDate() <= today"
              class="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-700 hover:bg-slate-600 disabled:opacity-30 text-white transition-all">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
              </svg>
            </button>
            <div class="text-center">
              <p class="text-white font-bold text-lg">{{ formatDay(selectedDate()) }}</p>
              <p class="text-slate-400 text-sm">{{ formatMonthYear(selectedDate()) }}</p>
            </div>
            <button (click)="nextDay()"
              class="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-700 hover:bg-slate-600 text-white transition-all">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
              </svg>
            </button>
          </div>

          <!-- Week strip -->
          <div class="grid grid-cols-7 gap-1">
            @for (d of weekDays(); track d.date) {
              <button (click)="selectDate(d.date)"
                [class]="d.date === selectedDate()
                  ? 'flex flex-col items-center py-2 rounded-xl bg-violet-600 text-white transition-all'
                  : d.date < today
                    ? 'flex flex-col items-center py-2 rounded-xl opacity-30 cursor-not-allowed text-slate-400'
                    : 'flex flex-col items-center py-2 rounded-xl hover:bg-slate-700 text-slate-300 transition-all'"
                [disabled]="d.date < today">
                <span class="text-xs font-medium">{{ d.dayName }}</span>
                <span class="text-sm font-bold mt-0.5">{{ d.dayNum }}</span>
              </button>
            }
          </div>
        </div>

        <!-- Slots -->
        <div class="bg-slate-800/60 border border-slate-700/50 rounded-2xl overflow-hidden">
          <div class="px-5 py-4 border-b border-slate-700/50 flex items-center justify-between">
            <h2 class="font-semibold text-white">Sloturi disponibile</h2>
            @if (!loading()) {
              <span class="text-slate-400 text-sm">
                {{ availableCount() }} libere din {{ slots().length }}
              </span>
            }
          </div>

          @if (loading()) {
            <div class="flex items-center justify-center py-16">
              <svg class="animate-spin w-8 h-8 text-violet-400" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
            </div>

          } @else if (slots().length === 0) {
            <div class="text-center py-14">
              <div class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-700/50 mb-3">
                <svg class="w-6 h-6 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/>
                </svg>
              </div>
              <p class="text-slate-400 font-medium">Nicio disponibilitate</p>
              <p class="text-slate-500 text-sm mt-1">Incearca alta zi</p>
            </div>

          } @else {
            <div class="p-4 grid grid-cols-3 sm:grid-cols-4 gap-2">
              @for (slot of slots(); track slot.time) {
                <button
                  (click)="reserve(slot.time)"
                  [disabled]="slot.status === 'BOOKED' || reserving()"
                  [class]="slot.status === 'BOOKED'
                    ? 'py-3 rounded-xl bg-slate-700/30 text-slate-600 text-sm font-medium cursor-not-allowed border border-slate-700/30'
                    : 'py-3 rounded-xl bg-violet-600/20 hover:bg-violet-600 border border-violet-500/40 hover:border-violet-500 text-violet-300 hover:text-white text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-violet-500/20'">
                  {{ slot.time }}
                  @if (slot.status === 'BOOKED') {
                    <span class="block text-xs font-normal text-slate-600 mt-0.5">Ocupat</span>
                  }
                </button>
              }
            </div>
          }
        </div>

        <!-- Confirm message -->
        @if (confirmMsg()) {
          <div class="mt-4 flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-4">
            <svg class="w-5 h-5 text-emerald-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
            <p class="text-emerald-400 font-medium text-sm">{{ confirmMsg() }}</p>
          </div>
        }
      </div>
    </div>
  `,
})
export class CalendarComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  today = new Date().toISOString().slice(0, 10);
  selectedDate = signal(new Date().toISOString().slice(0, 10));
  slots = signal<Slot[]>([]);
  loading = signal(false);
  reserving = signal(false);
  confirmMsg = signal('');

  availableCount() { return this.slots().filter(s => s.status === 'AVAILABLE').length; }

  weekDays() {
    const base = new Date(this.selectedDate());
    const monday = new Date(base);
    monday.setDate(base.getDate() - base.getDay() + 1);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const date = d.toISOString().slice(0, 10);
      return { date, dayName: DAY_NAMES[d.getDay()], dayNum: d.getDate() };
    });
  }

  formatDay(date: string) {
    const d = new Date(date);
    return `${DAY_NAMES[d.getDay()]}, ${d.getDate()}`;
  }

  formatMonthYear(date: string) {
    const d = new Date(date);
    return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
  }

  selectDate(date: string) { this.selectedDate.set(date); this.loadSlots(); }

  ngOnInit() { this.loadSlots(); }

  loadSlots() {
    const barberId = this.auth.currentUser()?.barberId;
    if (!barberId) return;
    this.loading.set(true);
    this.slots.set([]);
    this.confirmMsg.set('');
    this.api.get<{ success: boolean; data: { slots: Slot[] } }>(
      `/barbers/${barberId}/slots?date=${this.selectedDate()}`
    ).subscribe({
      next: (res) => this.slots.set(res.data.slots),
      error: () => this.slots.set([]),
      complete: () => this.loading.set(false),
    });
  }

  prevDay() {
    const d = new Date(this.selectedDate());
    d.setDate(d.getDate() - 1);
    const prev = d.toISOString().slice(0, 10);
    if (prev >= this.today) { this.selectedDate.set(prev); this.loadSlots(); }
  }

  nextDay() {
    const d = new Date(this.selectedDate());
    d.setDate(d.getDate() + 1);
    this.selectedDate.set(d.toISOString().slice(0, 10));
    this.loadSlots();
  }

  reserve(time: string) {
    const barberId = this.auth.currentUser()?.barberId;
    if (!barberId) return;
    this.reserving.set(true);
    this.api.post('/reservations', { barberId, date: this.selectedDate(), time }).subscribe({
      next: () => { this.confirmMsg.set(`Rezervare confirmata: ${this.selectedDate()} ora ${time} ✓`); this.loadSlots(); },
      error: (err) => this.confirmMsg.set(err?.error?.error ?? 'Eroare la rezervare'),
      complete: () => this.reserving.set(false),
    });
  }

  logout() { this.auth.logout(); }
}
