import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

const DAYS = ['Dum', 'Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sam'];

@Component({
  selector: 'app-schedule',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950">

      <nav class="border-b border-slate-800 bg-slate-900/80 backdrop-blur-xl sticky top-0 z-10">
        <div class="max-w-2xl mx-auto px-4 flex items-center h-16">
          <a routerLink="/barber/dashboard" class="flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-sm">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7"/>
            </svg>
            Dashboard
          </a>
          <h1 class="font-semibold text-white mx-auto">Configurare Orar</h1>
          <div class="w-20"></div>
        </div>
      </nav>

      <div class="max-w-2xl mx-auto px-4 py-8">
        <form (ngSubmit)="onSave()" class="space-y-6">

          <!-- Zile de lucru -->
          <div class="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-6">
            <h3 class="text-white font-semibold mb-4">Zile de lucru</h3>
            <div class="flex gap-2 flex-wrap">
              @for (day of days; track day.value) {
                <button type="button"
                  (click)="toggleDay(day.value)"
                  [class]="isSelected(day.value)
                    ? 'px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white border border-indigo-500 shadow-lg shadow-indigo-500/20 transition-all'
                    : 'px-4 py-2 rounded-xl text-sm font-medium bg-slate-700/50 text-slate-400 border border-slate-600 hover:border-slate-500 hover:text-white transition-all'">
                  {{ day.label }}
                </button>
              }
            </div>
          </div>

          <!-- Program -->
          <div class="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-6">
            <h3 class="text-white font-semibold mb-4">Program de lucru</h3>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-slate-400 mb-2">De la</label>
                <input type="time" [(ngModel)]="startHour" name="startHour" required
                  class="w-full bg-slate-900 border border-slate-600 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" />
              </div>
              <div>
                <label class="block text-sm font-medium text-slate-400 mb-2">Pana la</label>
                <input type="time" [(ngModel)]="endHour" name="endHour" required
                  class="w-full bg-slate-900 border border-slate-600 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" />
              </div>
            </div>

            <div class="mt-4">
              <label class="block text-sm font-medium text-slate-400 mb-2">Durata unui slot</label>
              <div class="flex gap-2">
                @for (dur of [30, 45, 60]; track dur) {
                  <button type="button"
                    (click)="slotDuration = dur"
                    [class]="slotDuration === dur
                      ? 'flex-1 py-2.5 text-sm font-semibold rounded-xl bg-indigo-600 text-white border border-indigo-500 transition-all'
                      : 'flex-1 py-2.5 text-sm font-medium rounded-xl bg-slate-700/50 text-slate-400 border border-slate-600 hover:text-white transition-all'">
                    {{ dur }} min
                  </button>
                }
              </div>
            </div>
          </div>

          <!-- Pauza -->
          <div class="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-6">
            <h3 class="text-white font-semibold mb-1">Pauza <span class="text-slate-500 font-normal text-sm">(optional)</span></h3>
            <p class="text-slate-500 text-sm mb-4">Intervalul in care nu accepti rezervari.</p>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-slate-400 mb-2">De la</label>
                <input type="time" [(ngModel)]="breakStart" name="breakStart"
                  class="w-full bg-slate-900 border border-slate-600 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" />
              </div>
              <div>
                <label class="block text-sm font-medium text-slate-400 mb-2">Pana la</label>
                <input type="time" [(ngModel)]="breakEnd" name="breakEnd"
                  class="w-full bg-slate-900 border border-slate-600 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all" />
              </div>
            </div>
          </div>

          @if (message()) {
            <div [class]="messageType() === 'success'
              ? 'flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-3'
              : 'flex items-center gap-3 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3'">
              @if (messageType() === 'success') {
                <svg class="w-5 h-5 text-emerald-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                </svg>
                <p class="text-emerald-400 text-sm font-medium">{{ message() }}</p>
              } @else {
                <svg class="w-5 h-5 text-red-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"/>
                </svg>
                <p class="text-red-400 text-sm font-medium">{{ message() }}</p>
              }
            </div>
          }

          <button type="submit" [disabled]="saving()"
            class="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl transition-all duration-200 shadow-lg shadow-indigo-500/25 hover:-translate-y-0.5">
            @if (saving()) {
              <span class="flex items-center justify-center gap-2">
                <svg class="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                Se salveaza...
              </span>
            } @else {
              Salveaza orarul
            }
          </button>
        </form>
      </div>
    </div>
  `,
})
export class ScheduleComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  days = DAYS.map((label, value) => ({ label, value }));
  selectedDays = signal<number[]>([1, 2, 3, 4, 5]);
  startHour = '09:00';
  endHour = '18:00';
  slotDuration = 30;
  breakStart = '13:00';
  breakEnd = '14:00';
  saving = signal(false);
  message = signal('');
  messageType = signal<'success' | 'error'>('success');

  ngOnInit() { this.selectedDays.set([1, 2, 3, 4, 5]); }
  isSelected(day: number) { return this.selectedDays().includes(day); }
  toggleDay(day: number) {
    const curr = this.selectedDays();
    this.selectedDays.set(curr.includes(day) ? curr.filter(d => d !== day) : [...curr, day].sort());
  }

  onSave() {
    const barberId = this.auth.currentUser()?.entityId;
    if (!barberId) return;
    this.saving.set(true);
    this.message.set('');
    this.api.put(`/barbers/${barberId}/schedule`, {
      workDays: this.selectedDays(), startHour: this.startHour, endHour: this.endHour,
      slotDuration: Number(this.slotDuration),
      breakStart: this.breakStart || undefined, breakEnd: this.breakEnd || undefined,
    }).subscribe({
      next: () => { this.message.set('Orar salvat cu succes!'); this.messageType.set('success'); },
      error: () => { this.message.set('Eroare la salvare.'); this.messageType.set('error'); },
      complete: () => this.saving.set(false),
    });
  }
}
