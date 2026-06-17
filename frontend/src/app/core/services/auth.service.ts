import { Injectable, signal } from '@angular/core';
import {
  CognitoUserPool,
  CognitoUser,
  AuthenticationDetails,
  CognitoUserSession,
} from 'amazon-cognito-identity-js';
import { environment } from '../../../environments/environment';

export type UserRole = 'barber' | 'client';

export interface AuthUser {
  sub: string;
  email: string;
  name: string;
  role: UserRole;
  entityId: string; // barberId pentru frizeri, clientId pentru clienti
  barberId?: string; // pentru clienti
  token: string;
}

const ROLE_STORAGE_KEY = 'rezervari.auth.role';

const barberPool = new CognitoUserPool({
  UserPoolId: environment.barberCognito.userPoolId,
  ClientId: environment.barberCognito.userPoolClientId,
});

const clientPool = new CognitoUserPool({
  UserPoolId: environment.clientCognito.userPoolId,
  ClientId: environment.clientCognito.userPoolClientId,
});

function poolFor(role: UserRole): CognitoUserPool {
  return role === 'barber' ? barberPool : clientPool;
}

function userFromSession(role: UserRole, fallbackEmail: string, session: CognitoUserSession): AuthUser {
  const payload = session.getIdToken().payload as Record<string, string>;
  return {
    sub: payload['sub'],
    email: payload['email'] ?? fallbackEmail,
    name: payload['name'] ?? '',
    role,
    entityId: role === 'barber' ? payload['custom:barberId'] : payload['custom:clientId'],
    barberId: role === 'client' ? payload['custom:barberId'] : undefined,
    token: session.getIdToken().getJwtToken(),
  };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly currentUser = signal<AuthUser | null>(null);

  private login(role: UserRole, email: string, password: string): Promise<AuthUser> {
    return new Promise((resolve, reject) => {
      const cognitoUser = new CognitoUser({ Username: email, Pool: poolFor(role) });
      const authDetails = new AuthenticationDetails({ Username: email, Password: password });

      cognitoUser.authenticateUser(authDetails, {
        onSuccess: (session) => {
          const user = userFromSession(role, email, session);
          this.currentUser.set(user);
          localStorage.setItem(ROLE_STORAGE_KEY, role);
          resolve(user);
        },
        onFailure: (err) => reject(new Error(err?.message ?? 'Autentificare invalida')),
      });
    });
  }

  loginBarber(email: string, password: string): Promise<AuthUser> {
    return this.login('barber', email, password);
  }

  loginClient(email: string, password: string): Promise<AuthUser> {
    return this.login('client', email, password);
  }

  logout(): void {
    const role = this.currentUser()?.role;
    if (role) poolFor(role).getCurrentUser()?.signOut();
    localStorage.removeItem(ROLE_STORAGE_KEY);
    this.currentUser.set(null);
  }

  // Reincarca sesiunea Cognito existenta (cookie/local storage al SDK-ului) la pornirea aplicatiei.
  loadFromStorage(): Promise<void> {
    const role = localStorage.getItem(ROLE_STORAGE_KEY) as UserRole | null;
    if (!role) return Promise.resolve();

    const cognitoUser = poolFor(role).getCurrentUser();
    if (!cognitoUser) return Promise.resolve();

    return new Promise((resolve) => {
      cognitoUser.getSession((err: Error | null, session: CognitoUserSession | null) => {
        if (err || !session || !session.isValid()) {
          localStorage.removeItem(ROLE_STORAGE_KEY);
          resolve();
          return;
        }
        this.currentUser.set(userFromSession(role, cognitoUser.getUsername(), session));
        resolve();
      });
    });
  }

  isLoggedIn(): boolean {
    return this.currentUser() !== null;
  }

  getToken(): string | null {
    return this.currentUser()?.token ?? null;
  }
}
