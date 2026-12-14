import React, { useMemo, useState } from 'react';
import { Award, CalendarPlus, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import {
  doIntervalsOverlap,
  formatSlotTime,
  getMemberById,
  getOfferRatingStats,
  getOpenSlots,
} from '../engine/skillswapEngine';
import {
  CreateOfferInput,
  Member,
  SessionDuration,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
} from '../types/skillswap';
import { ThornStar } from './AcidMotifs';

interface MentorDeskViewProps {
  state: SkillSwapState;
  member: Member;
  nowMs: number;
  onCreateOffer: (input: CreateOfferInput) => { offer: SkillOffer | null; error: string | null };
  onCompleteSession: (bookingId: string) => boolean;
}

const CATEGORIES: SkillCategory[] = [
  'Programming',
  'Design',
  'Languages',
  'Music',
  'Academics',
  'Communication',
];

const LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

function defaultTomorrowDateStr(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const MentorDeskView: React.FC<MentorDeskViewProps> = ({
  state,
  member,
  nowMs,
  onCreateOffer,
  onCompleteSession,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Programming');
  const [level, setLevel] = useState<SkillLevel>('Beginner');
  const [durationMinutes, setDurationMinutes] = useState<SessionDuration>(60);
  const [creditCostInput, setCreditCostInput] = useState<string>('2');

  const [slotDate, setSlotDate] = useState<string>(defaultTomorrowDateStr);
  const [slotTime, setSlotTime] = useState<string>('15:00');
  const [slotStartTimes, setSlotStartTimes] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const mentorOffers = useMemo(
    () => state.offers.filter((o) => o.mentorId === member.id),
    [state.offers, member.id]
  );

  const mentorBookings = useMemo(
    () =>
      state.bookings
        .filter((b) => b.mentorId === member.id)
        .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()),
    [state.bookings, member.id]
  );

  const mentorLeaderboard = useMemo(() => {
    return state.members
      .map((m) => {
        const completed = state.bookings.filter(
          (b) => b.mentorId === m.id && b.status === 'Completed'
        ).length;
        const activeOffers = state.offers.filter((o) => o.mentorId === m.id).length;
        return { member: m, completed, activeOffers };
      })
      .sort((a, b) => b.completed - a.completed || b.activeOffers - a.activeOffers);
  }, [state.members, state.bookings, state.offers]);

  const handleAddSlot = () => {
    setFormError(null);
    if (!slotDate || !slotTime) {
      setFormError('Please select both a date and time for the slot.');
      return;
    }
    const candidate = new Date(`${slotDate}T${slotTime}:00`);
    const candidateMs = candidate.getTime();
    if (Number.isNaN(candidateMs)) {
      setFormError('Invalid date or time selected.');
      return;
    }
    if (candidateMs <= nowMs) {
      setFormError('Time slot must be in the future.');
      return;
    }
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    if (candidateMs > nowMs + sevenDaysMs + 60 * 60 * 1000) {
      setFormError('Time slots must be scheduled within the next 7 days.');
      return;
    }
    const iso = candidate.toISOString();
    if (slotStartTimes.includes(iso)) {
      setFormError('That exact time slot is already added.');
      return;
    }
    const overlapsExisting = slotStartTimes.some((existingIso) =>
      doIntervalsOverlap(
        candidateMs,
        durationMinutes,
        new Date(existingIso).getTime(),
        durationMinutes
      )
    );
    if (overlapsExisting) {
      setFormError(`This slot overlaps with another ${durationMinutes}-minute slot you added.`);
      return;
    }
    setSlotStartTimes((prev) =>
      [...prev, iso].sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
    );
  };

  const handleRemoveSlot = (iso: string) => {
    setSlotStartTimes((prev) => prev.filter((item) => item !== iso));
  };

  const handleSubmitOffer = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedCost = Number(creditCostInput);
    if (title.trim().length < 3) {
      setFormError('Title must be at least 3 characters.');
      return;
    }
    if (description.trim().length < 8) {
      setFormError('Please enter a brief description (at least 8 characters).');
      return;
    }
    if (!Number.isInteger(parsedCost) || parsedCost < 1 || parsedCost > 5) {
      setFormError('Credit cost must be a whole number between 1 and 5.');
      return;
    }
    if (slotStartTimes.length === 0) {
      setFormError('Add at least one future time slot before publishing.');
      return;
    }

    const { offer, error } = onCreateOffer({
      title,
      description,
      category,
      level,
      durationMinutes,
      creditCost: parsedCost,
      slotStartTimes,
    });

    if (offer) {
      setTitle('');
      setDescription('');
      setCreditCostInput('2');
      setSlotStartTimes([]);
      setFormError(null);
    } else if (error) {
      setFormError(error);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left Column: Create Offer Form */}
      <section className="lg:col-span-5">
        <div className="liquid-card p-5 sm:p-7">
          <div className="flex items-center gap-2">
            <ThornStar className="h-4 w-4 text-[#CCFF00]" />
            <h2 className="acid-chromatic font-display text-xl font-extrabold uppercase italic tracking-tight text-white">
              Create Skill Offer
            </h2>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Publish a session as <strong className="text-white">{member.name}</strong>. Credits transfer on completion.
          </p>

          <form onSubmit={handleSubmitOffer} className="mt-5 space-y-4">
            {formError && (
              <div
                role="alert"
                className="rounded-lg border-2 border-[#FF00FF] bg-black px-3.5 py-2.5 text-xs font-medium text-white shadow-[0_0_16px_rgba(255,0,255,0.3)]"
              >
                {formError}
              </div>
            )}

            <div>
              <label
                htmlFor="offer-title"
                className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#CCFF00]"
              >
                Skill Title
              </label>
              <input
                id="offer-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Git Branching & Pull Request Workflows"
                className="h-10 w-full rounded-lg border border-white/25 bg-black px-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#CCFF00] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="offer-desc"
                className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#00F0FF]"
              >
                Session Description
              </label>
              <textarea
                id="offer-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What will the learner practice or walk away with?"
                className="w-full rounded-lg border border-white/25 bg-black px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#CCFF00] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
              <div>
                <label
                  htmlFor="offer-category"
                  className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-300"
                >
                  Category
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SkillCategory)}
                  className="h-10 w-full rounded-lg border border-white/25 bg-black px-3 text-sm text-white focus:border-[#CCFF00] focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-black text-white">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-level"
                  className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-300"
                >
                  Level
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as SkillLevel)}
                  className="h-10 w-full rounded-lg border border-white/25 bg-black px-3 text-sm text-white focus:border-[#CCFF00] focus:outline-none"
                >
                  {LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl} className="bg-black text-white">
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
              <div>
                <label
                  htmlFor="offer-duration"
                  className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-300"
                >
                  Duration
                </label>
                <select
                  id="offer-duration"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value) as SessionDuration)}
                  className="h-10 w-full rounded-lg border border-white/25 bg-black px-3 text-sm text-white focus:border-[#CCFF00] focus:outline-none"
                >
                  <option value={30} className="bg-black text-white">30 minutes</option>
                  <option value={60} className="bg-black text-white">60 minutes</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-credits"
                  className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-wider text-[#CCFF00]"
                >
                  Credit Cost (1–5)
                </label>
                <input
                  id="offer-credits"
                  type="number"
                  min={1}
                  max={5}
                  step={1}
                  value={creditCostInput}
                  onChange={(e) => setCreditCostInput(e.target.value)}
                  className="h-10 w-full rounded-lg border border-white/25 bg-black px-3 font-mono text-sm font-bold text-[#CCFF00] focus:border-[#CCFF00] focus:outline-none"
                />
              </div>
            </div>

            {/* Time Slot Builder */}
            <div className="border-t border-white/15 pt-4">
              <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#FF00FF]">
                Add Time Slots (next 7 days)
              </p>
              <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-12">
                <div className="min-[380px]:col-span-5">
                  <label htmlFor="slot-date" className="mb-1 block font-mono text-[10px] uppercase text-zinc-400">
                    Date
                  </label>
                  <input
                    id="slot-date"
                    type="date"
                    value={slotDate}
                    onChange={(e) => setSlotDate(e.target.value)}
                    className="h-9 w-full rounded-lg border border-white/25 bg-black px-2.5 text-xs text-white focus:border-[#CCFF00] focus:outline-none"
                  />
                </div>
                <div className="min-[380px]:col-span-4">
                  <label htmlFor="slot-time" className="mb-1 block font-mono text-[10px] uppercase text-zinc-400">
                    Start Time
                  </label>
                  <input
                    id="slot-time"
                    type="time"
                    value={slotTime}
                    onChange={(e) => setSlotTime(e.target.value)}
                    className="h-9 w-full rounded-lg border border-white/25 bg-black px-2.5 text-xs text-white focus:border-[#CCFF00] focus:outline-none"
                  />
                </div>
                <div className="flex items-end min-[380px]:col-span-3">
                  <button
                    type="button"
                    onClick={handleAddSlot}
                    className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-lg border border-[#00F0FF] bg-black px-2.5 font-mono text-xs font-bold uppercase text-[#00F0FF] hover:bg-[#00F0FF] hover:text-black"
                  >
                    <Plus className="h-3.5 w-3.5 shrink-0" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {slotStartTimes.length > 0 ? (
                <ul className="mt-3 space-y-1.5">
                  {slotStartTimes.map((iso) => (
                    <li
                      key={iso}
                      className="flex items-center justify-between gap-2 rounded-lg border border-white/15 bg-black/70 px-3 py-1.5 font-mono text-xs text-white"
                    >
                      <span className="truncate">{formatSlotTime(iso)}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(iso)}
                        aria-label={`Remove slot ${formatSlotTime(iso)}`}
                        className="shrink-0 text-zinc-400 hover:text-[#FF00FF]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2.5 font-mono text-xs text-zinc-500">
                  No time slots added yet.
                </p>
              )}
            </div>

            <button
              type="submit"
              className="chrome-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-[14px_24px_12px_22px] px-4 text-xs font-extrabold uppercase tracking-wider text-black"
            >
              <CalendarPlus className="h-4 w-4 text-black" />
              <span>Publish Skill Offer</span>
            </button>
          </form>
        </div>
      </section>

      {/* Right Column: Mentor Bookings, Published Offers & Leaderboard */}
      <section className="space-y-6 lg:col-span-7">
        {/* Mentor Bookings */}
        <div className="liquid-panel rounded-[20px_36px_18px_32px]">
          <div className="border-b border-white/15 px-4 py-4 sm:px-5">
            <h2 className="acid-chromatic font-display text-lg sm:text-xl font-extrabold uppercase italic tracking-tight text-white">
              Bookings on Your Offers
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Sorted by start time. Mark Booked sessions Completed after their start time to earn credits.
            </p>
          </div>

          {mentorBookings.length === 0 ? (
            <div className="p-8 sm:p-10 text-center">
              <p className="text-sm font-medium text-white">
                No bookings on your offers yet
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                When learners book your time slots, their sessions will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {mentorBookings.map((booking) => {
                const learner = getMemberById(state, booking.learnerId);
                const hasStarted = nowMs >= new Date(booking.startTime).getTime();

                const statusClass =
                  booking.status === 'Booked'
                    ? 'text-[#00F0FF]'
                    : booking.status === 'Completed'
                      ? 'text-[#CCFF00]'
                      : 'text-[#FF00FF]';

                return (
                  <div
                    key={booking.id}
                    className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase">
                        <span className="font-bold text-white">{booking.id}</span>
                        <span aria-hidden="true" className="text-white/30">/</span>
                        <span className={`font-bold ${statusClass}`}>{booking.status}</span>
                        <span aria-hidden="true" className="text-white/30">/</span>
                        <span className="tabular-nums text-[#CCFF00]">{booking.creditsPaid} CR</span>
                      </div>

                      <p className="font-display text-base font-bold uppercase text-white break-words">
                        {booking.offerTitle}
                      </p>

                      <p className="text-xs text-zinc-300">
                        Learner: <strong className="font-semibold text-white">{learner?.name}</strong>
                        <span className="mx-1.5 text-[#FF00FF]" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatSlotTime(booking.startTime)}</span>
                      </p>
                    </div>

                    <div className="shrink-0">
                      {booking.status === 'Booked' && (
                        <div className="flex flex-col items-start gap-1 sm:items-end">
                          <button
                            type="button"
                            onClick={() => onCompleteSession(booking.id)}
                            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 font-mono text-xs font-bold uppercase transition-all whitespace-nowrap shrink-0 ${
                              hasStarted
                                ? 'chrome-btn text-black'
                                : 'border border-white/25 bg-black text-zinc-300 hover:border-[#FF00FF] hover:text-[#FF00FF]'
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Mark Completed</span>
                          </button>
                          <span className="font-mono text-[11px] text-zinc-400">
                            {hasStarted ? 'Started · ready to complete' : 'Scheduled in the future'}
                          </span>
                        </div>
                      )}

                      {booking.status === 'Completed' && (
                        <span className="font-mono text-xs font-bold uppercase text-[#CCFF00]">
                          +{booking.creditsPaid} CR Credited
                        </span>
                      )}

                      {booking.status === 'Cancelled' && (
                        <span className="font-mono text-xs uppercase text-[#FF00FF]">
                          Cancelled by learner
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Mentor's Active Offers */}
        <div className="liquid-panel rounded-[20px_36px_18px_32px]">
          <div className="border-b border-white/15 px-4 py-4 sm:px-5">
            <h3 className="font-display text-base font-extrabold uppercase text-white">
              Your Published Offers ({mentorOffers.length})
            </h3>
          </div>
          {mentorOffers.length === 0 ? (
            <div className="p-8 text-center text-xs text-zinc-400">
              You have not published any skill offers yet.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {mentorOffers.map((offer) => {
                const openCount = getOpenSlots(offer, nowMs).length;
                const rating = getOfferRatingStats(state, offer);
                return (
                  <div
                    key={offer.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                  >
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold uppercase text-white break-words">
                        {offer.title}
                      </p>
                      <p className="font-mono text-xs text-zinc-400 tabular-nums">
                        {offer.category} · {offer.level} · {offer.durationMinutes}M ·{' '}
                        {rating.average ? `${rating.average} ★ (${rating.count})` : 'NO RATINGS'}
                      </p>
                    </div>
                    <div className="text-right font-mono text-xs tabular-nums shrink-0">
                      <p className="font-bold text-[#CCFF00]">{offer.creditCost} CR</p>
                      <p className={openCount === 0 ? 'text-[#FF00FF]' : 'text-[#00F0FF]'}>
                        {openCount === 0 ? 'Fully Booked' : `${openCount} open`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Mentors Leaderboard */}
        <div className="liquid-panel rounded-[20px_36px_18px_32px]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 px-4 py-4 sm:px-5">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#CCFF00]" />
              <h3 className="font-display text-base font-extrabold uppercase text-white">
                Top Mentors Leaderboard
              </h3>
            </div>
            <span className="font-mono text-[11px] uppercase text-[#00F0FF]">
              By completed sessions
            </span>
          </div>
          <div className="divide-y divide-white/10">
            {mentorLeaderboard.map((entry, idx) => (
              <div
                key={entry.member.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-6 shrink-0 font-mono text-xs font-bold text-[#FF00FF] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{entry.member.name}</p>
                    <p className="truncate text-xs text-zinc-400">
                      {entry.member.major} · {entry.activeOffers} offers
                    </p>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-xs font-bold uppercase tabular-nums text-[#CCFF00]">
                  {entry.completed} completed
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
