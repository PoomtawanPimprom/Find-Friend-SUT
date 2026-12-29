/** A place drawn on the campus map (public/campus/*.svg, 900 x 830 units). */
export interface CampusPlace {
  id: string;
  name: string;
  /** Written forms that mean this place, without spaces. */
  aliases: string[];
  /** Where the tip of the pin goes. */
  pin: { x: number; y: number };
  /** Ellipse that highlights the place. */
  area: { x: number; y: number; rx: number; ry: number };
}

export const CAMPUS_MAP_SIZE = { width: 900, height: 830 };

// Positions are schematic: they follow the drawing, not surveyed coordinates
export const CAMPUS_PLACES: CampusPlace[] = [
  {
    id: 'reservoir', name: 'อ่างห้วยยาง', aliases: ['อ่างห้วยยาง'],
    pin: { x: 171, y: 664 }, area: { x: 150, y: 738, rx: 226, ry: 162 }
  },
  {
    id: 'stadium', name: 'สนามสุรพลากรีฑาสถาน', aliases: ['สุรพลากรีฑาสถาน'],
    pin: { x: 716, y: 228 }, area: { x: 721, y: 295, rx: 146, ry: 98 }
  },
  {
    id: 'lecture-1', name: 'อาคารเรียนรวม 1', aliases: ['เรียนรวม1'],
    pin: { x: 473, y: 461 }, area: { x: 475, y: 512, rx: 116, ry: 82 }
  },
  {
    id: 'suraphat-2', name: 'อาคารสุรพัฒน์ 2', aliases: ['สุรพัฒน์2'],
    pin: { x: 410, y: 266 }, area: { x: 412, y: 310, rx: 100, ry: 76 }
  },
  {
    id: 'market', name: 'ตลาดม่วนใจ๋', aliases: ['ม่วนใจ๋'],
    pin: { x: 756, y: 635 }, area: { x: 768, y: 690, rx: 140, ry: 86 }
  },
];

/** The place on the map that a free-text event location refers to, if any. */
export function findCampusPlace(location: string | null | undefined): CampusPlace | undefined {
  const text = (location ?? '').replace(/\s+/g, '');
  return CAMPUS_PLACES.find(place => place.aliases.some(alias => {
    const start = text.indexOf(alias);
    // "อาคารเรียนรวม 1" must not match "อาคารเรียนรวม 12"
    return start >= 0 && !/^\d/.test(text.slice(start + alias.length));
  }));
}
