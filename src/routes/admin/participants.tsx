import React, { useState } from 'react';
import { ArcadeCard } from '../../components/ArcadeCard';
import { ArcadeButton } from '../../components/ArcadeButton';
import { StatusPill } from '../../components/StatusPill';
import { Search, UserCheck, ShieldAlert, Trophy, CheckCircle, RefreshCw, Clock, Code2 } from 'lucide-react';
import { AdminQuizState, ParticipantRecord, ParticipantStatus, compareParticipants, formatDuration } from '../../types';
import { playRetroSound } from '../../lib/audio';

interface AdminParticipantsProps {
  adminState: AdminQuizState;
  onNavigate: (route: string) => void;
}

export const AdminParticipantsScreen: React.FC<AdminParticipantsProps> = ({
  adminState,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedParticipant, setSelectedParticipant] = useState<ParticipantRecord | null>(null);

  const participants = [...adminState.participants].sort(compareParticipants);

  const filtered = participants.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id.toLowerCase().includes(searchQuery.toLowerCase());

    if (statusFilter === 'ALL') return matchesSearch;
    return matchesSearch && p.status === statusFilter;
  });

  return (
    <div id="admin-participants-directory" className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-arcade text-xl text-[#00f3ff] text-glow-cyan">
            ARENA PARTICIPANTS DIRECTORY
          </h2>
          <p className="font-tech text-xs sm:text-sm text-slate-400">
            TOTAL REGISTERED: <strong className="text-yellow-300">{participants.length}</strong> • ACTIVE CAP: {adminState.maxParticipants}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <ArcadeButton
            variant="cyan"
            size="sm"
            onClick={() => onNavigate('/admin/live')}
          >
            MISSION CONTROL →
          </ArcadeButton>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-4 bg-[#120a24] p-4 border-2 border-slate-700">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="FILTER BY BADGE ID OR CALLSIGN..."
            className="w-full bg-black/70 border border-slate-700 focus:border-cyan-400 font-tech text-xs sm:text-sm text-white pl-9 pr-4 py-2 uppercase"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {['ALL', 'ACTIVE', 'JOINED', 'SUBMITTED', 'QUALIFIED', 'ELIMINATED'].map((st) => (
            <button
              key={st}
              onClick={() => {
                setStatusFilter(st);
                playRetroSound('select');
              }}
              className={`
                px-3 py-1.5 font-arcade text-[10px] transition-all cursor-pointer whitespace-nowrap border
                ${
                  statusFilter === st
                    ? 'bg-[#00f3ff]/20 border-[#00f3ff] text-[#00f3ff] font-bold'
                    : 'bg-black/50 border-slate-800 text-slate-400 hover:border-slate-600'
                }
              `}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Main Table + Detail Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={selectedParticipant ? 'lg:col-span-8' : 'lg:col-span-12'}>
          <ArcadeCard
            accent="dark"
            title={`PLAYER MANIFEST (${filtered.length})`}
            subtitle="SELECT ROW TO INSPECT DRILL-DOWN ANSWERS"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left font-tech text-xs sm:text-sm">
                <thead className="bg-[#181131] text-cyan-300 uppercase text-xs border-b border-slate-700">
                  <tr>
                    <th className="p-3">RANK</th>
                    <th className="p-3">CALLSIGN</th>
                    <th className="p-3">STATUS</th>
                    <th className="p-3">S1 / S2 / S3</th>
                    <th className="p-3">SECURITY</th>
                    <th className="p-3">TOTAL TIME</th>
                    <th className="p-3">SCORE</th>
                    <th className="p-3">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filtered.map((p, idx) => {
                    const isSelected = selectedParticipant?.id === p.id;
                    const strikes = p.securityStrikes || 0;

                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedParticipant(p)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#2a1b54] text-white'
                            : 'hover:bg-[#1a1235]/70'
                        }`}
                      >
                        <td className="p-3 font-arcade text-xs text-yellow-300">
                          #{idx + 1}
                        </td>
                        <td className="p-3">
                          <div className="font-bold text-yellow-300">{p.name}</div>
                          <div className="text-[10px] text-slate-500 font-arcade">{p.id}</div>
                        </td>
                        <td className="p-3">
                          <StatusPill status={p.status} size="sm" />
                        </td>
                        <td className="p-3 text-slate-300">
                          <span className={p.stage1Submitted ? 'text-green-400 font-bold' : 'text-slate-600'}>
                            S1
                          </span>{' '}
                          •{' '}
                          <span className={p.stage2Submitted ? 'text-green-400 font-bold' : 'text-slate-600'}>
                            S2
                          </span>{' '}
                          •{' '}
                          <span className={p.stage3Submitted ? 'text-green-400 font-bold' : 'text-slate-600'}>
                            S3
                          </span>
                        </td>
                        <td className="p-3 font-tech text-xs">
                          {strikes > 0 ? (
                            <span className="inline-flex items-center gap-1 font-arcade text-[10px] text-red-400 bg-red-950/60 border border-red-800/80 px-2 py-0.5 rounded">
                              <ShieldAlert className="w-3 h-3 text-red-400" />
                              {strikes} STRIKE{strikes > 1 ? 'S' : ''}
                            </span>
                          ) : (
                            <span className="text-emerald-400 text-[11px] flex items-center gap-1">
                              <CheckCircle className="w-3 h-3" />
                              CLEAN
                            </span>
                          )}
                        </td>
                        <td className="p-3 font-tech text-xs text-cyan-300">
                          {formatDuration(p.totalTimeSeconds)}
                        </td>
                        <td className="p-3 font-arcade text-xs">
                          {p.scoreIntegrityValid === false ? (
                            <span className="text-red-400 bg-red-950/50 px-2 py-0.5 border border-red-500/50">
                              {p.totalScore} PTS (ERR)
                            </span>
                          ) : (
                            <span className="text-[#00f3ff] font-bold">
                              {p.totalScore} PTS
                            </span>
                          )}
                        </td>
                        <td className="p-3">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedParticipant(p);
                              playRetroSound('select');
                            }}
                            className="font-arcade text-[10px] text-cyan-300 hover:text-white underline cursor-pointer"
                          >
                            INSPECT
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {filtered.length === 0 && (
                <div className="p-8 text-center text-slate-400 font-tech">
                  NO PARTICIPANTS FOUND MATCHING FILTER CRITERIA
                </div>
              )}
            </div>
          </ArcadeCard>
        </div>

        {/* Right Detail Pane */}
        {selectedParticipant && (
          <div className="lg:col-span-4">
            <div className="sticky top-20">
              <ArcadeCard
                accent="cyan"
                title={`INSPECT: ${selectedParticipant.name}`}
                subtitle={`BADGE ID: ${selectedParticipant.id}`}
                headerRight={
                  <button
                    onClick={() => setSelectedParticipant(null)}
                    className="font-arcade text-xs text-slate-400 hover:text-white"
                  >
                    [X]
                  </button>
                }
              >
                <div className="space-y-4 font-tech">
                  {/* Status & Total Points */}
                  <div className="flex justify-between items-center">
                    <div className="flex-1 bg-slate-900 border border-slate-700 p-3 mr-4 flex justify-between items-center">
                      <span className="font-tech text-xs text-slate-400 uppercase tracking-widest">TOTAL SCORE</span>
                      <div className="text-right">
                        {selectedParticipant.scoreIntegrityValid === false ? (
                          <div className="text-red-400 font-digital text-xl text-glow-red animate-pulse">
                            {selectedParticipant.totalScore} <span className="text-sm">⚠️ MISMATCH</span>
                          </div>
                        ) : (
                          <span className="text-[#00f3ff] font-digital text-xl text-glow-cyan">
                            {selectedParticipant.totalScore} PTS
                          </span>
                        )}
                      </div>
                    </div>
                    <StatusPill status={selectedParticipant.status} size="md" />
                  </div>

                  {/* Stage Progress Breakdown */}
                  <div className="space-y-1.5 text-xs">
                    <span className="font-arcade text-[10px] text-cyan-300">STAGE PROGRESSION</span>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-2 bg-[#120a24] border border-slate-700">
                        <div className="font-arcade text-[10px] text-slate-400">STAGE 1</div>
                        <div className={selectedParticipant.stage1Submitted ? 'text-green-400 font-bold' : 'text-slate-500'}>
                          {selectedParticipant.stage1Submitted ? 'DONE' : 'PENDING'}
                        </div>
                      </div>
                      <div className="p-2 bg-[#120a24] border border-slate-700">
                        <div className="font-arcade text-[10px] text-slate-400">STAGE 2</div>
                        <div className={selectedParticipant.stage2Submitted ? 'text-green-400 font-bold' : 'text-slate-500'}>
                          {selectedParticipant.stage2Submitted ? 'DONE' : 'PENDING'}
                        </div>
                      </div>
                      <div className="p-2 bg-[#120a24] border border-slate-700">
                        <div className="font-arcade text-[10px] text-slate-400">STAGE 3</div>
                        <div className={selectedParticipant.stage3Submitted ? 'text-green-400 font-bold' : 'text-slate-500'}>
                          {selectedParticipant.stage3Submitted ? 'DONE' : 'PENDING'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Security Infractions Section */}
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-arcade text-[10px] text-red-400 flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3 text-red-400" />
                        PROCTORING INFRACTIONS ({selectedParticipant.securityStrikes || 0})
                      </span>
                    </div>
                    {(!selectedParticipant.securityLogs || selectedParticipant.securityLogs.length === 0) ? (
                      <div className="p-2.5 bg-black/40 border border-slate-800 text-emerald-400 text-xs text-center flex items-center justify-center gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5" />
                        NO SECURITY INFRACTIONS RECORDED
                      </div>
                    ) : (
                      <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                        {selectedParticipant.securityLogs.map((log) => (
                          <div
                            key={log.id}
                            className="p-2 bg-red-950/40 border border-red-800/60 text-xs text-red-200 space-y-1"
                          >
                            <div className="flex items-center justify-between font-arcade text-[10px] text-yellow-300">
                              <span>
                                {log.type === 'TAB_SWITCH' && 'TAB SWITCH'}
                                {log.type === 'WINDOW_BLUR' && 'WINDOW BLUR'}
                                {log.type === 'FULLSCREEN_EXIT' && 'FULLSCREEN EXIT'}
                              </span>
                              <span className="text-slate-400">{log.timestamp}</span>
                            </div>
                            <p className="text-[11px] text-slate-300 font-sans leading-tight">
                              {log.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Inspect Full Timeline Button */}
                  <div className="pt-2 pb-2">
                    <button
                      onClick={() => onNavigate(`/admin/inspect/${selectedParticipant.id}`)}
                      className="w-full py-3 bg-cyan-900/30 hover:bg-cyan-900/50 border border-cyan-500/50 text-cyan-300 font-arcade text-xs tracking-widest transition-colors flex items-center justify-center gap-2"
                    >
                      <Code2 className="w-4 h-4" />
                      INSPECT FULL TIMELINE
                    </button>
                  </div>

                  {/* Answers Recorded */}
                  <div className="space-y-2 text-xs">
                    <span className="font-arcade text-[10px] text-cyan-300">LOGGED TRANSMISSIONS</span>
                    <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                      {Object.keys(selectedParticipant.answers || {}).length === 0 ? (
                        <div className="p-3 bg-black/40 border border-slate-800 text-slate-500 text-center">
                          NO ACTIVE ANSWERS TRANSMITTED YET
                        </div>
                      ) : (
                        Object.entries(selectedParticipant.answers || {}).map(([qId, ans]) => {
                          const answerData = ans as { selectedOption: number; isCorrect: boolean; actualIsCorrect?: boolean; pointsAwarded?: number };
                          const isActuallyCorrect = answerData.actualIsCorrect ?? answerData.isCorrect;
                          return (
                            <div
                              key={qId}
                              className={`p-2 border flex justify-between items-center ${
                                isActuallyCorrect
                                  ? 'bg-green-950/40 border-green-700/60 text-green-300'
                                  : 'bg-red-950/40 border-red-700/60 text-red-300'
                              }`}
                            >
                              <span>NODE {qId.substring(0,6)} (OPT {['A', 'B', 'C', 'D'][answerData.selectedOption]})</span>
                              <div className="flex gap-4">
                                <span className={isActuallyCorrect ? 'text-emerald-400' : 'text-red-400'}>
                                  {answerData.pointsAwarded! > 0 ? `+${answerData.pointsAwarded}` : answerData.pointsAwarded} PTS
                                </span>
                                <span className="font-bold w-24 text-right">
                                  {isActuallyCorrect ? '✓ CORRECT' : '✗ INCORRECT'}
                                </span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </ArcadeCard>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
