import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';

interface QrData { qrToken: string; qrUrl: string; qrDataUrl: string; generatedAt: string; }

@Component({
  selector: 'app-qr',
  standalone: true,
  imports: [CommonModule, RouterLink],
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
          <h1 class="font-semibold text-white mx-auto">QR Code</h1>
          <div class="w-20"></div>
        </div>
      </nav>

      <div class="max-w-2xl mx-auto px-4 py-10">
        @if (loading()) {
          <div class="text-center py-20">
            <svg class="animate-spin w-10 h-10 text-indigo-400 mx-auto" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
            </svg>
          </div>

        } @else if (qr()) {
          <div class="bg-slate-800/60 border border-slate-700/50 rounded-2xl overflow-hidden">

            <!-- Header gradient -->
            <div class="bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-6 text-center">
              <h2 class="text-white font-bold text-xl">Codul tau QR</h2>
              <p class="text-indigo-200 text-sm mt-1">Trimite-l clientilor sa se inregistreze direct la tine</p>
            </div>

            <!-- QR Image -->
            <div class="flex flex-col items-center py-8 px-6">
              <div class="bg-white p-4 rounded-2xl shadow-2xl shadow-indigo-500/20">
                <img [src]="qr()!.qrDataUrl" alt="QR Code" class="w-56 h-56" />
              </div>

              <p class="text-slate-400 text-xs mt-4 break-all text-center max-w-xs">{{ qr()!.qrUrl }}</p>
            </div>

            <!-- Actions -->
            <div class="px-6 pb-6 grid grid-cols-2 gap-3">
              <button (click)="copyLink()"
                class="flex items-center justify-center gap-2 py-3 bg-slate-700 hover:bg-slate-600 border border-slate-600 text-white font-medium rounded-xl transition-all">
                @if (copied()) {
                  <svg class="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                  </svg>
                  <span class="text-emerald-400">Copiat!</span>
                } @else {
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/>
                  </svg>
                  Copiaza link
                }
              </button>
              <a [href]="qr()!.qrDataUrl" download="qr-rezervari.png"
                class="flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl transition-all">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
                </svg>
                Descarca QR
              </a>
            </div>

            <!-- Hint -->
            <div class="mx-6 mb-6 bg-indigo-500/10 border border-indigo-500/20 rounded-xl px-4 py-3 flex gap-3">
              <svg class="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
              <p class="text-indigo-300 text-sm">Clientul scaneaza QR-ul, se inregistreaza si poate rezerva direct in aplicatie. Primesti SMS la fiecare rezervare noua.</p>
            </div>
          </div>

        } @else if (error()) {
          <p class="text-red-400 text-center">{{ error() }}</p>
        }
      </div>
    </div>
  `,
})
export class QrComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  qr = signal<QrData | null>(null);
  loading = signal(true);
  error = signal('');
  copied = signal(false);

  ngOnInit() {
    const barberId = this.auth.currentUser()?.entityId;
    if (!barberId) return;
    this.api.get<{ success: boolean; data: QrData }>(`/barbers/${barberId}/qr`).subscribe({
      next: (res) => this.qr.set(res.data),
      error: () => this.error.set('Eroare la generarea QR.'),
      complete: () => this.loading.set(false),
    });
  }

  copyLink() {
    if (this.qr()?.qrUrl) {
      navigator.clipboard.writeText(this.qr()!.qrUrl);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }
}
