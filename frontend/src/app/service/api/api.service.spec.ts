import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { testingConfig } from '../../../testing/testing-config';
import { SessionService } from '../session/session.service';
import { ApiService } from './api.service';

describe('ApiService', () => {
  let api: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule(testingConfig);
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  it('asks to sign in once when the token is refused', () => {
    let token: string | null = 'old';
    const session = TestBed.inject(SessionService);
    spyOnProperty(session, 'token').and.callFake(() => token);
    spyOn(session, 'clear').and.callFake(() => token = null);
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    const errors: number[] = [];
    for (const path of ['/a', '/b']) api.get(path).subscribe({ error: ({ status }) => errors.push(status) });
    http.match(() => true).forEach(request => request.flush(null, { status: 401, statusText: 'x' }));
    expect(errors).toEqual([401, 401]);
    expect(navigate).toHaveBeenCalledOnceWith(['/login'], { queryParams: { next: '/', expired: 1 } });
  });

  it('keeps the new session when a request of the old one fails late', () => {
    let token = 'old';
    const session = TestBed.inject(SessionService);
    spyOnProperty(session, 'token').and.callFake(() => token);
    const clear = spyOn(session, 'clear');
    const navigate = spyOn(TestBed.inject(Router), 'navigate');
    const failed = jasmine.createSpy();
    api.get('/slow').subscribe({ error: failed });
    token = 'new';
    http.expectOne(() => true).flush(null, { status: 401, statusText: 'x' });
    expect(failed).toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('gives up on a page that never loads', () => {
    jasmine.clock().install();
    const failed = jasmine.createSpy();
    api.get('/slow').subscribe({ error: failed });
    jasmine.clock().tick(29_000);
    expect(failed).not.toHaveBeenCalled();
    jasmine.clock().tick(2_000);
    expect(failed).toHaveBeenCalled();
    jasmine.clock().uninstall();
  });

  it('is fine with removing what is gone, but not with other failures', () => {
    const removed = jasmine.createSpy();
    const failed = jasmine.createSpy();
    for (const path of ['/gone', '/broken']) api.remove(path).subscribe({ next: removed, error: failed });
    const [gone, broken] = http.match({ method: 'DELETE' });
    gone.flush(null, { status: 404, statusText: 'x' });
    broken.flush(null, { status: 500, statusText: 'x' });
    expect(removed).toHaveBeenCalledTimes(1);
    expect(failed).toHaveBeenCalledTimes(1);
  });
});
