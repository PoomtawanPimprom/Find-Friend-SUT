import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../config/api.config';
import { SessionService } from '../session/session.service';

@Injectable({
  providedIn: 'root'
})
export class AuthenticationService {

  constructor(private http: HttpClient, private session: SessionService) { }

  signIn(username: string, password: string): Observable<any> {
    return this.http.post<any>(`${API_BASE_URL}/signin`, { username, password });
  }

  signUp(username: string, email: string, password: string): Observable<any> {
    return this.http.post<any>(`${API_BASE_URL}/signup`, { username, email, password });
  }

  isLoggedIn(): boolean {
    const token = this.session.token;
    const expiresAt = token && this.decodeToken(token)?.exp;
    if (!expiresAt) return false;

    const nowInSeconds = Math.floor(Date.now() / 1000);
    return expiresAt > nowInSeconds;
  }

  private decodeToken(token: string): any {
    try {
      // Tokens are written in base64url, which atob does not know. Thai usernames need the difference.
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(payload));
    } catch (error) {
      return null;
    }
  }

}
