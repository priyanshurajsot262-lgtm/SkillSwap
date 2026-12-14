import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CalendarClock, CheckCircle2, Search, X } from 'lucide-react';
import {
  formatSlotTime,
  getMemberById,
  getOfferRatingStats,
  getOpenSlots,
} from '../engine/skillswapEngine';
import {
  Booking,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
  SortOption,
} from '../types/skillswap';
import { ThornStar } from './AcidMotifs';

interface MarketplaceViewProps {
  state: SkillSwapState;
  activeBalance: number;
  nowMs: number;
  onBookSlot: (offerId: string, slotId: string) => { booking: Booking | null; error: string | null };
}

const CATEGORIES: ('All' | SkillCategory)[] = [
  'All',
  'Programming',
  'Design',
  'Languages',
  'Music',
  'Academics',
  'Communication',
];

const LEVELS: ('All' | SkillLevel)[] = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({
  state,
  activeBalance,
  nowMs,
  onBookSlot,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | SkillCategory>('All');
  const [selectedLevel, setSelectedLevel] = useState<'All' | SkillLevel>('All');
  const [sortBy, setSortBy] = useState<SortOption>('rating_desc');

  const [activeOfferId, setActiveOfferId] = useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const activeOffer = useMemo(
    () => state.offers.find((o) => o.id === activeOfferId) ?? null,
    [state.offers, activeOfferId]
  );

  // Close modal if active member changes so stale member state never persists
  useEffect(() => {
    setActiveOfferId(null);
    setSelectedSlotId(null);
    setModalError(null);
    setConfirmedBooking(null);
  }, [state.activeMemberId]);

  // Close modal on Escape key
  useEffect(() => {
    if (!activeOfferId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveOfferId(null);
        setSelectedSlotId(null);
        setModalError(null);
        setConfirmedBooking(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeOfferId]);

  const recommendedOffers = useMemo(() => {
    const memberBookings = state.bookings.filter((b) => b.learnerId === state.activeMemberId);
    if (memberBookings.length === 0) return [];
    const bookedCategories = new Set(memberBookings.map((b) => b.category));
    const bookedOfferIds = new Set(memberBookings.map((b) => b.offerId));
    return state.offers
      .filter(
        (offer) =>
          offer.mentorId !== state.activeMemberId &&
          bookedCategories.has(offer.category) &&
          !bookedOfferIds.has(offer.id) &&
          getOpenSlots(offer, nowMs).length > 0
      )
      .slice(0, 3);
  }, [state.bookings, state.offers, state.activeMemberId, nowMs]);

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = state.offers.filter((offer) => {
      if (selectedCategory !== 'All' && offer.category !== selectedCategory) return false;
      if (selectedLevel !== 'All' && offer.level !== selectedLevel) return false;

      if (q) {
        const mentorName = getMemberById(state, offer.mentorId)?.name.toLowerCase() ?? '';
        const matchesTitle = offer.title.toLowerCase().includes(q);
        const matchesMentor = mentorName.includes(q);
        if (!matchesTitle && !matchesMentor) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'cost_asc') return a.creditCost - b.creditCost;
      if (sortBy === 'cost_desc') return b.creditCost - a.creditCost;
      if (sortBy === 'slots_desc') {
        return getOpenSlots(b, nowMs).length - getOpenSlots(a, nowMs).length;
      }
      const statsA = getOfferRatingStats(state, a);
      const statsB = getOfferRatingStats(state, b);
      const rawA = statsA.rawAverage ?? 0;
      const rawB = statsB.rawAverage ?? 0;
      if (rawB !== rawA) return rawB - rawA;
      return statsB.count - statsA.count;
    });
  }, [state, searchQuery, selectedCategory, selectedLevel, sortBy, nowMs]);

  const openBookingModal = (offer: SkillOffer) => {
    setActiveOfferId(offer.id);
    setModalError(null);
    setConfirmedBooking(null);
    const open = getOpenSlots(offer, nowMs);
    setSelectedSlotId(open[0]?.id ?? offer.slots[0]?.id ?? null);
  };

  const closeBookingModal = () => {
    setActiveOfferId(null);
    setSelectedSlotId(null);
    setModalError(null);
    setConfirmedBooking(null);
  };

  const handleConfirmBooking = () => {
    if (!activeOffer || !selectedSlotId) {
      setModalError('Please select a time slot first.');
      return;
    }
    const { booking, error } = onBookSlot(activeOffer.id, selectedSlotId);
    if (booking) {
      setModalError(null);
      setConfirmedBooking(booking);
    } else if (error) {
      setModalError(error);
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedLevel('All');
    setSortBy('rating_desc');
  };

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Search, Filter & Sort Toolbar */}
      <div className="liquid-panel rounded-[20px_36px_18px_32px] p-4 sm:p-6">
        <div className="grid grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label
              htmlFor="marketplace-search"
              className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-[#CCFF00]"
            >
              Search skill or mentor
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#00F0FF]" />
              <input
                id="marketplace-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. Python, Figma, Maya Lin..."
                className="h-11 w-full rounded-lg border border-white/25 bg-black pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#CCFF00] focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="category-filter"
              className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-[#00F0FF]"
            >
              Category
            </label>
            <select
              id="category-filter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as 'All' | SkillCategory)}
              className="h-11 w-full rounded-lg border border-white/25 bg-black px-3 text-sm text-white focus:border-[#CCFF00] focus:outline-none"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="bg-black text-white">
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="level-filter"
              className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF00FF]"
            >
              Level
            </label>
            <select
              id="level-filter"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value as 'All' | SkillLevel)}
              className="h-11 w-full rounded-lg border border-white/25 bg-black px-3 text-sm text-white focus:border-[#CCFF00] focus:outline-none"
            >
              {LEVELS.map((lvl) => (
                <option key={lvl} value={lvl} className="bg-black text-white">
                  {lvl === 'All' ? 'All Levels' : lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="sort-select"
              className="mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-zinc-300"
            >
              Sort by
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-11 w-full rounded-lg border border-white/25 bg-black px-3 text-sm text-white focus:border-[#CCFF00] focus:outline-none"
            >
              <option value="rating_desc" className="bg-black text-white">Rating: Highest First</option>
              <option value="cost_asc" className="bg-black text-white">Credit Cost: Low to High</option>
              <option value="cost_desc" className="bg-black text-white">Credit Cost: High to Low</option>
              <option value="slots_desc" className="bg-black text-white">Open Slots: Most Available</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3 font-mono text-xs text-zinc-400">
          <span className="tabular-nums">
            INDEXING <strong className="text-[#CCFF00]">{filteredOffers.length}</strong> /{' '}
            {state.offers.length} SKILL OFFERS
          </span>
          {(searchQuery || selectedCategory !== 'All' || selectedLevel !== 'All') && (
            <button
              type="button"
              onClick={clearFilters}
              className="font-bold uppercase tracking-wider text-[#FF00FF] hover:text-[#CCFF00]"
            >
              Clear Filters ×
            </button>
          )}
        </div>
      </div>

      {/* Recommended for You */}
      {recommendedOffers.length > 0 &&
        !searchQuery &&
        selectedCategory === 'All' &&
        selectedLevel === 'All' && (
          <section aria-labelledby="recommended-heading" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="recommended-heading"
                className="acid-chromatic flex items-center gap-2 font-display text-lg font-extrabold uppercase italic tracking-tight text-white"
              >
                <ThornStar className="h-4 w-4 text-[#CCFF00]" />
                <span>Recommended Signal</span>
              </h2>
              <span className="font-mono text-[11px] uppercase tracking-widest text-[#00F0FF]">
                Matched from your booking history
              </span>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {recommendedOffers.map((offer) => {
                const mentor = getMemberById(state, offer.mentorId);
                const openSlots = getOpenSlots(offer, nowMs);
                const rating = getOfferRatingStats(state, offer);
                return (
                  <div
                    key={`rec-${offer.id}`}
                    className="liquid-panel flex flex-col justify-between rounded-[18px_36px_14px_30px] border border-[#00F0FF]/50 p-5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] uppercase tracking-wider text-[#00F0FF]">
                        <span>{offer.category}</span>
                        <span aria-hidden="true">/</span>
                        <span>{offer.level}</span>
                        <span aria-hidden="true">/</span>
                        <span className="tabular-nums">{offer.durationMinutes}M</span>
                      </div>
                      <h3 className="mt-2 font-display text-base font-bold uppercase tracking-tight text-white break-words">
                        {offer.title}
                      </h3>
                      <p className="mt-1 text-xs text-zinc-400">Mentor: {mentor?.name}</p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3">
                      <div className="font-mono text-xs text-zinc-200 tabular-nums">
                        <span className="font-bold text-[#CCFF00]">{offer.creditCost} CR</span>
                        <span className="mx-1.5 text-white/30" aria-hidden="true">·</span>
                        <span>{rating.average ? `${rating.average} ★` : 'NEW'}</span>
                        <span className="mx-1.5 text-white/30" aria-hidden="true">·</span>
                        <span>{openSlots.length} open</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openBookingModal(offer)}
                        className="chrome-btn rounded-lg px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-black whitespace-nowrap shrink-0"
                      >
                        Book
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

      {/* Main Marketplace Grid */}
      {filteredOffers.length === 0 ? (
        <div className="liquid-card p-8 sm:p-12 text-center">
          <p className="font-display text-xl font-extrabold uppercase text-white">
            No skill offers match your search
          </p>
          <p className="mt-2 text-sm text-zinc-400">
            Clear your filters or try another skill or mentor name.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="chrome-btn mt-5 rounded-lg px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-black"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredOffers.map((offer, idx) => {
            const mentor = getMemberById(state, offer.mentorId);
            const openSlots = getOpenSlots(offer, nowMs);
            const isFullyBooked = openSlots.length === 0;
            const isOwnOffer = offer.mentorId === state.activeMemberId;
            const rating = getOfferRatingStats(state, offer);

            return (
              <article
                key={offer.id}
                className={`liquid-card flex flex-col justify-between p-5 sm:p-6 transition-transform duration-300 hover:-translate-y-1 ${
                  idx % 3 === 1 ? 'lg:translate-y-2' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] uppercase tracking-wider text-[#00F0FF]">
                      <span className="font-bold text-[#CCFF00]">{offer.category}</span>
                      <span aria-hidden="true" className="text-white/30">/</span>
                      <span>{offer.level}</span>
                      <span aria-hidden="true" className="text-white/30">/</span>
                      <span className="tabular-nums">{offer.durationMinutes} min</span>
                    </div>
                    <ThornStar className="h-4 w-4 shrink-0 text-[#FF00FF]" />
                  </div>

                  <h3 className="mt-3 font-display text-lg sm:text-xl font-extrabold uppercase italic leading-tight tracking-[-0.03em] text-white break-words">
                    {offer.title}
                  </h3>

                  <p className="mt-1.5 text-xs font-medium text-zinc-300">
                    Mentor:{' '}
                    <span className="font-bold text-white">{mentor?.name ?? 'Unknown'}</span>
                    {isOwnOffer && (
                      <span className="ml-2 font-mono text-[11px] font-bold uppercase text-[#CCFF00]">
                        [Your Offer]
                      </span>
                    )}
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-zinc-300 break-words">
                    {offer.description}
                  </p>
                </div>

                <div className="mt-6 space-y-4 border-t border-white/15 pt-4">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-1.5 text-zinc-200 tabular-nums">
                      <ThornStar className="h-4 w-4 text-[#CCFF00]" />
                      {rating.average !== null ? (
                        <span className="font-mono text-xs">
                          <strong className="text-sm font-bold text-white">
                            {rating.average.toFixed(1)}
                          </strong>{' '}
                          <span className="text-zinc-400">({rating.count})</span>
                        </span>
                      ) : (
                        <span className="font-mono text-xs text-zinc-400">NO RATINGS</span>
                      )}
                    </div>

                    <div className="text-right font-mono tabular-nums">
                      <span className="text-xl font-bold text-[#CCFF00]">
                        {offer.creditCost}
                      </span>{' '}
                      <span className="text-xs uppercase text-zinc-300">
                        {offer.creditCost === 1 ? 'credit' : 'credits'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <span
                      className={`font-mono text-xs font-bold uppercase tabular-nums ${
                        isFullyBooked ? 'text-[#FF00FF]' : 'text-[#00F0FF]'
                      }`}
                    >
                      {isFullyBooked
                        ? 'Fully Booked · 0 open'
                        : `${openSlots.length} open ${openSlots.length === 1 ? 'slot' : 'slots'}`}
                    </span>

                    {isFullyBooked ? (
                      <button
                        type="button"
                        disabled
                        className="h-9 cursor-not-allowed rounded-lg border border-[#FF00FF]/60 bg-black px-3.5 font-mono text-xs font-bold uppercase text-[#FF00FF] opacity-80 whitespace-nowrap shrink-0"
                      >
                        Fully Booked
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openBookingModal(offer)}
                        className={`h-9 rounded-[10px_20px_8px_18px] px-4 text-xs font-extrabold uppercase tracking-wider whitespace-nowrap shrink-0 ${
                          isOwnOffer
                            ? 'border border-white/40 bg-black text-white hover:border-[#CCFF00] hover:text-[#CCFF00]'
                            : 'chrome-btn text-black'
                        }`}
                      >
                        {isOwnOffer ? 'Your Offer' : 'Book Session'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Session Booking Modal */}
      {activeOffer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-xl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeBookingModal();
          }}
        >
          <div className="liquid-card max-h-[90vh] w-full max-w-lg overflow-y-auto p-5 sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-white/15 pb-4">
              <div className="min-w-0">
                <p className="font-mono text-[11px] uppercase tracking-widest text-[#00F0FF]">
                  {activeOffer.category} · {activeOffer.level} · {activeOffer.durationMinutes} min
                </p>
                <h2
                  id="booking-modal-title"
                  className="acid-chromatic mt-1.5 font-display text-xl sm:text-2xl font-extrabold uppercase italic text-white break-words"
                >
                  {activeOffer.title}
                </h2>
                <p className="mt-1 text-sm text-zinc-300">
                  Mentor: <strong className="text-white">{getMemberById(state, activeOffer.mentorId)?.name}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={closeBookingModal}
                aria-label="Close booking dialog"
                className="shrink-0 rounded-lg border border-white/20 p-1.5 text-zinc-300 transition-colors hover:border-[#CCFF00] hover:text-[#CCFF00]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {confirmedBooking ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl border-2 border-[#CCFF00] bg-black/80 p-4 shadow-[0_0_24px_rgba(204,255,0,0.25)]">
                  <div className="flex items-center gap-2 text-[#CCFF00]">
                    <CheckCircle2 className="h-5 w-5 shrink-0" />
                    <span className="font-mono text-sm font-bold uppercase tracking-wider">
                      Booking Confirmed
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="font-mono text-[11px] uppercase text-zinc-400">Booking ID</dt>
                      <dd className="font-mono text-base font-bold text-[#CCFF00]">
                        {confirmedBooking.id}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[11px] uppercase text-zinc-400">Credits Deducted</dt>
                      <dd className="font-mono text-base font-bold tabular-nums text-[#FF00FF]">
                        -{confirmedBooking.creditsPaid} CR
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="font-mono text-[11px] uppercase text-zinc-400">Scheduled Time</dt>
                      <dd className="font-medium text-white">
                        {formatSlotTime(confirmedBooking.startTime)} ({confirmedBooking.durationMinutes} min)
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="flex items-center justify-between font-mono text-sm text-zinc-300">
                  <span>Updated wallet balance:</span>
                  <span className="font-bold tabular-nums text-[#CCFF00]">
                    {activeBalance} CR
                  </span>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={closeBookingModal}
                    className="chrome-btn h-10 rounded-lg px-6 text-xs font-extrabold uppercase tracking-wider text-black"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/15 bg-black/70 px-4 py-2.5 text-sm">
                  <span className="font-mono text-xs uppercase text-zinc-400">Session Cost</span>
                  <span className="font-mono font-bold tabular-nums text-[#CCFF00]">
                    {activeOffer.creditCost} {activeOffer.creditCost === 1 ? 'credit' : 'credits'}{' '}
                    <span className="text-xs font-normal text-zinc-400">
                      (Balance: {activeBalance} CR)
                    </span>
                  </span>
                </div>

                {activeOffer.mentorId === state.activeMemberId && !modalError && (
                  <div className="rounded-lg border border-[#CCFF00]/60 bg-black/70 px-3.5 py-2 text-xs text-[#CCFF00]">
                    This is your own offer. Self-booking is not permitted.
                  </div>
                )}

                {modalError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border-2 border-[#FF00FF] bg-black px-3.5 py-2.5 text-sm text-white shadow-[0_0_18px_rgba(255,0,255,0.3)]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF00FF]" />
                    <span>{modalError}</span>
                  </div>
                )}

                <div>
                  <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-zinc-400">
                    Select a time slot (1 learner per slot)
                  </p>
                  <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                    {activeOffer.slots
                      .slice()
                      .sort(
                        (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
                      )
                      .map((slot) => {
                        const isPast = new Date(slot.startTime).getTime() <= nowMs;
                        const isTaken = slot.bookedByBookingId !== null;
                        const isSelected = selectedSlotId === slot.id;
                        const statusLabel = isTaken
                          ? 'Taken'
                          : isPast
                            ? 'Past'
                            : 'Available';

                        return (
                          <button
                            key={slot.id}
                            type="button"
                            onClick={() => {
                              setSelectedSlotId(slot.id);
                              setModalError(null);
                            }}
                            className={`flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-all ${
                              isSelected
                                ? 'border-[#CCFF00] bg-[#CCFF00]/10 text-white shadow-[0_0_14px_rgba(204,255,0,0.2)]'
                                : 'border-white/15 bg-black/60 text-zinc-300 hover:border-[#00F0FF]'
                            }`}
                          >
                            <span className="flex items-center gap-2 font-medium">
                              <CalendarClock className="h-4 w-4 shrink-0 text-[#00F0FF]" />
                              <span>{formatSlotTime(slot.startTime)}</span>
                            </span>
                            <span
                              className={`font-mono text-xs font-bold uppercase ${
                                isTaken || isPast ? 'text-[#FF00FF]' : 'text-[#CCFF00]'
                              }`}
                            >
                              {statusLabel}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-3 border-t border-white/15 pt-4">
                  <button
                    type="button"
                    onClick={closeBookingModal}
                    className="h-10 rounded-lg border border-white/25 bg-black px-4 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:border-white hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmBooking}
                    className="chrome-btn h-10 rounded-lg px-5 text-xs font-extrabold uppercase tracking-wider text-black"
                  >
                    Confirm ({activeOffer.creditCost} CR)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
