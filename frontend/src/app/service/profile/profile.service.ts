import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { userInterface } from '../../interfaces/user.model';
import { ApiService } from '../api/api.service';

@Injectable({
  providedIn: 'root'
})
export class ProfileService {

  constructor(private api: ApiService) { }

  getUserByObjectId(objectId: string): Observable<userInterface> {
    return this.api.get<userInterface>(`/user/userData/${objectId}`);
  }

  updateUserByObjectId(objectId: string, user: any): Observable<userInterface> {
    return this.api.put<userInterface>(`/user/${objectId}`, user);
  }

}
