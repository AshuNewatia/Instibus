'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, MapPin, Search } from 'lucide-react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { Schedule } from '@/types/transit';

interface LocationPickerProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
}

function LocationPicker({
  label,
  value,
  onChange,
  options,
  placeholder,
}: LocationPickerProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const root = useRef<HTMLDivElement>(null);
  const id = useId();

  const matches = options.filter((option) =>
    option.toLowerCase().includes(value.trim().toLowerCase())
  );

  useEffect(() => {
    function close(event: PointerEvent) {
      if (!(event.target instanceof Node) || !root.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener('pointerdown', close);

    return () => {
      document.removeEventListener('pointerdown', close);
    };
  }, []);

  function choose(option: string) {
    onChange(option);
    setOpen(false);
    setActive(-1);
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setOpen(true);

      setActive((index) =>
        Math.min(index + 1, matches.length - 1)
      );
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);

      setActive((index) => Math.max(index - 1, 0));
    }

    if (event.key === 'Escape') {
      setOpen(false);
      setActive(-1);
    }

    if (
      event.key === 'Enter' &&
      open &&
      active >= 0 &&
      matches[active]
    ) {
      event.preventDefault();
      choose(matches[active]);
    }
  }

  return (
    <div ref={root} className="relative">
      <label
        htmlFor={id}
        className="mb-2 block text-xs font-semibold text-slate-300"
      >
        {label}
      </label>

      <div className="flex items-center rounded-xl border border-slate-600 bg-slate-900 px-3 focus-within:border-teal-400 focus-within:ring-2 focus-within:ring-teal-900">
        <MapPin className="mr-2 h-4 w-4 shrink-0 text-teal-300" />

        <input
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={`${id}-options`}
          aria-activedescendant={
            open && active >= 0 && matches[active]
              ? `${id}-option-${active}`
              : undefined
          }
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            onChange(event.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="min-w-0 flex-1 bg-transparent py-3 text-sm text-white outline-none placeholder:text-slate-400"
        />

        <button
          type="button"
          aria-label={`Show ${label.toLowerCase()} options`}
          onClick={() => {
            setOpen(!open);
            setActive(-1);
          }}
          className="rounded p-1 text-slate-400 hover:text-teal-300"
        >
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-slate-600 bg-slate-800 shadow-xl">
          <div className="border-b border-slate-700 px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-400">
            Available locations
          </div>

          <ul
            id={`${id}-options`}
            role="listbox"
            className="max-h-52 overflow-y-auto py-1"
          >
            {matches.map((option, index) => (
              <li
                key={option}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
                onMouseEnter={() => setActive(index)}
                className={`flex cursor-pointer items-center gap-2 px-4 py-2.5 text-sm ${
                  index === active
                    ? 'bg-teal-900 text-teal-100'
                    : 'text-slate-200 hover:bg-slate-700'
                }`}
              >
                <MapPin className="h-4 w-4 shrink-0 text-teal-400" />
                {option}
              </li>
            ))}
          </ul>

          {matches.length === 0 && (
            <p className="px-4 py-3 text-sm text-slate-400">
              No matching locations found.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

interface HeroProps {
  schedules?: Schedule[];
  searchFrom: string;
  setSearchFrom: (value: string) => void;
  searchTo: string;
  setSearchTo: (value: string) => void;
  onSearch: () => void;
}

export default function Hero({
  schedules = [],
  searchFrom,
  setSearchFrom,
  searchTo,
  setSearchTo,
  onSearch,
}: HeroProps) {
  const origins = [
    ...new Set(
      schedules.map((trip) => trip.route_from).filter(Boolean)
    ),
  ].sort();

  const destinations = [
    ...new Set(
      schedules.map((trip) => trip.route_to).filter(Boolean)
    ),
  ].sort();

  return (
    <section className="border-b border-slate-700 bg-slate-900 text-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-12">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-300">
            IIT Indore campus transport
          </p>

          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
            Find your next ride.
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-300 sm:text-base">
            Search for a route and choose a departure from the weekly
            schedule.
          </p>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSearch();
          }}
          aria-label="Search routes"
          className="mt-7 rounded-2xl border border-slate-700 bg-slate-800 p-4 text-white shadow-lg sm:p-5"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold">
              Search routes
            </h2>

            <span className="text-xs text-slate-400">
              Leave blank to see all trips
            </span>
          </div>

          <div className="grid items-end gap-3 md:grid-cols-[1fr_1fr_auto]">
            <LocationPicker
              label="Pickup"
              placeholder="Choose a pickup location"
              value={searchFrom}
              onChange={setSearchFrom}
              options={origins}
            />

            <LocationPicker
              label="Destination"
              placeholder="Choose a destination"
              value={searchTo}
              onChange={setSearchTo}
              options={destinations}
            />

            <button
              type="submit"
              className="flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-7 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
            >
              <Search className="h-4 w-4" />
              Search trips
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
