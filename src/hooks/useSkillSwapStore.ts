import { useCallback, useEffect, useRef, useState } from 'react';
import { createInitialSeedState, DEFAULT_ROLL_NUMBER } from '../data/seedData';
import {
  bookSession,
  cancelSession,
  completeSessionAsMentor,
  createSkillOffer,
  rateCompletedSession,
} from '../engine/skillswapEngine';
import { Booking, CreateOfferInput, SkillOffer, SkillSwapState } from '../types/skillswap';

const STORAGE_KEY = 'skillswap_platform_state_v1';

export interface FeedbackNotice {
  id: number;
  type: 'success' | 'error' | 'info';
  title: string;
  message: string;
}

function extractNumericSuffix(id: string, prefix: string): number {
  if (!id.startsWith(prefix)) return 0;
  const parsed = Number.parseInt(id.slice(prefix.length), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

function loadPersistedState(): SkillSwapState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SkillSwapState;
      if (
        parsed &&
        Array.isArray(parsed.members) &&
        parsed.members.length > 0 &&
        Array.isArray(parsed.offers) &&
        Array.isArray(parsed.bookings) &&
        Array.isArray(parsed.ledger)
      ) {
        const validActiveMember = parsed.members.some((m) => m.id === parsed.activeMemberId);
        const maxBooking = parsed.bookings.reduce(
          (max, b) => Math.max(max, extractNumericSuffix(b.id, 'BK-')),
          1000
        );
        const maxOffer = parsed.offers.reduce(
          (max, o) => Math.max(max, extractNumericSuffix(o.id, 'offer-')),
          14
        );
        const maxLedger = parsed.ledger.reduce(
          (max, l) => Math.max(max, extractNumericSuffix(l.id, 'TX-')),
          1000
        );

        return {
          ...parsed,
          activeMemberId: validActiveMember ? parsed.activeMemberId : parsed.members[0].id,
          rollNumber:
            !parsed.rollNumber || parsed.rollNumber === 'SOT262'
              ? DEFAULT_ROLL_NUMBER
              : parsed.rollNumber,
          nextBookingNumber:
            Number.isInteger(parsed.nextBookingNumber) && parsed.nextBookingNumber > maxBooking
              ? parsed.nextBookingNumber
              : maxBooking + 1,
          nextOfferNumber:
            Number.isInteger(parsed.nextOfferNumber) && parsed.nextOfferNumber > maxOffer
              ? parsed.nextOfferNumber
              : maxOffer + 1,
          nextLedgerNumber:
            Number.isInteger(parsed.nextLedgerNumber) && parsed.nextLedgerNumber > maxLedger
              ? parsed.nextLedgerNumber
              : maxLedger + 1,
        };
      }
    }
  } catch {
    // Fallback to initial seed data if localStorage is corrupted
  }
  return createInitialSeedState();
}

export function useSkillSwapStore() {
  const [state, setState] = useState<SkillSwapState>(() => loadPersistedState());
  const stateRef = useRef<SkillSwapState>(state);
  const noticeCounterRef = useRef<number>(1);
  const [notice, setNotice] = useState<FeedbackNotice | null>(null);

  stateRef.current = state;

  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const showNotice = useCallback(
    (type: FeedbackNotice['type'], title: string, message: string) => {
      noticeCounterRef.current += 1;
      setNotice({ id: noticeCounterRef.current, type, title, message });
    },
    []
  );

  const dismissNotice = useCallback(() => {
    setNotice(null);
  }, []);

  const setActiveMember = useCallback((memberId: string) => {
    const current = stateRef.current;
    const target = current.members.find((m) => m.id === memberId);
    if (!target) return;
    const next = { ...current, activeMemberId: memberId };
    stateRef.current = next;
    setState(next);
  }, []);

  const setRollNumber = useCallback((rollNumber: string) => {
    const cleaned = rollNumber.trim().slice(0, 24);
    if (!cleaned) return;
    const next = { ...stateRef.current, rollNumber: cleaned };
    stateRef.current = next;
    setState(next);
  }, []);

  const handleBookSession = useCallback(
    (offerId: string, slotId: string): { booking: Booking | null; error: string | null } => {
      const current = stateRef.current;
      const result = bookSession(current, current.activeMemberId, offerId, slotId, Date.now());
      if (result.ok && result.newState && result.data) {
        stateRef.current = result.newState;
        setState(result.newState);
        showNotice('success', `Booking Confirmed · ${result.data.id}`, result.message);
        return { booking: result.data, error: null };
      } else {
        showNotice('error', 'Booking Blocked', result.message);
        return { booking: null, error: result.message };
      }
    },
    [showNotice]
  );

  const handleCancelSession = useCallback(
    (bookingId: string): boolean => {
      const current = stateRef.current;
      const result = cancelSession(current, current.activeMemberId, bookingId, Date.now());
      if (result.ok && result.newState) {
        stateRef.current = result.newState;
        setState(result.newState);
        showNotice('success', 'Session Cancelled', result.message);
        return true;
      } else {
        showNotice('error', 'Cancellation Blocked', result.message);
        return false;
      }
    },
    [showNotice]
  );

  const handleCompleteSession = useCallback(
    (bookingId: string): boolean => {
      const current = stateRef.current;
      const result = completeSessionAsMentor(current, current.activeMemberId, bookingId, Date.now());
      if (result.ok && result.newState) {
        stateRef.current = result.newState;
        setState(result.newState);
        showNotice('success', 'Session Completed', result.message);
        return true;
      } else {
        showNotice('error', 'Completion Blocked', result.message);
        return false;
      }
    },
    [showNotice]
  );

  const handleRateSession = useCallback(
    (bookingId: string, rating: number, reviewNote: string): boolean => {
      const current = stateRef.current;
      const result = rateCompletedSession(
        current,
        current.activeMemberId,
        bookingId,
        rating,
        reviewNote,
        Date.now()
      );
      if (result.ok && result.newState) {
        stateRef.current = result.newState;
        setState(result.newState);
        showNotice('success', 'Rating Submitted', result.message);
        return true;
      } else {
        showNotice('error', 'Rating Blocked', result.message);
        return false;
      }
    },
    [showNotice]
  );

  const handleCreateOffer = useCallback(
    (input: CreateOfferInput): { offer: SkillOffer | null; error: string | null } => {
      const current = stateRef.current;
      const result = createSkillOffer(current, current.activeMemberId, input, Date.now());
      if (result.ok && result.newState && result.data) {
        stateRef.current = result.newState;
        setState(result.newState);
        showNotice('success', 'Offer Published', result.message);
        return { offer: result.data, error: null };
      } else {
        showNotice('error', 'Invalid Offer', result.message);
        return { offer: null, error: result.message };
      }
    },
    [showNotice]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialSeedState(Date.now());
    fresh.rollNumber = stateRef.current.rollNumber;
    stateRef.current = fresh;
    setState(fresh);
    showNotice(
      'info',
      'Demo Reset',
      'All members, 14 offers, bookings, and ledgers have been restored to starting values.'
    );
  }, [showNotice]);

  return {
    state,
    notice,
    dismissNotice,
    setActiveMember,
    setRollNumber,
    handleBookSession,
    handleCancelSession,
    handleCompleteSession,
    handleRateSession,
    handleCreateOffer,
    resetDemoData,
  };
}
