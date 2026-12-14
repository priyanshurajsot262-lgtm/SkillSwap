import React from 'react';
import { AppTab, Member } from '../types/skillswap';
import { ThornStar } from './AcidMotifs';

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  members: Member[];
  activeMemberId: string;
  onSelectMember: (memberId: string) => void;
  getBalance: (memberId: string) => number;
  activeBookingsCount: number;
  pendingMentorCompletions: number;
}

const NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'wallet', label: 'Credit Wallet' },
  { id: 'sessions', label: 'My Sessions' },
  { id: 'mentor', label: 'Mentor Desk' },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  members,
  activeMemberId,
  onSelectMember,
  getBalance,
  activeBookingsCount,
  pendingMentorCompletions,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-white/20 bg-black/90 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
        {/* Zone 1: Distorted Syne Wordmark with Chromatic Aberration */}
        <button
          type="button"
          onClick={() => onSelectTab('marketplace')}
          className="group relative flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#CCFF00]"
        >
          <ThornStar className="h-4 w-4 sm:h-5 sm:w-5 text-[#CCFF00] transition-transform duration-300 group-hover:rotate-45" />
          <span className="acid-chromatic font-display text-lg font-extrabold uppercase italic tracking-[-0.05em] text-white sm:text-2xl xl:text-3xl">
            SkillSwap
          </span>
        </button>

        {/* Zone 2: 4 single-line Acid navigation tabs (Desktop >= 1024px) */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1.5 xl:gap-3">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const countHint =
              item.id === 'sessions' && activeBookingsCount > 0
                ? `${activeBookingsCount}`
                : item.id === 'mentor' && pendingMentorCompletions > 0
                  ? `${pendingMentorCompletions}`
                  : '';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`whitespace-nowrap shrink-0 px-2.5 xl:px-3.5 py-2 text-[11px] xl:text-xs font-extrabold uppercase tracking-wider transition-all duration-200 ${
                  isActive
                    ? 'chrome-btn rounded-[14px_24px_12px_22px] text-black shadow-[0_0_20px_rgba(204,255,0,0.45)]'
                    : 'border border-transparent text-zinc-300 hover:border-[#00F0FF]/50 hover:text-[#CCFF00]'
                }`}
              >
                {item.label}
                {countHint ? ` [${countHint}]` : ''}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Member Switcher Dropdown */}
        <div className="flex min-w-0 flex-1 items-center justify-end lg:flex-none">
          <label htmlFor="member-switcher" className="sr-only">
            Switch demo member
          </label>
          <select
            id="member-switcher"
            value={activeMemberId}
            onChange={(e) => onSelectMember(e.target.value)}
            className="h-9 sm:h-10 w-full max-w-[148px] min-[400px]:max-w-[190px] sm:max-w-[240px] lg:max-w-[205px] xl:max-w-[260px] truncate rounded-[14px_22px_10px_20px] border-2 border-[#CCFF00]/80 bg-[#0A0A0A] px-2.5 sm:px-3 font-mono text-[11px] sm:text-xs font-semibold text-white shadow-[0_0_16px_rgba(204,255,0,0.2)] transition-colors hover:border-[#00F0FF] focus:border-[#FF00FF] focus:outline-none"
          >
            {members.map((member) => (
              <option key={member.id} value={member.id} className="bg-black text-white">
                {member.name} · {getBalance(member.id)} CR
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mobile & Tablet navigation strip (< 1024px): 2x2 grid below 640px, single row 640px–1023px */}
      <nav
        aria-label="Mobile navigation"
        className="grid grid-cols-2 sm:flex sm:items-center sm:justify-between gap-1.5 sm:gap-2 border-t border-white/15 px-3 py-2 sm:px-6 lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          const countHint =
            item.id === 'sessions' && activeBookingsCount > 0
              ? `${activeBookingsCount}`
              : item.id === 'mentor' && pendingMentorCompletions > 0
                ? `${pendingMentorCompletions}`
                : '';

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`whitespace-nowrap rounded-md px-2.5 py-1.5 sm:flex-1 text-center text-[11px] font-bold uppercase tracking-wider transition-all ${
                isActive
                  ? 'bg-[#CCFF00] text-black shadow-[0_0_12px_rgba(204,255,0,0.45)]'
                  : 'border border-white/15 bg-[#0A0A0A] text-zinc-200'
              }`}
            >
              {item.label}
              {countHint ? ` [${countHint}]` : ''}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
