import { userInterface } from '../interfaces/user.model';

/** Menu entry that turns the institute filter off. */
export const ALL_INSTITUTES = 'เพื่อนทั้งหมด';

export const INSTITUTE_MENU = [
  { name: ALL_INSTITUTES, icon: 'bi-grid' },
  { name: 'สำนักวิชาวิทยาศาสตร์', icon: 'bi-thermometer' },
  { name: 'สำนักวิชาเทคโนโลยีสังคม', icon: 'bi-people' },
  { name: 'สำนักวิชาเทคโนโลยีการเกษตร', icon: 'bi-tree' },
  { name: 'สำนักวิชาวิศวกรรมศาสตร์', icon: 'bi-gear' },
  { name: 'สำนักวิชาแพทยศาสตร์', icon: 'bi-heart-pulse' },
  { name: 'สำนักวิชาพยาบาลศาสตร์', icon: 'bi-hospital' },
  { name: 'สำนักวิชาทันตแพทยศาสตร์', icon: 'bi-journal-medical' },
  { name: 'สำนักวิชาสาธารณสุขศาสตร์', icon: 'bi-shield-plus' },
  { name: 'สำนักวิชาศาสตร์และศิลป์ดิจิทัล', icon: 'bi-laptop' },
];

/** True when the user belongs to the institute and the name contains the search text (case-insensitive). */
export function matchesUserFilter(user: userInterface, institute: string, search: string): boolean {
  const matchesInstitute = institute === ALL_INSTITUTES || user.institute === institute;
  const matchesSearch = !search || user.name.toLowerCase().includes(search.toLowerCase());
  return matchesInstitute && matchesSearch;
}
