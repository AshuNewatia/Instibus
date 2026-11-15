import { Code2, GraduationCap } from 'lucide-react';

interface Developer {
  name: string;
  initials: string;
  role: string;
}

const developers: Developer[] = [
  {
    name: 'Ashu Newatia',
    initials: 'AN',
    role: 'Developer',
  },
  {
    name: 'Yadav Harshil Kishorbhai',
    initials: 'YH',
    role: 'Developer',
  },
  {
    name: 'Abhishek Hadke',
    initials: 'AH',
    role: 'Developer',
  },
  {
    name: 'Atharva Kulkarni',
    initials: 'AK',
    role: 'Developer',
  },
];

export default function Developers() {
  return (
    <footer className="border-t border-line bg-surface text-ink">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        {/* Section heading */}
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-accent">
            <Code2 className="h-5 w-5" />

            <p className="text-xs font-bold uppercase tracking-[0.18em]">
              The team behind InstiBus
            </p>
          </div>

          <h2 className="mt-3 font-heading text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Meet the developers
          </h2>

          <p className="mt-2 text-base leading-6 text-muted">
            The team behind the InstiBus campus transit portal.
          </p>
        </div>

        {/* Developer cards */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {developers.map((developer) => (
            <article
              key={developer.name}
              className="group rounded-2xl border border-line bg-background p-5 transition hover:border-accent"
            >
              {/* Avatar */}
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-accent-soft font-heading text-lg font-bold text-accent">
                {developer.initials}
              </div>

              {/* Name and role */}
              <h3 className="mt-5 font-heading text-base font-bold leading-snug text-ink">
                {developer.name}
              </h3>

              <p className="mt-1 text-sm font-semibold text-accent">
                {developer.role}
              </p>

              {/* Institute */}
              <div className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-sm text-muted">
                <GraduationCap className="h-4 w-4 text-muted" />
                <span>IIT Indore</span>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-10 border-t border-line pt-5">
          <p className="text-sm text-muted">
            InstiBus Transit · IIT Indore
          </p>
        </div>
      </div>
    </footer>
  );
}
