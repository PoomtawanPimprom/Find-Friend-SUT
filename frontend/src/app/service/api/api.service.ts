import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, Observable, of, throwError, timeout } from 'rxjs';
import { API_BASE_URL } from '../../config/api.config';
import { SessionService } from '../session/session.service';

const GET_TIMEOUT_MS = 30_000;

/** HTTP access to the backend for requests that carry the user's token. */
@Injectable({
  providedIn: 'root'
})
export class ApiService {

  constructor(private http: HttpClient, private session: SessionService, private router: Router) { }

  get<T>(path: string): Observable<T> {
    // Pages offer to try again, which is better than loading forever
    return this.watch(this.http.get<T>(this.url(path), this.options()).pipe(timeout(GET_TIMEOUT_MS)));
  }

  post<T>(path: string, body: unknown): Observable<T> {
    return this.watch(this.http.post<T>(this.url(path), body, this.options()));
  }

  put<T>(path: string, body: unknown): Observable<T> {
    return this.watch(this.http.put<T>(this.url(path), body, this.options()));
  }

  delete<T>(path: string): Observable<T> {
    return this.watch(this.http.delete<T>(this.url(path), this.options()));
  }

  /** Like `delete`, but also succeeds when it was gone already, for example deleted in another tab. */
  remove(path: string): Observable<any> {
    return this.delete<any>(path).pipe(
      catchError(error => error.status === 404 ? of(null) : throwError(() => error))
    );
  }

  /** Asks to sign in again when the backend no longer accepts the token. */
  private watch<T>(request: Observable<T>): Observable<T> {
    const { token } = this.session;
    return request.pipe(catchError(error => {
      // Several requests can fail at once, but only the first one still finds the token.
      // A slow one can fail after the user signed in again, and must not end the new session.
      if (error.status === 401 && token && token === this.session.token) {
        this.session.clear();
        this.router.navigate(['/login'], { queryParams: { next: this.router.url, expired: 1 } });
      }
      return throwError(() => error);
    }));
  }

  private url(path: string): string {
    return `${API_BASE_URL}${path}`;
  }

  private options(): { headers: HttpHeaders } {
    return {
      headers: new HttpHeaders({
        'Authorization': `Bearer ${this.session.token}`,
        'Content-Type': 'application/json'
      })
    };
  }
}
