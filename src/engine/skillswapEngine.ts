import {
  ActionResult,
  Booking,
  CreateOfferInput,
  LedgerEntry,
  SkillOffer,
  SkillSwapState,
  TimeSlot,
} from '../types/skillswap';

export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
export const MAX_ACTIVE_BOOKINGS = 3;

export function getMemberById(state: SkillSwapState, memberId: string) {
  return state.members.find((m) => m.id === memberId) ?? null;
}

export function getMemberLedger(state: SkillSwapState, memberId: string): LedgerEntry[] {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Single source of truth for member balance:
 * Balance ALWAYS equals startingCredits + sum(ledger entries).
 */
export function getMemberBalance(state: SkillSwapState, memberId: string): number {
  const member = getMemberById(state, memberId);
  if (!member) return 0;
  const ledgerSum = getMemberLedgerSum(state, memberId);
  return member.startingCredits + ledgerSum;
}

export function getMemberLedgerSum(state: SkillSwapState, memberId: string): number {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + (Number.isFinite(entry.amount) ? entry.amount : 0), 0);
}

export function getActiveLearnerBookings(state: SkillSwapState, learnerId: string): Booking[] {
  return state.bookings.filter((b) => b.learnerId === learnerId && b.status === 'Booked');
}

export function getOpenSlots(offer: SkillOffer, nowMs: number = Date.now()): TimeSlot[] {
  return offer.slots
    .filter((slot) => !slot.bookedByBookingId && new Date(slot.startTime).getTime() > nowMs)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
}

export function getOfferRatingStats(
  state: SkillSwapState,
  offer: SkillOffer
): { average: number | null; rawAverage: number | null; count: number } {
  const ratedBookings = state.bookings.filter(
    (b) => b.offerId === offer.id && b.status === 'Completed' && b.rating !== null
  );
  const dynamicSum = ratedBookings.reduce((sum, b) => sum + (b.rating ?? 0), 0);
  const totalCount = offer.seedRatingCount + ratedBookings.length;
  if (totalCount === 0) {
    return { average: null, rawAverage: null, count: 0 };
  }
  const totalSum = offer.seedRatingSum + dynamicSum;
  const rawAverage = totalSum / totalCount;
  return {
    average: Number(rawAverage.toFixed(1)),
    rawAverage,
    count: totalCount,
  };
}

export function formatSlotTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function doIntervalsOverlap(
  startA: number,
  durationAMin: number,
  startB: number,
  durationBMin: number
): boolean {
  const endA = startA + durationAMin * 60_000;
  const endB = startB + durationBMin * 60_000;
  return startA < endB && startB < endA;
}

export function validateBookingAttempt(
  state: SkillSwapState,
  learnerId: string,
  offerId: string,
  slotId: string,
  nowMs: number = Date.now()
): { ok: true; offer: SkillOffer; slot: TimeSlot } | { ok: false; message: string } {
  const learner = getMemberById(state, learnerId);
  if (!learner) {
    return { ok: false, message: 'Selected member account was not found.' };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, message: 'Skill offer no longer exists.' };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, message: 'Selected time slot was not found.' };
  }

  // Block 5: Self-booking
  if (offer.mentorId === learnerId) {
    return {
      ok: false,
      message: 'Self-booking blocked: you cannot book your own skill offer.',
    };
  }

  // Block 2: Slot already taken or in the past
  if (slot.bookedByBookingId !== null) {
    return {
      ok: false,
      message: 'Slot unavailable: another learner has already booked this time slot.',
    };
  }
  const slotStartMs = new Date(slot.startTime).getTime();
  if (Number.isNaN(slotStartMs) || slotStartMs <= nowMs) {
    return {
      ok: false,
      message: 'Slot unavailable: this time slot is already in the past.',
    };
  }

  // Block 3: Maximum 3 active bookings per learner
  const activeBookings = getActiveLearnerBookings(state, learnerId);
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      message: `Booking limit reached: you already have ${MAX_ACTIVE_BOOKINGS} active bookings. Complete or cancel one before booking another.`,
    };
  }

  // Block 4: Overlapping session time
  const conflictingBooking = activeBookings.find((b) =>
    doIntervalsOverlap(
      slotStartMs,
      offer.durationMinutes,
      new Date(b.startTime).getTime(),
      b.durationMinutes
    )
  );
  if (conflictingBooking) {
    return {
      ok: false,
      message: `Schedule overlap blocked: this overlaps with your active session "${conflictingBooking.offerTitle}" (${conflictingBooking.id}) at ${formatSlotTime(conflictingBooking.startTime)}.`,
    };
  }

  // Block 1: Insufficient credits
  const balance = getMemberBalance(state, learnerId);
  if (balance < offer.creditCost) {
    return {
      ok: false,
      message: `Not enough credits: "${offer.title}" costs ${offer.creditCost} credit${offer.creditCost === 1 ? '' : 's'}, but your balance is ${balance}.`,
    };
  }

  return { ok: true, offer, slot };
}

