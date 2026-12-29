import { findCampusPlace } from './campus-places';

describe('findCampusPlace', () => {
  const cases: [string | null, string | undefined][] = [
    ['อ่างห้วยยาง', 'reservoir'],
    ['อาคารสุรพัฒน์ 2', 'suraphat-2'],
    ['สุรพัฒน์2 ชั้น 3', 'suraphat-2'],
    ['สนามสุรพลากรีฑาสถาน', 'stadium'],
    ['ตลาดม่วนใจ๋ มทส. ประตู  4', 'market'],
    ['อาคารเรียนรวม 1', 'lecture-1'],
    ['อาคารเรียนรวม 12', undefined],
    ['อาคารเรียนรวม 2', undefined],
    ['โรงอาหาร', undefined],
    [null, undefined],
  ];
  for (const [location, id] of cases) {
    it(`"${location}" is ${id ?? 'not on the map'}`, () => expect(findCampusPlace(location)?.id).toBe(id));
  }
});
