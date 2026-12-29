import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of, shareReplay } from 'rxjs';
import { ApiService } from '../api/api.service';

/** Profile pictures. They are large, so each is asked for once, and only when it is shown. */
@Injectable({
  providedIn: 'root'
})
export class PictureService {
  private api = inject(ApiService);
  private pictures = new Map<string, Observable<string>>();

  /** Empty when there is no picture. */
  get(userId: string): Observable<string> {
    let picture = this.pictures.get(userId);
    if (!picture) {
      picture = this.api.get<{ image?: string }>(`/user/image/${userId}`).pipe(
        map(({ image }) => image || ''),
        catchError(() => {
          this.pictures.delete(userId);
          return of('');
        }),
        shareReplay(1)
      );
      this.pictures.set(userId, picture);
    }
    return picture;
  }

  set(userId: string, picture: string): void {
    this.pictures.set(userId, of(picture));
  }
}