export function bookSession(
  state: SkillSwapState,
  learnerId: string,
  offerId: string,
  slotId: string,
  nowMs: number = Date.now()
): ActionResult<Booking> {
  const validation = validateBookingAttempt(state, learnerId, offerId, slotId, nowMs);
  if (!validation.ok) {
    return { ok: false, message: validation.message };
  }

  const { offer, slot } = validation;
  const bookingId = `BK-${state.nextBookingNumber}`;
  const ledgerId = `TX-${state.nextLedgerNumber}`;
  const nowIso = new Date(nowMs).toISOString();

  const alreadyDebited = state.ledger.some(
    (entry) => entry.bookingId === bookingId && entry.type === 'booking'
  );
  if (alreadyDebited) {
    return {
      ok: false,
      message: 'Duplicate transaction blocked: booking ledger entry already exists.',
    };
  }

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    offerTitle: offer.title,
    category: offer.category,
    slotId: slot.id,
    learnerId,
    mentorId: offer.mentorId,
    startTime: slot.startTime,
    durationMinutes: offer.durationMinutes,
    creditsPaid: offer.creditCost,
    status: 'Booked',
    createdAt: nowIso,
    completedAt: null,
    cancelledAt: null,
    refundAmount: null,
    rating: null,
    reviewNote: null,
    ratedAt: null,
  };

  const newLedgerEntry: LedgerEntry = {
    id: ledgerId,
    memberId: learnerId,
    type: 'booking',
    amount: -offer.creditCost,
    bookingId,
    offerTitle: offer.title,
    description: `Booked "${offer.title}" (${formatSlotTime(slot.startTime)})`,
    createdAt: nowIso,
  };

  const updatedOffers = state.offers.map((o) =>
    o.id === offer.id
      ? {
          ...o,
          slots: o.slots.map((s) =>
            s.id === slot.id ? { ...s, bookedByBookingId: bookingId } : s
          ),
        }
      : o
  );

  const newState: SkillSwapState = {
    ...state,
    offers: updatedOffers,
    bookings: [newBooking, ...state.bookings],
    ledger: [newLedgerEntry, ...state.ledger],
    nextBookingNumber: state.nextBookingNumber + 1,
    nextLedgerNumber: state.nextLedgerNumber + 1,
  };

  return {
    ok: true,
    message: `Booking confirmed (${bookingId}) for ${offer.title}. ${offer.creditCost} credit${offer.creditCost === 1 ? '' : 's'} deducted.`,
    data: newBooking,
    newState,
  };
}

export function previewCancellationRefund(
  booking: Booking,
  nowMs: number = Date.now()
): { refundAmount: number; isFullRefund: boolean; hoursUntilStart: number } {
  const startMs = new Date(booking.startTime).getTime();
  const msUntilStart = startMs - nowMs;
  const isFullRefund = msUntilStart >= TWO_HOURS_MS;
  const refundAmount = isFullRefund
    ? booking.creditsPaid
    : Math.floor(booking.creditsPaid * 0.5);

  return {
    refundAmount,
    isFullRefund,
    hoursUntilStart: msUntilStart / (60 * 60 * 1000),
  };
}

