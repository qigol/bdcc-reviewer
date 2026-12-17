import type { Term } from '../modules/courseGroups';

export function TermBanner({ term }: { term: Term }) {
  const fall = term.name.endsWith('Fall');
  const [far, middle, near, tree, sun] = fall
    ? ['#fbd49a','#f4ae66','#d97246','#92462e','#ffb43f']
    : ['#a6e1d4','#63c4ae','#309c8b','#17635e','#ffce63'];
  const count = term.courses.reduce((n, g) => n + g.modules.length, 0);
  return (
    <div className={`relative mb-3 flex h-20 items-center overflow-hidden rounded-xl px-5 ${fall
      ? 'bg-[#fff0d9] text-[#92462e] dark:bg-[#39271f] dark:text-orange-200'
      : 'bg-[#def5ee] text-[#17635e] dark:bg-[#153632] dark:text-teal-200'}`}>
      <svg aria-hidden className="absolute bottom-0 right-0 h-12 w-[52%] sm:h-20 sm:w-[65%] dark:brightness-75" viewBox="0 0 760 80" preserveAspectRatio="xMaxYMax slice">
        <circle cx="516" cy="44" r="29" fill={sun} />
        <path fill="white" opacity=".8" d="M350 28q4-9 15-6q11-18 25-2q12-3 16 8zM598 19q6-8 13-6q10-14 20 0q9-2 13 6z"/>
        <path fill={far} d="M0 80Q105 76 200 53T383 50Q465 76 587 40T760 30V80Z"/>
        <path fill={middle} d="M140 80Q253 77 326 49T494 55Q575 82 664 45T760 32V80Z"/>
        <path fill={near} d="M250 80Q341 44 461 69T665 53Q718 32 760 43V80Z"/>
        <g stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round">
          <path d="M427 22q5 0 7 4q3-5 8-5m7-8q3 0 5 3q2-4 6-4m-53 22q4 0 5 3q2-4 6-4"/>
        </g>
        {[ [334,70,.55],[358,66,.8],[580,79,.52],[600,76,.78],[649,67,.66],[678,59,1],[714,54,.72],[735,54,.94] ].map(([x,y,k],i) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
            <path fill={i%3 === 0 ? tree : fall ? '#ed8734' : '#ffabb3'} d="M0 -51C-7 -51 -17 -30 -16 -19C-15 -3 15 -4 16 -19C17 -30 7 -51 0 -51"/>
            <path d="M0 0V-36M0 -18l9 -9M0 -23l-7 -7" fill="none" stroke={i%3 === 0 ? near : tree} strokeWidth="2"/>
          </g>
        ))}
      </svg>
      <div className="relative">
        <h2 className="text-xl font-bold tracking-tight">{term.name}</h2>
        <p className="text-sm">{term.courses.length} course{term.courses.length === 1 ? '' : 's'} · {count} module{count === 1 ? '' : 's'}</p>
      </div>
    </div>
  );
}
