import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private options() {
    const token = this.auth.getToken();
    return { headers: token ? new HttpHeaders({ Authorization: token }) : undefined };
  }

  private url(path: string): string {
    return `${environment.apiUrl}${path}`;
  }

  get<T>(path: string): Observable<T> {
    return this.http.get<T>(this.url(path), this.options());
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<T>(this.url(path), body, this.options());
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.http.put<T>(this.url(path), body, this.options());
  }

  delete<T>(path: string): Observable<T> {
    return this.http.delete<T>(this.url(path), this.options());
  }
}
