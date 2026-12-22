import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../config/api.config';
import { SessionService } from '../session/session.service';

/** HTTP access to the backend for requests that carry the user's token. */
@Injectable({
  providedIn: 'root'
})
export class ApiService {

  constructor(private http: HttpClient, private session: SessionService) { }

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