export function cancelSession(
  state: SkillSwapState,
  learnerId: string,
  bookingId: string,
  nowMs: number = Date.now()
): ActionResult<{ refundAmount: number; isFullRefund: boolean }> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, message: 'Booking not found.' };
  }

  if (booking.learnerId !== learnerId) {
    return { ok: false, message: 'You can only cancel your own bookings.' };
  }

  if (booking.status !== 'Booked') {
    return {
      ok: false,
      message: `Cancellation blocked: only Booked sessions can be cancelled (current status: ${booking.status}).`,
    };
  }

  const alreadyRefunded = state.ledger.some(
    (entry) => entry.bookingId === booking.id && entry.type === 'refund'
  );
  if (alreadyRefunded) {
    return {
      ok: false,
      message: `Duplicate refund blocked: booking ${booking.id} already has a refund entry.`,
    };
  }

  const { refundAmount, isFullRefund, hoursUntilStart } = previewCancellationRefund(booking, nowMs);
  const nowIso = new Date(nowMs).toISOString();
  const ledgerId = `TX-${state.nextLedgerNumber}`;

  const refundRuleLabel = isFullRefund
    ? 'Full refund (>= 2 hours before start)'
    : hoursUntilStart < 0
      ? '50% refund rounded down (after start time)'
      : '50% refund rounded down (< 2 hours before start)';

  const refundLedgerEntry: LedgerEntry = {
    id: ledgerId,
    memberId: learnerId,
    type: 'refund',
    amount: refundAmount,
    bookingId: booking.id,
    offerTitle: booking.offerTitle,
    description: `${refundRuleLabel} for "${booking.offerTitle}"`,
    createdAt: nowIso,
  };

  const updatedBookings = state.bookings.map((b) =>
    b.id === booking.id
      ? {
          ...b,
          status: 'Cancelled' as const,
          cancelledAt: nowIso,
          refundAmount,
        }
      : b
  );

  // Release the time slot so it becomes available again
  const updatedOffers = state.offers.map((o) =>
    o.id === booking.offerId
      ? {
          ...o,
          slots: o.slots.map((s) =>
            s.id === booking.slotId || s.bookedByBookingId === booking.id
              ? { ...s, bookedByBookingId: null }
              : s
          ),
        }
      : o
  );

  const newState: SkillSwapState = {
    ...state,
    offers: updatedOffers,
    bookings: updatedBookings,
    ledger: [refundLedgerEntry, ...state.ledger],
    nextLedgerNumber: state.nextLedgerNumber + 1,
  };

  return {
    ok: true,
    message: `Session ${booking.id} cancelled (${refundRuleLabel}). ${refundAmount} credit${refundAmount === 1 ? '' : 's'} refunded and time slot reopened.`,
    data: { refundAmount, isFullRefund },
    newState,
  };
}

export function completeSessionAsMentor(
  state: SkillSwapState,
  mentorId: string,
  bookingId: string,
  nowMs: number = Date.now()
): ActionResult<Booking> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, message: 'Booking not found.' };
  }

  if (booking.mentorId !== mentorId) {
    return { ok: false, message: 'Only the mentor of this offer can mark it completed.' };
  }

  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      message: 'Completion blocked: a Cancelled session cannot be marked as Completed.',
    };
  }

  if (booking.status === 'Completed') {
    return {
      ok: false,
      message: 'This session has already been marked Completed.',
    };
  }

  const startMs = new Date(booking.startTime).getTime();
  if (nowMs < startMs) {
    return {
      ok: false,
      message: `Completion blocked: cannot mark "${booking.offerTitle}" (${booking.id}) Completed before its start time (${formatSlotTime(booking.startTime)}).`,
    };
  }

  const alreadyEarned = state.ledger.some(
    (entry) => entry.bookingId === booking.id && entry.type === 'earning'
  );
  if (alreadyEarned) {
    return {
      ok: false,
      message: `Duplicate earning blocked: mentor credits for ${booking.id} were already awarded.`,
    };
  }

  const nowIso = new Date(nowMs).toISOString();
  const ledgerId = `TX-${state.nextLedgerNumber}`;

  const earningEntry: LedgerEntry = {
    id: ledgerId,
    memberId: mentorId,
    type: 'earning',
    amount: booking.creditsPaid,
    bookingId: booking.id,
    offerTitle: booking.offerTitle,
    description: `Earned for teaching "${booking.offerTitle}" (${booking.id})`,
    createdAt: nowIso,
  };

  const updatedBooking: Booking = {
    ...booking,
    status: 'Completed',
    completedAt: nowIso,
  };

  const newState: SkillSwapState = {
    ...state,
    bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
    ledger: [earningEntry, ...state.ledger],
    nextLedgerNumber: state.nextLedgerNumber + 1,
  };

  return {
    ok: true,
    message: `Session ${booking.id} marked Completed. ${booking.creditsPaid} credit${booking.creditsPaid === 1 ? '' : 's'} added to your wallet.`,
    data: updatedBooking,
    newState,
  };
}

export function rateCompletedSession(
  state: SkillSwapState,
  learnerId: string,
  bookingId: string,
  rating: number,
  reviewNote: string = '',
  nowMs: number = Date.now()
): ActionResult<Booking> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, message: 'Booking not found.' };
  }

  if (booking.learnerId !== learnerId) {
    return { ok: false, message: 'You can only rate sessions you booked.' };
  }

  if (booking.status !== 'Completed') {
    return {
      ok: false,
      message: 'Rating blocked: you can only rate a session after it is marked Completed.',
    };
  }

  if (booking.rating !== null) {
    return {
      ok: false,
      message: 'Rating blocked: you have already submitted a rating for this session.',
    };
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return {
      ok: false,
      message: 'Please select a valid rating between 1 and 5 stars.',
    };
  }

  const nowIso = new Date(nowMs).toISOString();
  const updatedBooking: Booking = {
    ...booking,
    rating,
    reviewNote: reviewNote.trim() || null,
    ratedAt: nowIso,
  };

  const newState: SkillSwapState = {
    ...state,
    bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
  };

  return {
    ok: true,
    message: `Submitted ${rating}/5 rating for "${booking.offerTitle}". Offer average rating updated.`,
    data: updatedBooking,
    newState,
  };
}

