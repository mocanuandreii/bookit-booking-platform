import { Component, inject, signal, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/services/api.service';

interface QrInfo { barberId: string; barberName: string; qrToken: string; }

@Component({
  selector: 'app-join',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-violet-950 flex items-center justify-center p-4">
      <div class="w-full max-w-md">

        @if (loading()) {
          <div class="text-center">
            <svg class="animate-spin w-10 h-10 text-indigo-400 mx-auto" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
            </svg>
            <p class="text-slate-400 mt-3 text-sm">Se verifica codul QR...</p>
          </div>

        } @else if (qrError()) {
          <div class="bg-slate-800/60 backdrop-blur-xl border border-red-500/30 rounded-2xl p-8 text-center">
            <div class="inline-flex items-center justify-center w-14 h-14 rounded-full bg-red-500/20 mb-4">
              <svg class="w-7 h-7 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </div>
            <h2 class="text-xl font-bold text-white mb-2">QR Invalid</h2>
            <p class="text-slate-400 text-sm">{{ qrError() }}</p>
          </div>

        } @else if (qrInfo()) {

          <!-- Header -->
          <div class="text-center mb-6">
            <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-violet-600 mb-4 shadow-lg shadow-violet-500/30">
              <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
            </div>
            <h1 class="text-2xl font-bold text-white">Rezerva la</h1>
            <p class="text-violet-400 text-xl font-semibold mt-1">{{ qrInfo()!.barberName }}</p>
          </div>

          <div class="bg-slate-800/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-8 shadow-2xl">

            @if (!registered()) {
              <p class="text-slate-400 text-sm text-center mb-6">Creeaza-ti un cont pentru a putea rezerva o programare.</p>

              <form (ngSubmit)="onRegister()" class="space-y-4">
                <div>
                  <label class="block text-sm font-medium text-slate-300 mb-1.5">Nume complet</label>
                  <input type="text" [(ngModel)]="name" name="name" placeholder="Ion Popescu" required
                    class="w-full bg-slate-900/80 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all" />
                </div>
                <div>
                  <label class="block text-sm font-medium text-slate-300 mb-1.5">Telefon</label>
                  <input type="tel" [(ngModel)]="phone" name="phone" placeholder="+40 7XX XXX XXX" required
                    class="w-full bg-slate-900/80 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all" />
                </div>
                <div>
                  <label class="block text-sm font-medium text-slate-300 mb-1.5">Email</label>
                  <input type="email" [(ngModel)]="email" name="email" placeholder="adresa@email.com" required
                    class="w-full bg-slate-900/80 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all" />
                </div>
                <div>
                  <label class="block text-sm font-medium text-slate-300 mb-1.5">Parola</label>
                  <input type="password" [(ngModel)]="password" name="password" placeholder="Minim 8 caractere" required
                    class="w-full bg-slate-900/80 border border-slate-600 text-white placeholder-slate-500 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent transition-all" />
                </div>

                @if (formError()) {
                  <div class="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3">
                    <svg class="w-4 h-4 text-red-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"/>
                    </svg>
                    <p class="text-red-400 text-sm">{{ formError() }}</p>
                  </div>
                }

                <button type="submit" [disabled]="submitting()"
                  class="w-full bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition-all duration-200 shadow-lg shadow-violet-500/25 hover:-translate-y-0.5 mt-2">
                  @if (submitting()) {
                    <span class="flex items-center justify-center gap-2">
                      <svg class="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                      </svg>
                      Se creeaza contul...
                    </span>
                  } @else {
                    Creeaza cont si rezerva
                  }
                </button>
              </form>

              <p class="text-center text-slate-400 text-sm mt-5">
                Ai deja cont?
                <a routerLink="/auth/login" class="text-violet-400 hover:text-violet-300 font-medium ml-1 transition-colors">Autentifica-te</a>
              </p>

            } @else {
              <div class="text-center py-4">
                <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/30 mb-4">
                  <svg class="w-8 h-8 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                  </svg>
                </div>
                <h3 class="text-xl font-bold text-white mb-2">Esti inregistrat!</h3>
                <p class="text-slate-400 text-sm mb-6">Verifica emailul pentru confirmare, apoi logeaza-te.</p>
                <a routerLink="/auth/login"
                  class="inline-block bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-200">
                  Mergi la login
                </a>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class JoinComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(ApiService);

  qrToken = '';
  qrInfo = signal<QrInfo | null>(null);
  loading = signal(true);
  qrError = signal('');
  name = ''; phone = ''; email = ''; password = '';
  submitting = signal(false);
  formError = signal('');
  registered = signal(false);

  ngOnInit() {
    this.qrToken = this.route.snapshot.paramMap.get('qrToken') ?? '';
    this.api.get<{ success: boolean; data: QrInfo }>(`/join/${this.qrToken}`).subscribe({
      next: (res) => { this.qrInfo.set(res.data); this.loading.set(false); },
      error: () => { this.qrError.set('QR code invalid sau expirat.'); this.loading.set(false); },
    });
  }

  onRegister() {
    this.submitting.set(true);
    this.formError.set('');
    this.api.post('/clients/register', { name: this.name, phone: this.phone, email: this.email, password: this.password, qrToken: this.qrToken }).subscribe({
      next: () => this.registered.set(true),
      error: (err) => this.formError.set(err?.error?.error ?? 'Eroare la inregistrare'),
      complete: () => this.submitting.set(false),
    });
  }
}
