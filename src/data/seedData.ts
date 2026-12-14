import {
  Booking,
  LedgerEntry,
  Member,
  SkillOffer,
  SkillSwapState,
} from '../types/skillswap';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

function relativeIso(nowMs: number, offsetMs: number): string {
  const date = new Date(nowMs + offsetMs);
  date.setSeconds(0, 0);
  return date.toISOString();
}

function dayAtHourIso(nowMs: number, daysAhead: number, hour: number, minute: number = 0): string {
  const d = new Date(nowMs + daysAhead * DAY_MS);
  d.setHours(hour, minute, 0, 0);
  // Ensure strictly in the future if daysAhead === 0 and hour already passed
  if (d.getTime() <= nowMs) {
    d.setTime(d.getTime() + DAY_MS);
  }
  return d.toISOString();
}

export const DEFAULT_ROLL_NUMBER = '2601040029';

export function createInitialSeedState(nowMs: number = Date.now()): SkillSwapState {
  const members: Member[] = [
    {
      id: 'm1',
      name: 'Aarav Mehta',
      major: 'Computer Science',
      year: '3rd Year',
      bio: 'Python automation, algorithms, and fingerstyle acoustic guitar.',
      startingCredits: 10,
    },
    {
      id: 'm2',
      name: 'Maya Lin',
      major: 'Interaction Design',
      year: '4th Year',
      bio: 'Figma systems, product critique, and conversational Japanese.',
      startingCredits: 10,
    },
    {
      id: 'm3',
      name: 'Rohan Kulkarni',
      major: 'Applied Mathematics',
      year: '3rd Year',
      bio: 'TypeScript/React architecture, linear algebra, and tournament chess.',
      startingCredits: 10,
    },
    {
      id: 'm4',
      name: 'Elena Vance',
      major: 'Linguistics & Media',
      year: '2nd Year',
      bio: 'Spanish fluency, vector illustration, and confident public speaking.',
      startingCredits: 10,
    },
    {
      id: 'm5',
      name: 'Kabir Sharma',
      major: 'Information Systems',
      year: '4th Year',
      bio: 'SQL database tuning, acoustic drums, and portrait photography.',
      startingCredits: 10,
    },
  ];

  // Key relative timestamps for testing all evaluation scenarios immediately
  const oneHourAgoIso = relativeIso(nowMs, -1 * HOUR_MS);
  const fiftyMinsLaterIso = relativeIso(nowMs, 50 * 60 * 1000);
  const fiveHoursLaterIso = relativeIso(nowMs, 5 * HOUR_MS);
  const yesterdayIso = relativeIso(nowMs, -1 * DAY_MS);
  const twoDaysAgoIso = relativeIso(nowMs, -2 * DAY_MS);
  const twoDaysLater15Iso = dayAtHourIso(nowMs, 2, 15, 0);
  const threeDaysLater16Iso = dayAtHourIso(nowMs, 3, 16, 0);

  // Shared overlapping time tomorrow at 14:00 so overlap-blocking can be tested cleanly
  const tomorrow14Iso = dayAtHourIso(nowMs, 1, 14, 0);
  const tomorrow1430Iso = dayAtHourIso(nowMs, 1, 14, 30);

  const offers: SkillOffer[] = [
    {
      id: 'offer-1',
      title: 'Python Automation & Scripting',
      description: 'Automate repetitive CSV, file, and web tasks using Python standard library and clean scripts.',
      mentorId: 'm1',
      category: 'Programming',
      level: 'Beginner',
      durationMinutes: 60,
      creditCost: 3,
      seedRatingSum: 14,
      seedRatingCount: 3,
      createdAt: twoDaysAgoIso,
      slots: [
        { id: 'offer-1-slot-past', startTime: oneHourAgoIso, bookedByBookingId: 'BK-1001' },
        { id: 'offer-1-slot-1', startTime: tomorrow14Iso, bookedByBookingId: null },
        { id: 'offer-1-slot-2', startTime: dayAtHourIso(nowMs, 2, 11, 0), bookedByBookingId: null },
        { id: 'offer-1-slot-3', startTime: dayAtHourIso(nowMs, 4, 17, 0), bookedByBookingId: null },
      ],
    },
    {
      id: 'offer-2',
      title: 'Figma Auto-Layout & Design Systems',
      description: 'Build reusable component variants, tokens, and responsive frames in Figma.',
      mentorId: 'm2',
      category: 'Design',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 2,
      seedRatingSum: 19,
      seedRatingCount: 4,
      createdAt: twoDaysAgoIso,
      slots: [
        { id: 'offer-2-slot-1', startTime: fiveHoursLaterIso, bookedByBookingId: 'BK-1004' },
        { id: 'offer-2-slot-2', startTime: tomorrow14Iso, bookedByBookingId: null },
        { id: 'offer-2-slot-3', startTime: dayAtHourIso(nowMs, 3, 10, 30), bookedByBookingId: null },
      ],
    },
    {
      id: 'offer-3',
      title: 'React & TypeScript Architecture',
      description: 'Structure state, custom hooks, and type-safe APIs for medium-to-large React web apps.',
      mentorId: 'm3',
      category: 'Programming',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 4,
      seedRatingSum: 9,
      seedRatingCount: 2,
      createdAt: twoDaysAgoIso,
      slots: [
        { id: 'offer-3-slot-past', startTime: twoDaysAgoIso, bookedByBookingId: 'BK-1005' },
        { id: 'offer-3-slot-1', startTime: dayAtHourIso(nowMs, 1, 16, 30), bookedByBookingId: null },
        { id: 'offer-3-slot-2', startTime: dayAtHourIso(nowMs, 4, 14, 0), bookedByBookingId: null },
      ],
    },
    {
      id: 'offer-4',
      title: 'Conversational Spanish Basics',
      description: 'Practice everyday greetings, ordering food, and present-tense dialogue in 30 focused minutes.',
      mentorId: 'm4',
      category: 'Languages',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 1,
      seedRatingSum: 14,
      seedRatingCount: 3,
      createdAt: twoDaysAgoIso,
      slots: [
        { id: 'offer-4-slot-past', startTime: yesterdayIso, bookedByBookingId: 'BK-1003' },
        { id: 'offer-4-slot-1', startTime: tomorrow1430Iso, bookedByBookingId: null },
        { id: 'offer-4-slot-2', startTime: dayAtHourIso(nowMs, 2, 18, 0), bookedByBookingId: null },
        { id: 'offer-4-slot-3', startTime: dayAtHourIso(nowMs, 5, 11, 0), bookedByBookingId: null },
      ],
    },
    {
      id: 'offer-5',
      title: 'SQL & Relational Schema Design',
      description: 'Master joins, indexing, normalization, and query optimization on realistic student datasets.',
      mentorId: 'm5',
      category: 'Programming',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      seedRatingSum: 13,
      seedRatingCount: 3,
      createdAt: twoDaysAgoIso,
      slots: [
        { id: 'offer-5-slot-1', startTime: fiftyMinsLaterIso, bookedByBookingId: 'BK-1002' },
        { id: 'offer-5-slot-2', startTime: dayAtHourIso(nowMs, 2, 10, 0), bookedByBookingId: null },
        { id: 'offer-5-slot-3', startTime: dayAtHourIso(nowMs, 5, 15, 30), bookedByBookingId: null },
      ],
    },
    {
      id: 'offer-6',
      title: 'Data Structures & Graph Algorithms',
      description: 'Walk through BFS, DFS, shortest paths, and dynamic programming interview patterns.',
      mentorId: 'm1',
      category: 'Academics',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 3,
      seedRatingSum: 10,
      seedRatingCount: 2,
      createdAt: twoDaysAgoIso,
      slots: [
        { id: 'offer-6-slot-1', startTime: twoDaysLater15Iso, bookedByBookingId: 'BK-1006' },
        { id: 'offer-6-slot-2', startTime: dayAtHourIso(nowMs, 3, 11, 30), bookedByBookingId: null },
        { id: 'offer-6-slot-3', startTime: dayAtHourIso(nowMs, 6, 16, 0), bookedByBookingId: null },
      ],
    },
    {
      id: 'offer-7',
      title: 'Japanese Hiragana & Travel Phrases',
      description: 'Read essential kana and hold short travel conversations with clear pronunciation feedback.',
      mentorId: 'm2',
      category: 'Languages',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      seedRatingSum: 15,
      seedRatingCount: 3,
      createdAt: twoDaysAgoIso,
      slots: [
        { id: 'offer-7-slot-1', startTime: dayAtHourIso(nowMs, 1, 18, 0), bookedByBookingId: null },
        { id: 'offer-7-slot-2', startTime: dayAtHourIso(nowMs, 4, 10, 0), bookedByBookingId: null },
      ],
    },
    {
      id: 'offer-8',
      title: 'Linear Algebra & Eigenvalue Intuition',
      description: 'Build geometric intuition for matrices, transformations, and eigenvalues for ML coursework.',
      mentorId: 'm3',
      category: 'Academics',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 5,
      seedRatingSum: 14,
      seedRatingCount: 3,
      createdAt: twoDaysAgoIso,
      slots: [
        { id: 'offer-8-slot-1', startTime: dayAtHourIso(nowMs, 2, 13, 0), bookedByBookingId: null },
        { id: 'offer-8-slot-2', startTime: dayAtHourIso(nowMs, 5, 13, 0), bookedByBookingId: null },
      ],
    },
    {
      id: 'offer-9',
      title: 'Vector Illustration & Editorial Grids',
      description: 'Create crisp custom SVG icons, typographic posters, and balanced grid layouts.',
      mentorId: 'm4',
      category: 'Design',
      level: 'Intermediate',
      durationMinutes: 60,
      creditCost: 3,
      seedRatingSum: 8,
      seedRatingCount: 2,
      createdAt: twoDaysAgoIso,
      slots: [
        { id: 'offer-9-slot-1', startTime: dayAtHourIso(nowMs, 1, 11, 0), bookedByBookingId: null },
        { id: 'offer-9-slot-2', startTime: dayAtHourIso(nowMs, 3, 14, 0), bookedByBookingId: null },
      ],
    },
    {
      id: 'offer-10',
      title: 'Acoustic Drum Grooves & Timing',
      description: 'Lock in pocket, limb independence, and practice pad rudiments with a metronome.',
      mentorId: 'm5',
      category: 'Music',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      seedRatingSum: 9,
      seedRatingCount: 2,
      createdAt: twoDaysAgoIso,
      slots: [
        { id: 'offer-10-slot-1', startTime: dayAtHourIso(nowMs, 2, 17, 0), bookedByBookingId: null },
        { id: 'offer-10-slot-2', startTime: dayAtHourIso(nowMs, 6, 11, 30), bookedByBookingId: null },
      ],
    },
    {
      id: 'offer-11',
      title: 'Fingerstyle Acoustic Guitar Workshop',
      description: 'Learn alternating bass patterns, chord voicings, and smooth transitions for acoustic arrangements.',
      mentorId: 'm1',
      category: 'Music',
      level: 'Intermediate',
      durationMinutes: 30,
      creditCost: 2,
      seedRatingSum: 14,
      seedRatingCount: 3,
      createdAt: twoDaysAgoIso,
      slots: [
        { id: 'offer-11-slot-1', startTime: dayAtHourIso(nowMs, 3, 18, 30), bookedByBookingId: null },
        { id: 'offer-11-slot-2', startTime: dayAtHourIso(nowMs, 5, 17, 30), bookedByBookingId: null },
      ],
    },
    {
      id: 'offer-12',
      title: 'Competitive Chess Endgame Strategy',
      description: 'Analyze rook endgames, opposition, and tactical calculation under time pressure.',
      mentorId: 'm3',
      category: 'Academics',
      level: 'Advanced',
      durationMinutes: 30,
      creditCost: 3,
      seedRatingSum: 4,
      seedRatingCount: 1,
      createdAt: twoDaysAgoIso,
      slots: [
        { id: 'offer-12-slot-1', startTime: dayAtHourIso(nowMs, 2, 19, 0), bookedByBookingId: null },
        { id: 'offer-12-slot-2', startTime: dayAtHourIso(nowMs, 6, 19, 0), bookedByBookingId: null },
      ],
    },
    {
      id: 'offer-13',
      title: 'Portrait Photography & Natural Light',
      description: 'Compose natural window portraits, control exposure triangle, and color-grade RAW photos.',
      mentorId: 'm5',
      category: 'Design',
      level: 'Advanced',
      durationMinutes: 60,
      creditCost: 5,
      seedRatingSum: 5,
      seedRatingCount: 1,
      createdAt: twoDaysAgoIso,
      slots: [
        { id: 'offer-13-slot-1', startTime: dayAtHourIso(nowMs, 4, 15, 0), bookedByBookingId: null },
        { id: 'offer-13-slot-2', startTime: dayAtHourIso(nowMs, 6, 10, 0), bookedByBookingId: null },
      ],
    },
    {
      id: 'offer-14',
      title: 'Public Speaking & Demo Pitching',
      description: 'Structure 3-minute project demos, pace your delivery, and handle Q&A with clarity.',
      mentorId: 'm4',
      category: 'Communication',
      level: 'Beginner',
      durationMinutes: 30,
      creditCost: 2,
      seedRatingSum: 10,
      seedRatingCount: 2,
      createdAt: twoDaysAgoIso,
      // Fully booked out-of-the-box so Fully Booked state is immediately visible
      slots: [
        { id: 'offer-14-slot-1', startTime: threeDaysLater16Iso, bookedByBookingId: 'BK-1007' },
      ],
    },
  ];

  const bookings: Booking[] = [
    {
      id: 'BK-1001',
      offerId: 'offer-1',
      offerTitle: 'Python Automation & Scripting',
      category: 'Programming',
      slotId: 'offer-1-slot-past',
      learnerId: 'm3', // Rohan
      mentorId: 'm1', // Aarav
      startTime: oneHourAgoIso,
      durationMinutes: 60,
      creditsPaid: 3,
      status: 'Booked', // Ready for Aarav to mark Completed (past start time!)
      createdAt: yesterdayIso,
      completedAt: null,
      cancelledAt: null,
      refundAmount: null,
      rating: null,
      reviewNote: null,
      ratedAt: null,
    },
    {
      id: 'BK-1002',
      offerId: 'offer-5',
      offerTitle: 'SQL & Relational Schema Design',
      category: 'Programming',
      slotId: 'offer-5-slot-1',
      learnerId: 'm2', // Maya
      mentorId: 'm5', // Kabir
      startTime: fiftyMinsLaterIso, // < 2 hours away (50% rounded down = 1 credit refund)
      durationMinutes: 60,
      creditsPaid: 3,
      status: 'Booked',
      createdAt: yesterdayIso,
      completedAt: null,
      cancelledAt: null,
      refundAmount: null,
      rating: null,
      reviewNote: null,
      ratedAt: null,
    },
    {
      id: 'BK-1003',
      offerId: 'offer-4',
      offerTitle: 'Conversational Spanish Basics',
      category: 'Languages',
      slotId: 'offer-4-slot-past',
      learnerId: 'm2', // Maya
      mentorId: 'm4', // Elena
      startTime: yesterdayIso,
      durationMinutes: 30,
      creditsPaid: 1,
      status: 'Completed', // Unrated so Maya can test rating once
      createdAt: twoDaysAgoIso,
      completedAt: yesterdayIso,
      cancelledAt: null,
      refundAmount: null,
      rating: null,
      reviewNote: null,
      ratedAt: null,
    },
    {
      id: 'BK-1004',
      offerId: 'offer-2',
      offerTitle: 'Figma Auto-Layout & Design Systems',
      category: 'Design',
      slotId: 'offer-2-slot-1',
      learnerId: 'm3', // Rohan
      mentorId: 'm2', // Maya
      startTime: fiveHoursLaterIso, // >= 2 hours away (full 2-credit refund)
      durationMinutes: 60,
      creditsPaid: 2,
      status: 'Booked',
      createdAt: yesterdayIso,
      completedAt: null,
      cancelledAt: null,
      refundAmount: null,
      rating: null,
      reviewNote: null,
      ratedAt: null,
    },
    {
      id: 'BK-1005',
      offerId: 'offer-3',
      offerTitle: 'React & TypeScript Architecture',
      category: 'Programming',
      slotId: 'offer-3-slot-past',
      learnerId: 'm4', // Elena
      mentorId: 'm3', // Rohan
      startTime: twoDaysAgoIso,
      durationMinutes: 60,
      creditsPaid: 4,
      status: 'Completed',
      createdAt: relativeIso(nowMs, -3 * DAY_MS),
      completedAt: twoDaysAgoIso,
      cancelledAt: null,
      refundAmount: null,
      rating: 5,
      reviewNote: 'Super clear breakdown of TypeScript hooks and state flow.',
      ratedAt: twoDaysAgoIso,
    },
    {
      id: 'BK-1006',
      offerId: 'offer-6',
      offerTitle: 'Data Structures & Graph Algorithms',
      category: 'Academics',
      slotId: 'offer-6-slot-1',
      learnerId: 'm4', // Elena (balance becomes 4 credits so she can test 5-credit block!)
      mentorId: 'm1', // Aarav (future booking so he can test blocking completion before start!)
      startTime: twoDaysLater15Iso,
      durationMinutes: 60,
      creditsPaid: 3,
      status: 'Booked',
      createdAt: yesterdayIso,
      completedAt: null,
      cancelledAt: null,
      refundAmount: null,
      rating: null,
      reviewNote: null,
      ratedAt: null,
    },
    {
      id: 'BK-1007',
      offerId: 'offer-14',
      offerTitle: 'Public Speaking & Demo Pitching',
      category: 'Communication',
      slotId: 'offer-14-slot-1',
      learnerId: 'm5', // Kabir
      mentorId: 'm4', // Elena
      startTime: threeDaysLater16Iso,
      durationMinutes: 30,
      creditsPaid: 2,
      status: 'Booked',
      createdAt: yesterdayIso,
      completedAt: null,
      cancelledAt: null,
      refundAmount: null,
      rating: null,
      reviewNote: null,
      ratedAt: null,
    },
  ];

  // Every booking & completion has exact matching ledger entries
  const ledger: LedgerEntry[] = [
    {
      id: 'TX-1001',
      memberId: 'm3',
      type: 'booking',
      amount: -3,
      bookingId: 'BK-1001',
      offerTitle: 'Python Automation & Scripting',
      description: 'Booked "Python Automation & Scripting"',
      createdAt: yesterdayIso,
    },
    {
      id: 'TX-1002',
      memberId: 'm2',
      type: 'booking',
      amount: -3,
      bookingId: 'BK-1002',
      offerTitle: 'SQL & Relational Schema Design',
      description: 'Booked "SQL & Relational Schema Design"',
      createdAt: yesterdayIso,
    },
    {
      id: 'TX-1003',
      memberId: 'm2',
      type: 'booking',
      amount: -1,
      bookingId: 'BK-1003',
      offerTitle: 'Conversational Spanish Basics',
      description: 'Booked "Conversational Spanish Basics"',
      createdAt: twoDaysAgoIso,
    },
    {
      id: 'TX-1004',
      memberId: 'm4',
      type: 'earning',
      amount: 1,
      bookingId: 'BK-1003',
      offerTitle: 'Conversational Spanish Basics',
      description: 'Earned for teaching "Conversational Spanish Basics" (BK-1003)',
      createdAt: yesterdayIso,
    },
    {
      id: 'TX-1005',
      memberId: 'm3',
      type: 'booking',
      amount: -2,
      bookingId: 'BK-1004',
      offerTitle: 'Figma Auto-Layout & Design Systems',
      description: 'Booked "Figma Auto-Layout & Design Systems"',
      createdAt: yesterdayIso,
    },
    {
      id: 'TX-1006',
      memberId: 'm4',
      type: 'booking',
      amount: -4,
      bookingId: 'BK-1005',
      offerTitle: 'React & TypeScript Architecture',
      description: 'Booked "React & TypeScript Architecture"',
      createdAt: relativeIso(nowMs, -3 * DAY_MS),
    },
    {
      id: 'TX-1007',
      memberId: 'm3',
      type: 'earning',
      amount: 4,
      bookingId: 'BK-1005',
      offerTitle: 'React & TypeScript Architecture',
      description: 'Earned for teaching "React & TypeScript Architecture" (BK-1005)',
      createdAt: twoDaysAgoIso,
    },
    {
      id: 'TX-1008',
      memberId: 'm4',
      type: 'booking',
      amount: -3,
      bookingId: 'BK-1006',
      offerTitle: 'Data Structures & Graph Algorithms',
      description: 'Booked "Data Structures & Graph Algorithms"',
      createdAt: yesterdayIso,
    },
    {
      id: 'TX-1009',
      memberId: 'm5',
      type: 'booking',
      amount: -2,
      bookingId: 'BK-1007',
      offerTitle: 'Public Speaking & Demo Pitching',
      description: 'Booked "Public Speaking & Demo Pitching"',
      createdAt: yesterdayIso,
    },
  ];

  return {
    members,
    offers,
    bookings,
    ledger,
    activeMemberId: 'm1',
    nextBookingNumber: 1008,
    nextOfferNumber: 15,
    nextLedgerNumber: 1010,
    rollNumber: DEFAULT_ROLL_NUMBER,
  };
}
