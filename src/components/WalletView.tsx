import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Download } from 'lucide-react';
import {
  formatSlotTime,
  getMemberBalance,
  getMemberLedger,
  getMemberLedgerSum,
  verifySystemLedgerIntegrity,
} from '../engine/skillswapEngine';
import { LedgerEntryType, Member, SkillSwapState } from '../types/skillswap';
import { ThornStar } from './AcidMotifs';

interface WalletViewProps {
  state: SkillSwapState;
  member: Member;
}

function sanitizeCsvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  const safe = /^[=+\-@\t\r]/.test(escaped) ? `'${escaped}` : escaped;
  return `"${safe}"`;
}

export const WalletView: React.FC<WalletViewProps> = ({ state, member }) => {
  const [filterType, setFilterType] = useState<'all' | LedgerEntryType>('all');

  const ledger = useMemo(() => getMemberLedger(state, member.id), [state, member.id]);
  const balance = useMemo(() => getMemberBalance(state, member.id), [state, member.id]);
  const ledgerSum = useMemo(() => getMemberLedgerSum(state, member.id), [state, member.id]);
  const integrity = useMemo(() => verifySystemLedgerIntegrity(state), [state]);

  const stats = useMemo(() => {
    let earned = 0;
    let spent = 0;
    let refunded = 0;
    for (const entry of ledger) {
      if (entry.type === 'earning') earned += entry.amount;
      if (entry.type === 'booking') spent += Math.abs(entry.amount);
      if (entry.type === 'refund') refunded += entry.amount;
    }
    return { earned, spent, refunded };
  }, [ledger]);

  const filteredLedger = useMemo(() => {
    if (filterType === 'all') return ledger;
    return ledger.filter((entry) => entry.type === filterType);
  }, [ledger, filterType]);

  const handleExportCsv = () => {
    const header = ['Transaction ID', 'Date', 'Type', 'Booking ID', 'Skill', 'Description', 'Amount'];
    const rows = filteredLedger.map((entry) => [
      sanitizeCsvCell(entry.id),
      sanitizeCsvCell(entry.createdAt),
      sanitizeCsvCell(entry.type),
      sanitizeCsvCell(entry.bookingId),
      sanitizeCsvCell(entry.offerTitle),
      sanitizeCsvCell(entry.description),
      String(entry.amount),
    ]);
    const csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `skillswap-ledger-${member.name.toLowerCase().replace(/\s+/g, '-')}-${filterType}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const reconciled = balance === member.startingCredits + ledgerSum && integrity.ok;

  return (
    <div className="space-y-8">
      {/* Reconciliation & Summary Strip */}
      <div className="liquid-card p-5 sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="acid-chromatic font-display text-xl sm:text-2xl font-extrabold uppercase italic tracking-tight text-white">
              {member.name}&apos;s Credit Wallet
            </h2>
            <p className="mt-1 text-sm text-zinc-300">
              Every booking, refund, and teaching earning is permanently recorded in the ledger.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase ${
                reconciled ? 'text-[#CCFF00]' : 'text-[#FF00FF]'
              }`}
            >
              {reconciled ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              {reconciled ? 'Ledger Reconciled' : 'Ledger Integrity Warning'}
            </span>
            <button
              type="button"
              onClick={handleExportCsv}
              className="chrome-btn inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-extrabold uppercase tracking-wider text-black whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-black" />
              <span>Export CSV ({filteredLedger.length})</span>
            </button>
          </div>
        </div>

        {/* Balance Equation Bar */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/15 pt-5 sm:grid-cols-3 lg:grid-cols-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Starting Credits
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-white">
              {member.startingCredits}
            </p>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Net Ledger Sum
            </p>
            <p
              className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                ledgerSum > 0
                  ? 'text-[#CCFF00]'
                  : ledgerSum < 0
                    ? 'text-[#FF00FF]'
                    : 'text-white'
              }`}
            >
              {ledgerSum > 0 ? `+${ledgerSum}` : ledgerSum}
            </p>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#00F0FF]">
              Current Balance
            </p>
            <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-[#CCFF00]">
              {balance} CR
            </p>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Earned / Refunded
            </p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#00F0FF]">
              +{stats.earned} / +{stats.refunded}
            </p>
          </div>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Total Spent
            </p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#FF00FF]">
              -{stats.spent}
            </p>
          </div>
        </div>
      </div>

      {/* Transaction Ledger */}
      <div className="liquid-panel rounded-[20px_36px_18px_32px]">
        <div className="flex flex-col gap-3 border-b border-white/15 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-2">
            <ThornStar className="h-4 w-4 text-[#CCFF00]" />
            <div>
              <h3 className="font-display text-base font-extrabold uppercase tracking-tight text-white">
                Transaction Ledger
              </h3>
              <p className="font-mono text-xs text-zinc-400 tabular-nums">
                {filteredLedger.length} {filteredLedger.length === 1 ? 'ENTRY' : 'ENTRIES'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'booking', 'refund', 'earning'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setFilterType(type)}
                className={`rounded-md px-3 py-1.5 font-mono text-xs font-bold uppercase transition-all whitespace-nowrap shrink-0 ${
                  filterType === type
                    ? 'bg-[#CCFF00] text-black shadow-[0_0_12px_rgba(204,255,0,0.45)]'
                    : 'border border-white/15 bg-black text-zinc-300 hover:border-[#00F0FF] hover:text-white'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {filteredLedger.length === 0 ? (
          <div className="p-8 sm:p-10 text-center">
            <p className="font-display text-base font-bold uppercase text-white">
              No {filterType === 'all' ? '' : filterType} transactions recorded yet
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Starting balance is {member.startingCredits} credits. Book a session or complete a
              mentoring session to generate ledger records.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Stacked Ledger Cards (< 640px) */}
            <div className="divide-y divide-white/10 sm:hidden">
              {filteredLedger.map((entry) => {
                const typeLabel =
                  entry.type === 'booking'
                    ? 'Booking'
                    : entry.type === 'refund'
                      ? 'Refund'
                      : 'Earning';
                const typeClass =
                  entry.type === 'earning'
                    ? 'text-[#CCFF00]'
                    : entry.type === 'refund'
                      ? 'text-[#00F0FF]'
                      : 'text-[#FF00FF]';

                return (
                  <div key={`mob-${entry.id}`} className="space-y-1.5 px-4 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-mono text-xs uppercase">
                        <span className={`font-bold ${typeClass}`}>{typeLabel}</span>
                        <span className="text-white/30">·</span>
                        <span className="text-white">{entry.bookingId}</span>
                      </div>
                      <span
                        className={`font-mono text-sm font-bold tabular-nums ${
                          entry.amount > 0
                            ? 'text-[#CCFF00]'
                            : entry.amount < 0
                              ? 'text-[#FF00FF]'
                              : 'text-zinc-400'
                        }`}
                      >
                        {entry.amount > 0 ? `+${entry.amount}` : entry.amount} CR
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-white">{entry.offerTitle}</p>
                    <p className="text-xs text-zinc-400">{entry.description}</p>
                    <p className="font-mono text-[11px] text-zinc-500 tabular-nums">
                      {formatSlotTime(entry.createdAt)}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Desktop/Tablet Ledger Table (>= 640px) */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-white/15 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                    <th className="px-5 py-3">Date</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Booking</th>
                    <th className="px-4 py-3">Session &amp; Details</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredLedger.map((entry) => {
                    const typeLabel =
                      entry.type === 'booking'
                        ? 'Booking'
                        : entry.type === 'refund'
                          ? 'Refund'
                          : 'Earning';
                    const typeClass =
                      entry.type === 'earning'
                        ? 'text-[#CCFF00]'
                        : entry.type === 'refund'
                          ? 'text-[#00F0FF]'
                          : 'text-[#FF00FF]';

                    return (
                      <tr key={entry.id} className="transition-colors hover:bg-white/5">
                        <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-zinc-400 tabular-nums">
                          {formatSlotTime(entry.createdAt)}
                        </td>
                        <td className={`whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold uppercase ${typeClass}`}>
                          {typeLabel}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-white">
                          {entry.bookingId}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-white">{entry.offerTitle}</p>
                          <p className="text-xs text-zinc-400">{entry.description}</p>
                        </td>
                        <td
                          className={`whitespace-nowrap px-5 py-3.5 text-right font-mono text-sm font-bold tabular-nums ${
                            entry.amount > 0
                              ? 'text-[#CCFF00]'
                              : entry.amount < 0
                                ? 'text-[#FF00FF]'
                                : 'text-zinc-400'
                          }`}
                        >
                          {entry.amount > 0 ? `+${entry.amount}` : entry.amount} CR
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