export function createSkillOffer(
  state: SkillSwapState,
  mentorId: string,
  input: CreateOfferInput,
  nowMs: number = Date.now()
): ActionResult<SkillOffer> {
  const mentor = getMemberById(state, mentorId);
  if (!mentor) {
    return { ok: false, message: 'Mentor profile not found.' };
  }

  const title = input.title.trim();
  const description = input.description.trim();

  if (title.length < 3) {
    return {
      ok: false,
      message: 'Invalid offer: title must be at least 3 characters long.',
    };
  }

  if (description.length < 8) {
    return {
      ok: false,
      message: 'Invalid offer: please provide a short description (at least 8 characters).',
    };
  }

  if (!Number.isInteger(input.creditCost) || input.creditCost < 1 || input.creditCost > 5) {
    return {
      ok: false,
      message: 'Invalid credit cost: credit cost must be a whole number between 1 and 5.',
    };
  }

  if (input.durationMinutes !== 30 && input.durationMinutes !== 60) {
    return {
      ok: false,
      message: 'Invalid duration: duration must be 30 or 60 minutes.',
    };
  }

  if (!input.slotStartTimes || input.slotStartTimes.length === 0) {
    return {
      ok: false,
      message: 'Invalid offer: add at least one future time slot before publishing.',
    };
  }

  const normalizedSlots: string[] = [];
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

  for (const rawIso of input.slotStartTimes) {
    const ms = new Date(rawIso).getTime();
    if (Number.isNaN(ms)) {
      return { ok: false, message: 'Invalid time slot date/time provided.' };
    }
    if (ms <= nowMs) {
      return {
        ok: false,
        message: 'Invalid time slot: all offered slots must be in the future.',
      };
    }
    if (ms > nowMs + sevenDaysMs + 60 * 60 * 1000) {
      return {
        ok: false,
        message: 'Invalid time slot: slots must be scheduled within the next 7 days.',
      };
    }
    const iso = new Date(ms).toISOString();
    if (normalizedSlots.includes(iso)) {
      return {
        ok: false,
        message: 'Duplicate time slot detected. Please remove duplicate slots.',
      };
    }
    normalizedSlots.push(iso);
  }

  // Check overlapping slots within the same offer
  normalizedSlots.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  for (let i = 0; i < normalizedSlots.length - 1; i++) {
    const startA = new Date(normalizedSlots[i]).getTime();
    const startB = new Date(normalizedSlots[i + 1]).getTime();
    if (doIntervalsOverlap(startA, input.durationMinutes, startB, input.durationMinutes)) {
      return {
        ok: false,
        message: 'Invalid time slots: two slots in the same offer overlap with each other.',
      };
    }
  }

  const offerId = `offer-${state.nextOfferNumber}`;
  const slots: TimeSlot[] = normalizedSlots.map((startTime, idx) => ({
    id: `${offerId}-slot-${idx + 1}`,
    startTime,
    bookedByBookingId: null,
  }));

  const newOffer: SkillOffer = {
    id: offerId,
    title,
    description,
    mentorId,
    category: input.category,
    level: input.level,
    durationMinutes: input.durationMinutes,
    creditCost: input.creditCost,
    slots,
    seedRatingSum: 0,
    seedRatingCount: 0,
    createdAt: new Date(nowMs).toISOString(),
  };

  const newState: SkillSwapState = {
    ...state,
    offers: [newOffer, ...state.offers],
    nextOfferNumber: state.nextOfferNumber + 1,
  };

  return {
    ok: true,
    message: `Published "${title}" with ${slots.length} open time slot${slots.length === 1 ? '' : 's'}.`,
    data: newOffer,
    newState,
  };
}

export function verifySystemLedgerIntegrity(state: SkillSwapState): {
  ok: boolean;
  issues: string[];
} {
  const issues: string[] = [];

  const seenTxKeys = new Set<string>();
  const seenLedgerIds = new Set<string>();

  for (const entry of state.ledger) {
    if (seenLedgerIds.has(entry.id)) {
      issues.push(`Duplicate ledger ID: ${entry.id}`);
    }
    seenLedgerIds.add(entry.id);

    const txKey = `${entry.bookingId}:${entry.type}`;
    if (seenTxKeys.has(txKey)) {
      issues.push(`Duplicate ${entry.type} transaction for ${entry.bookingId}`);
    }
    seenTxKeys.add(txKey);
  }

  for (const member of state.members) {
    const balance = getMemberBalance(state, member.id);
    if (balance < 0) {
      issues.push(`Negative balance (${balance}) detected for ${member.name}`);
    }
  }

  return { ok: issues.length === 0, issues };
}
