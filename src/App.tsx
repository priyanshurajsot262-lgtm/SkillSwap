/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { AcidMarquee, LiquidVoidBackdrop } from './components/AcidMotifs';
import { Header } from './components/Header';
import { LandingBanner } from './components/LandingBanner';
import { MarketplaceView } from './components/MarketplaceView';
import { MentorDeskView } from './components/MentorDeskView';
import { MySessionsView } from './components/MySessionsView';
import { ToastBanner } from './components/ToastBanner';
import { WalletView } from './components/WalletView';
import { getActiveLearnerBookings, getMemberBalance, getMemberById } from './engine/skillswapEngine';
import { useSkillSwapStore } from './hooks/useSkillSwapStore';
import { AppTab } from './types/skillswap';

export default function App() {
  const {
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
  } = useSkillSwapStore();

  const [activeTab, setActiveTab] = useState<AppTab>('marketplace');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 15_000);
    return () => window.clearInterval(interval);
  }, []);

  const activeMember = useMemo(
    () => getMemberById(state, state.activeMemberId) ?? state.members[0],
    [state]
  );

  const activeBalance = useMemo(
    () => getMemberBalance(state, activeMember.id),
    [state, activeMember.id]
  );

  const activeBookingsCount = useMemo(
    () => getActiveLearnerBookings(state, activeMember.id).length,
    [state, activeMember.id]
  );

  const completedTaughtCount = useMemo(
    () =>
      state.bookings.filter(
        (b) => b.mentorId === activeMember.id && b.status === 'Completed'
      ).length,
    [state.bookings, activeMember.id]
  );

  const pendingMentorCompletions = useMemo(
    () =>
      state.bookings.filter(
        (b) => b.mentorId === activeMember.id && b.status === 'Booked'
      ).length,
    [state.bookings, activeMember.id]
  );

  const getBalance = (memberId: string) => getMemberBalance(state, memberId);

  return (
    <div className="relative min-h-screen flex flex-col bg-transparent text-white">
      <LiquidVoidBackdrop />

      <AcidMarquee
        text={`SKILLSWAP // TEACH 1H LEARN 1H // ROLL NO: ${state.rollNumber} // ZERO-CURRENCY PEER EXCHANGE`}
      />

      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        members={state.members}
        activeMemberId={activeMember.id}
        onSelectMember={setActiveMember}
        getBalance={getBalance}
        activeBookingsCount={activeBookingsCount}
        pendingMentorCompletions={pendingMentorCompletions}
      />

      <LandingBanner
        member={activeMember}
        balance={activeBalance}
        activeBookingsCount={activeBookingsCount}
        completedTaughtCount={completedTaughtCount}
        rollNumber={state.rollNumber}
        onUpdateRollNumber={setRollNumber}
        onResetDemo={resetDemoData}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-6 sm:px-6 sm:py-8 lg:py-10">
        <ToastBanner notice={notice} onDismiss={dismissNotice} />

        {activeTab === 'marketplace' && (
          <MarketplaceView
            state={state}
            activeBalance={activeBalance}
            nowMs={nowMs}
            onBookSlot={handleBookSession}
          />
        )}

        {activeTab === 'wallet' && <WalletView state={state} member={activeMember} />}

        {activeTab === 'sessions' && (
          <MySessionsView
            state={state}
            member={activeMember}
            nowMs={nowMs}
            onCancelSession={handleCancelSession}
            onRateSession={handleRateSession}
            onGoToMarketplace={() => setActiveTab('marketplace')}
          />
        )}

        {activeTab === 'mentor' && (
          <MentorDeskView
            state={state}
            member={activeMember}
            nowMs={nowMs}
            onCreateOffer={handleCreateOffer}
            onCompleteSession={handleCompleteSession}
          />
        )}
      </main>

      <footer className="mt-8 border-t border-white/15 bg-black/80 text-xs text-zinc-400">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-center sm:flex-row sm:px-6 sm:text-left">
          <span className="font-mono uppercase tracking-wider text-white">
            SkillSwap · Peer Skill Exchange &amp; Time-Credit Platform
          </span>
          <span className="font-mono text-[#CCFF00]">
            ROLL NO: {state.rollNumber} · PERSISTED LOCALLY
          </span>
        </div>
        <AcidMarquee
          reverse
          text="LEDGER RECONCILED // 2-HOUR CANCELLATION RULE // MAX 3 ACTIVE BOOKINGS // LIQUID CHROME INTERFACE"
        />
      </footer>
    </div>
  );
}
