import { z } from 'zod';

export const NewsFields = z.object({
  title: z.string().trim().min(1).max(140),
  blurb: z.string().trim().min(1).max(5000),
  date: z.iso.date(),
  to: z.string().trim().max(500).regex(/^\/(?!\/)[^\\\s\p{Cc}]*$/u, 'Use a local path such as /plan').optional(),
  archiveOnly: z.boolean().optional(),
  featured: z.boolean().optional(),
  course: z.string().trim().min(1).max(80).optional(),
});
export const NewsRecord = NewsFields.extend({ id: z.string().min(1) });
export type NewsItem = z.infer<typeof NewsRecord>;

// Original release announcements. Used only until the first admin change.
export const INITIAL_NEWS: NewsItem[] = [
  {
    id: 'y3-spring',
    date: '2026-12-17',
    title: 'Welcome to Y3 - Spring',
    blurb: 'MIS 2, COMMS, ML 3, and BUSI LAW are now on your home screen. Their modules will appear as they’re added.',
  },
  {
    id: 'term-navigation',
    date: '2026-12-17',
    title: 'Find your courses by term',
    blurb: 'Choose a term in the top bar, then select a course to see its modules. All five Fall courses are still available, including MIS.',
  },
  {
    id: 'study-plan',
    date: '2026-11-03',
    title: 'Plan your study sessions',
    blurb: 'Add your exam dates and daily study time to get a plan for each day.',
    to: '/plan',
    archiveOnly: true,
  },
  {
    // replaces the 'bdcc-notebook-quiz-sim' teaser; a new id so learners who dismissed the teaser see it's live
    id: 'bdcc-midterm-mock-exam',
    title: 'Midterm mock exam',
    blurb: 'The midterm, problem for problem, on a smaller dataset: write real Python in your browser against the test cells, or work it out by hand. New data every attempt.',
    course: 'BDCC',
    to: '/m/pandas-select-rows/exam',
    date: '2026-11-03',
    archiveOnly: true,
    featured: true,
  },
];
