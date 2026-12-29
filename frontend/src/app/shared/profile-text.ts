import { userInterface } from '../interfaces/user.model';

/** Example: "สาขาวิชานิเทศศาสตร์ สำนักวิชาเทคโนโลยีสังคม". Users without a major enter "-". */
export function studyText({ major, institute }: Pick<userInterface, 'major' | 'institute'>): string {
  const hasMajor = !!major && major.trim() !== '-';
  return [hasMajor ? `สาขาวิชา${major}` : '', institute].filter(Boolean).join(' ');
}

/** Links to the profiles the user filled in. */
export function contactLinks(user: Pick<userInterface, 'facebook' | 'instagram' | 'tiktok'>): { label: string; url: string }[] {
  return [
    { label: 'Facebook', url: user.facebook },
    { label: 'Instagram', url: user.instagram },
    { label: 'TikTok', url: user.tiktok },
  ].filter(({ url }) => url?.trim()).map(({ label, url }) => ({ label, url: toWebAddress(url.trim()) }));
}

/** Without "https://" the browser would look for the page on this site. */
function toWebAddress(address: string): string {
  return /^https?:\/\//i.test(address) ? address : `https://${address}`;
}
