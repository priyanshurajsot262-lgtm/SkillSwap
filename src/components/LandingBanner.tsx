import React, { useEffect, useState } from 'react';
import { Check, Pencil, RotateCcw } from 'lucide-react';
import { Member } from '../types/skillswap';
import { ThornStar } from './AcidMotifs';

interface LandingBannerProps {
  member: Member;
  balance: number;
  activeBookingsCount: number;
  completedTaughtCount: number;
  rollNumber: string;
  onUpdateRollNumber: (rollNumber: string) => void;
  onResetDemo: () => void;
}

export const LandingBanner: React.FC<LandingBannerProps> = ({
  member,
  balance,
  activeBookingsCount,
  completedTaughtCount,
  rollNumber,
  onUpdateRollNumber,
  onResetDemo,
}) => {
  const [editingRoll, setEditingRoll] = useState(false);
  const [draftRoll, setDraftRoll] = useState(rollNumber);

  useEffect(() => {
    setDraftRoll(rollNumber);
  }, [rollNumber]);

  const handleSaveRoll = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftRoll.trim()) {
      onUpdateRollNumber(draftRoll.trim());
    } else {
      setDraftRoll(rollNumber);
    }
    setEditingRoll(false);
  };

  return (
    <section className="relative overflow-hidden border-b border-white/20 bg-black/50">
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:py-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          {/* Left Asymmetric Distorted Typography Hero */}
          <div className="relative space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 font-mono text-xs uppercase tracking-widest">
              <span className="inline-flex items-center gap-1.5 text-[#00F0FF]">
                <ThornStar className="h-3.5 w-3.5 text-[#FF00FF]" />
                Peer Skill Exchange
              </span>
              <span aria-hidden="true" className="text-white/30">/</span>
              {!editingRoll ? (
                <span className="inline-flex items-center gap-2 border border-[#CCFF00] bg-[#CCFF00]/10 px-2.5 py-1 font-mono font-bold text-[#CCFF00] shadow-[0_0_16px_rgba(204,255,0,0.25)]">
                  ROLL NO: {rollNumber}
                  <button
                    type="button"
                    onClick={() => {
                      setDraftRoll(rollNumber);
                      setEditingRoll(true);
                    }}
                    aria-label="Edit roll number"
                    title="Edit roll number"
                    className="rounded p-0.5 text-[#CCFF00] transition-transform hover:scale-110"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                </span>
              ) : (
                <form onSubmit={handleSaveRoll} className="inline-flex items-center gap-1.5">
                  <label htmlFor="roll-number-input" className="sr-only">
                    Roll Number
                  </label>
                  <input
                    id="roll-number-input"
                    type="text"
                    maxLength={24}
                    value={draftRoll}
                    onChange={(e) => setDraftRoll(e.target.value)}
                    className="h-7 w-32 border border-[#CCFF00] bg-black px-2 font-mono text-xs font-bold text-[#CCFF00] focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    aria-label="Save roll number"
                    className="inline-flex h-7 items-center bg-[#CCFF00] px-2.5 text-xs font-bold text-black"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </form>
              )}
            </div>

            <div className="relative pt-1">
              {/* Oversized Outline Layer behind primary title */}
              <div
                aria-hidden="true"
                className="acid-outline-text pointer-events-none select-none whitespace-nowrap font-display text-3xl font-black uppercase italic leading-[0.9] tracking-[-0.06em] opacity-35 min-[400px]:text-5xl sm:text-7xl"
              >
                Time Credit
              </div>
              <h1 className="acid-chromatic -mt-3 min-[400px]:-mt-5 sm:-mt-7 font-display text-3xl font-black uppercase italic leading-[0.95] tracking-[-0.04em] text-white min-[400px]:text-4xl sm:text-6xl">
                Teach 1 Hour.
                <span className="block text-[#CCFF00] skew-x-[-6deg]">Learn 1 Hour.</span>
              </h1>
            </div>

            <p className="max-w-xl text-sm text-zinc-300">
              Active operator:{' '}
              <strong className="font-bold text-white">{member.name}</strong>
              <span className="mx-2 text-[#FF00FF]" aria-hidden="true">//</span>
              <span className="text-[#00F0FF]">{member.major}</span>
              <span className="mx-2 text-[#FF00FF]" aria-hidden="true">//</span>
              <span className="text-zinc-400">{member.year}</span>
            </p>
          </div>

          {/* Right Liquid Chrome Amoeba Container + Actions */}
          <div className="lg:col-span-5">
            <div className="liquid-card p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#00F0FF]">
                    Wallet Telemetry
                  </p>
                  <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-[#CCFF00] sm:text-5xl">
                    {balance}
                    <span className="ml-2 text-base font-semibold text-white">CR</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onResetDemo}
                  className="chrome-btn inline-flex h-10 items-center gap-1.5 rounded-[12px_20px_10px_18px] px-4 text-xs font-extrabold uppercase tracking-wider text-black whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-black" />
                  <span>Reset Demo</span>
                </button>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-white/15 pt-4">
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                    Active Bookings
                  </dt>
                  <dd className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-white">
                    {activeBookingsCount}
                    <span className="text-sm text-[#FF00FF]">/3</span>
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                    Sessions Taught
                  </dt>
                  <dd className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-white">
                    {completedTaughtCount}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
