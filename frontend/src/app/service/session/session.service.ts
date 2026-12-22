import { Injectable } from '@angular/core';

export interface SessionData {
  token: string;
  _id: string;
  userId: string;
  username: string;
}

const SESSION_KEYS: (keyof SessionData)[] = ['token', '_id', 'userId', 'username'];
const REMEMBERED_USERNAME_KEY = 'rememberedUsername';

/** The only place that reads or writes localStorage. Everything reads as null during server-side rendering. */
@Injectable({
  providedIn: 'root'
})
export class SessionService {

  get token(): string | null {
    return this.read('token');
  }

  /** Mongo ObjectId of the logged-in user (not the numeric userId). */
  get userObjectId(): string | null {
    return this.read('_id');
  }

  get username(): string | null {
    return this.read('username');
  }

  get rememberedUsername(): string | null {
    return this.read(REMEMBERED_USERNAME_KEY);
  }

  start(session: SessionData): void {
    SESSION_KEYS.forEach(key => this.write(key, session[key]));
  }

  clear(): void {
    SESSION_KEYS.forEach(key => this.write(key, null));
  }

  rememberUsername(username: string | null): void {
    this.write(REMEMBERED_USERNAME_KEY, username);
  }

  private read(key: string): string | null {
    return this.isBrowser() ? localStorage.getItem(key) : null;
  }

  private write(key: string, value: string | null): void {
    if (!this.isBrowser()) return;
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  }

  private isBrowser(): boolean {
    return typeof window !== 'undefined';
  }
}
