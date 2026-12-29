import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';

import { testingConfig } from '../../testing/testing-config';
import { SessionService } from '../service/session/session.service';
import { AuthGuard } from './auth.guard';

describe('AuthGuard', () => {
  const open = (token: string | null) => {
    TestBed.configureTestingModule(testingConfig);
    const session = TestBed.inject(SessionService);
    spyOnProperty(session, 'token').and.returnValue(token);
    spyOn(session, 'clear');
    const state = { url: '/event/info/a?x=1' } as RouterStateSnapshot;
    return String(TestBed.inject(AuthGuard).canActivate({} as ActivatedRouteSnapshot, state));
  };

  it('remembers the page for after signing in', () => expect(open(null)).toBe('/login?next=%2Fevent%2Finfo%2Fa%3Fx%3D1'));

  it('says when the session has ended', () => expect(open('x.e30.x')).toContain('&expired=1'));
});
