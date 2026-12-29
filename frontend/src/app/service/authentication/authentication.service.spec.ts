import { TestBed } from '@angular/core/testing';

import { testingConfig } from '../../../testing/testing-config';
import { SessionService } from '../session/session.service';
import { AuthenticationService } from './authentication.service';

describe('AuthenticationService', () => {
  let service: AuthenticationService;

  beforeEach(() => {
    TestBed.configureTestingModule(testingConfig);
    service = TestBed.inject(AuthenticationService);
  });

  const useToken = (payload: object) => {
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    const base64url = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    spyOnProperty(TestBed.inject(SessionService), 'token').and.returnValue(`x.${base64url}.x`);
    return base64url;
  };

  it('accepts the token of any username', () => {
    expect(useToken({ username: 'ฟ้า>>???', exp: Date.now() / 1000 + 60 })).toMatch(/[-_]/);
    expect(service.isLoggedIn()).toBeTrue();
  });

  it('refuses a token that has expired', () => {
    useToken({ username: 'a', exp: Date.now() / 1000 - 60 });
    expect(service.isLoggedIn()).toBeFalse();
  });
});
