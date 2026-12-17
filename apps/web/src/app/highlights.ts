/** Dashboard banner: new features and highlighted modules. Newest first; an entry without `to` shows as a teaser. */
export interface Highlight {
  /** stable: dismissals are remembered by id */
  id: string;
  title: string;
  blurb: string;
  /** shown only when this course is installed */
  course?: string;
  to?: string;
  badge: 'New' | 'Coming soon' | 'Today';
  /** Christmas styling (see christmas/banner.ts) */
  festive?: boolean;
}
