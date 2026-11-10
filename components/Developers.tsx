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
    <footer className="border-t border-slate-700 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        {/* Section heading */}
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-teal-300">
            <Code2 className="h-5 w-5" />

            <p className="text-xs font-bold uppercase tracking-[0.18em]">
              The team behind InstiBus
            </p>
          </div>

          <h2 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl">
            Meet the developers
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            The team behind the InstiBus campus transit portal.
          </p>
        </div>

        {/* Developer cards */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {developers.map((developer) => (
            <article
              key={developer.name}
              className="group rounded-2xl border border-slate-700 bg-slate-900 p-5 transition duration-300 hover:-translate-y-1 hover:border-teal-500 hover:shadow-lg hover:shadow-teal-950/30"
            >
              {/* Avatar */}
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-teal-700/50 bg-teal-950 text-lg font-black text-teal-300">
                {developer.initials}
              </div>

              {/* Name and role */}
              <h3 className="mt-5 text-base font-extrabold leading-snug text-white">
                {developer.name}
              </h3>

              <p className="mt-1 text-sm font-semibold text-teal-300">
                {developer.role}
              </p>

              {/* Institute */}
              <div className="mt-5 flex items-center gap-2 border-t border-slate-700 pt-4 text-xs text-slate-400">
                <GraduationCap className="h-4 w-4 text-slate-500" />
                <span>IIT Indore</span>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-10 border-t border-slate-800 pt-5">
          <p className="text-xs text-slate-500">
            InstiBus Transit · IIT Indore
          </p>
        </div>
      </div>
    </footer>
  );
}
