import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { answerCampus, event, ME, user } from '../../../testing/campus-data';
import { testingConfig } from '../../../testing/testing-config';
import { SessionService } from '../session/session.service';
import { CampusService, Person } from './campus.service';

describe('CampusService', () => {
  let service: CampusService;
  let http: HttpTestingController;
  let people: Person[] | undefined;

  const summary = () => people!.map(({ user, relation, plans }) =>
    [user._id, relation, plans.map(({ event }) => event._id)]);

  beforeEach(() => {
    jasmine.clock().install().mockDate(new Date(2027, 0, 13, 12));
    TestBed.configureTestingModule(testingConfig);
    spyOnProperty(TestBed.inject(SessionService), 'userObjectId').and.returnValue(ME);
    service = TestBed.inject(CampusService);
    http = TestBed.inject(HttpTestingController);
    people = undefined;
  });

  afterEach(() => jasmine.clock().uninstall());

  it('tells how each person relates to the user and where they go in the next seven days', () => {
    service.loadPeople().subscribe(result => people = result);
    answerCampus(http, {
      users: ['a', 'b', 'c', 'd', ME].map(id => user(id)),
      events: [
        event('late', '', new Date(2027, 0, 20, 9), 'a'),
        event('sun', '', new Date(2027, 0, 17, 9), 'a'),
        event('started', '', new Date(2027, 0, 13, 9), 'a'),
        event('fri', '', new Date(2027, 0, 15, 9), 'b'),
      ],
      joined: [{ member: 'a', eventId: 'fri' }, { member: 'b', eventId: 'fri' }, { member: 'gone', eventId: 'sun' }],
      friends: [{ userId1: user('a'), userId2: user(ME) }, { userId1: null, userId2: user(ME) }],
      requests: [{ userId1: user(ME), userId2: user('b') }],
      sent: [{ userId1: user('c'), userId2: user(ME) }],
    });
    expect(summary()).toEqual([
      ['a', 'friend', ['fri', 'sun']], ['b', 'request', ['fri']], ['c', 'sent', []], ['d', 'none', []], [ME, 'none', []]
    ]);
  });

  it('takes "not found" as no friends and no requests', () => {
    service.loadPeople().subscribe(result => people = result);
    answerCampus(http, { users: [user('a')] });
    expect(summary()).toEqual([['a', 'none', []]]);
  });
});
