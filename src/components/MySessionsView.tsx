import React, { useMemo, useState } from 'react';
import { Calendar, Clock, List } from 'lucide-react';
import {
  formatSlotTime,
  getMemberById,
  previewCancellationRefund,
} from '../engine/skillswapEngine';
import { Booking, BookingStatus, Member, SkillSwapState } from '../types/skillswap';
import { ThornStar } from './AcidMotifs';

interface MySessionsViewProps {
  state: SkillSwapState;
  member: Member;
  nowMs: number;
  onCancelSession: (bookingId: string) => boolean;
  onRateSession: (bookingId: string, rating: number, reviewNote: string) => boolean;
  onGoToMarketplace: () => void;
}

export const MySessionsView: React.FC<MySessionsViewProps> = ({
  state,
  member,
  nowMs,
  onCancelSession,
  onRateSession,
  onGoToMarketplace,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [draftRatings, setDraftRatings] = useState<Record<string, number>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});

  const myBookings = useMemo(() => {
    return state.bookings
      .filter((b) => b.learnerId === member.id)
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }, [state.bookings, member.id]);

  const filteredBookings = useMemo(() => {
    if (statusFilter === 'All') return myBookings;
    return myBookings.filter((b) => b.status === statusFilter);
  }, [myBookings, statusFilter]);

  const calendarDays = useMemo(() => {
    const upcoming = myBookings.filter((b) => b.status === 'Booked');
    const groups: Record<string, Booking[]> = {};
    for (const b of upcoming) {
      const dayKey = new Date(b.startTime).toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      });
      if (!groups[dayKey]) groups[dayKey] = [];
      groups[dayKey].push(b);
    }
    return Object.entries(groups);
  }, [myBookings]);

  const handleRatingSubmit = (bookingId: string) => {
    const selectedRating = draftRatings[bookingId] ?? 5;
    const note = draftNotes[bookingId] ?? '';
    onRateSession(bookingId, selectedRating, note);
  };

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <div className="liquid-panel flex flex-col gap-4 rounded-[20px_36px_18px_32px] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="acid-chromatic font-display text-xl sm:text-2xl font-extrabold uppercase italic tracking-tight text-white">
            My Learning Sessions
          </h2>
          <p className="mt-1 text-sm text-zinc-300">
            Track active bookings, cancel under the 2-hour refund rule, and rate completed sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1">
            {(['All', 'Booked', 'Completed', 'Cancelled'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-3 py-1.5 font-mono text-xs font-bold uppercase transition-all whitespace-nowrap shrink-0 ${
                  statusFilter === status
                    ? 'bg-[#CCFF00] text-black shadow-[0_0_12px_rgba(204,255,0,0.45)]'
                    : 'border border-white/15 bg-black text-zinc-300 hover:border-[#00F0FF]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-black p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-mono text-xs font-bold uppercase transition-colors ${
                viewMode === 'list' ? 'bg-[#00F0FF] text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-mono text-xs font-bold uppercase transition-colors ${
                viewMode === 'calendar' ? 'bg-[#00F0FF] text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Schedule</span>
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Agenda View */}
      {viewMode === 'calendar' ? (
        <div className="liquid-card p-5 sm:p-6">
          <h3 className="font-display text-lg font-extrabold uppercase text-white">
            Upcoming Active Schedule
          </h3>
          {calendarDays.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-zinc-300">
                No upcoming active bookings on your schedule
              </p>
              <button
                type="button"
                onClick={onGoToMarketplace}
                className="chrome-btn mt-4 rounded-lg px-5 py-2 text-xs font-extrabold uppercase tracking-wider text-black"
              >
                Browse Marketplace
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              {calendarDays.map(([dayLabel, items]) => (
                <div key={dayLabel} className="border-t border-white/15 pt-4 first:border-t-0 first:pt-0">
                  <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#CCFF00]">
                    {dayLabel}
                  </p>
                  <div className="mt-2.5 space-y-2">
                    {items.map((b) => {
                      const mentor = getMemberById(state, b.mentorId);
                      return (
                        <div
                          key={b.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/15 bg-black/70 px-4 py-3"
                        >
                          <div>
                            <p className="font-display text-sm font-bold uppercase text-white">
                              {b.offerTitle}
                            </p>
                            <p className="font-mono text-xs text-zinc-400">
                              {b.id} · Mentor: {mentor?.name} · {b.durationMinutes} min
                            </p>
                          </div>
                          <span className="font-mono text-xs font-bold text-[#00F0FF]">
                            {new Date(b.startTime).toLocaleTimeString(undefined, {
                              hour: 'numeric',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="liquid-card p-8 sm:p-12 text-center">
          <p className="font-display text-xl font-extrabold uppercase text-white">
            No {statusFilter === 'All' ? '' : statusFilter.toLowerCase()} sessions found
          </p>
          <p className="mt-2 text-sm text-zinc-400">
            Explore the Skill Marketplace to book a session using your time credits.
          </p>
          <button
            type="button"
            onClick={onGoToMarketplace}
            className="chrome-btn mt-5 rounded-lg px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-black"
          >
            Browse Marketplace
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredBookings.map((booking) => {
            const mentor = getMemberById(state, booking.mentorId);
            const refundPreview = previewCancellationRefund(booking, nowMs);
            const currentDraftRating = draftRatings[booking.id] ?? 5;

            const statusColor =
              booking.status === 'Booked'
                ? 'text-[#00F0FF]'
                : booking.status === 'Completed'
                  ? 'text-[#CCFF00]'
                  : 'text-[#FF00FF]';

            return (
              <article key={booking.id} className="liquid-card p-5 sm:p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs uppercase">
                      <span className="font-bold text-white">{booking.id}</span>
                      <span aria-hidden="true" className="text-white/30">/</span>
                      <span className={`font-bold ${statusColor}`}>{booking.status}</span>
                      <span aria-hidden="true" className="text-white/30">/</span>
                      <span className="text-zinc-400">{booking.category}</span>
                    </div>

                    <h3 className="font-display text-lg sm:text-xl font-extrabold uppercase italic tracking-tight text-white break-words">
                      {booking.offerTitle}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-300">
                      <span>
                        Mentor: <strong className="font-semibold text-white">{mentor?.name}</strong>
                      </span>
                      <span aria-hidden="true" className="text-[#FF00FF]">·</span>
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-[#00F0FF]" />
                        {formatSlotTime(booking.startTime)} ({booking.durationMinutes}m)
                      </span>
                      <span aria-hidden="true" className="text-[#FF00FF]">·</span>
                      <span className="font-mono font-bold tabular-nums text-[#CCFF00]">
                        {booking.creditsPaid} CR
                      </span>
                    </div>
                  </div>

                  {/* Actions based on booking status */}
                  <div className="flex flex-wrap items-center gap-3">
                    {booking.status === 'Booked' && (
                      <div className="flex flex-col items-start gap-1.5 lg:items-end">
                        <button
                          type="button"
                          onClick={() => onCancelSession(booking.id)}
                          className="h-9 rounded-lg border-2 border-[#FF00FF] bg-black px-4 font-mono text-xs font-bold uppercase text-[#FF00FF] transition-all hover:bg-[#FF00FF] hover:text-black hover:shadow-[0_0_20px_rgba(255,0,255,0.5)] whitespace-nowrap shrink-0"
                        >
                          Cancel Session
                        </button>
                        <p className="font-mono text-[11px] text-zinc-400 tabular-nums">
                          {refundPreview.isFullRefund
                            ? `>= 2h before start: Full refund (${refundPreview.refundAmount} CR)`
                            : refundPreview.hoursUntilStart < 0
                              ? `After start time (< 2h rule): 50% rounded down (${refundPreview.refundAmount} CR)`
                              : `< 2h before start: 50% rounded down (${refundPreview.refundAmount} CR)`}
                        </p>
                      </div>
                    )}

                    {booking.status === 'Cancelled' && (
                      <p className="font-mono text-xs font-semibold text-[#FF00FF] tabular-nums">
                        Cancelled · Refunded {booking.refundAmount ?? 0} CR (slot reopened)
                      </p>
                    )}

                    {booking.status === 'Completed' && booking.rating !== null && (
                      <div className="text-left lg:text-right">
                        <div className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[#CCFF00] tabular-nums">
                          <ThornStar className="h-4 w-4 text-[#CCFF00]" />
                          <span>RATED {booking.rating}/5</span>
                        </div>
                        {booking.reviewNote && (
                          <p className="mt-1 max-w-xs text-xs text-zinc-300 break-words">
                            &ldquo;{booking.reviewNote}&rdquo;
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Rating Form for Unrated Completed Sessions */}
                {booking.status === 'Completed' && booking.rating === null && (
                  <div className="mt-4 flex flex-col gap-3 border-t border-white/15 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 flex-wrap items-center gap-3">
                      <span className="font-mono text-xs font-bold uppercase text-[#CCFF00]">
                        Rate completed session (1–5):
                      </span>
                      <div className="flex items-center gap-1" role="radiogroup" aria-label="Session rating">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() =>
                              setDraftRatings((prev) => ({ ...prev, [booking.id]: star }))
                            }
                            aria-label={`${star} star${star > 1 ? 's' : ''}`}
                            className={`rounded p-1 transition-transform hover:scale-110 ${
                              star <= currentDraftRating
                                ? 'text-[#CCFF00]'
                                : 'text-zinc-600 hover:text-[#00F0FF]'
                            }`}
                          >
                            <ThornStar className="h-5 w-5" />
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={draftNotes[booking.id] ?? ''}
                        onChange={(e) =>
                          setDraftNotes((prev) => ({ ...prev, [booking.id]: e.target.value }))
                        }
                        placeholder="Optional feedback..."
                        aria-label="Optional review feedback"
                        className="h-9 w-full min-w-0 sm:w-56 rounded-lg border border-white/25 bg-black px-3 text-xs text-white placeholder:text-zinc-500 focus:border-[#CCFF00] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRatingSubmit(booking.id)}
                      className="chrome-btn h-9 rounded-lg px-4 text-xs font-extrabold uppercase tracking-wider text-black whitespace-nowrap shrink-0"
                    >
                      Submit Rating ({currentDraftRating}/5)
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
