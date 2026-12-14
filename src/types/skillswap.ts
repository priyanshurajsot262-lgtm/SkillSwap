export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SkillCategory =
  | 'Programming'
  | 'Design'
  | 'Languages'
  | 'Music'
  | 'Academics'
  | 'Communication';

export type SessionDuration = 30 | 60;

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export type LedgerEntryType = 'booking' | 'refund' | 'earning';

export type SortOption = 'rating_desc' | 'cost_asc' | 'cost_desc' | 'slots_desc';

export type AppTab = 'marketplace' | 'wallet' | 'sessions' | 'mentor';

export interface Member {
  id: string;
  name: string;
  major: string;
  year: string;
  bio: string;
  startingCredits: number;
}

export interface TimeSlot {
  id: string;
  startTime: string; // ISO string
  bookedByBookingId: string | null;
}

export interface SkillOffer {
  id: string;
  title: string;
  description: string;
  mentorId: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: SessionDuration;
  creditCost: number; // 1 to 5
  slots: TimeSlot[];
  seedRatingSum: number;
  seedRatingCount: number;
  createdAt: string;
}

export interface Booking {
  id: string; // e.g. BK-1001
  offerId: string;
  offerTitle: string;
  category: SkillCategory;
  slotId: string;
  learnerId: string;
  mentorId: string;
  startTime: string; // ISO string
  durationMinutes: SessionDuration;
  creditsPaid: number;
  status: BookingStatus;
  createdAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
  refundAmount: number | null;
  rating: number | null; // 1 to 5
  reviewNote: string | null;
  ratedAt: string | null;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerEntryType;
  amount: number; // negative for booking, >= 0 for refund/earning
  bookingId: string;
  offerTitle: string;
  description: string;
  createdAt: string;
}

export interface SkillSwapState {
  members: Member[];
  offers: SkillOffer[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  activeMemberId: string;
  nextBookingNumber: number;
  nextOfferNumber: number;
  nextLedgerNumber: number;
  rollNumber: string;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  message: string;
  data?: T;
  newState?: SkillSwapState;
}

export interface CreateOfferInput {
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: SessionDuration;
  creditCost: number;
  slotStartTimes: string[]; // ISO strings
}
