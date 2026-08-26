import React from 'react';
import { ArcadeCard } from '../../components/ArcadeCard';
import { ArcadeButton } from '../../components/ArcadeButton';
import { StatusPill } from '../../components/StatusPill';
import { NeonTimer } from '../../components/NeonTimer';
import {
  Users,
  Radio,
  Layers,
  CheckCircle,
  Clock,
  Settings,
  HelpCircle,
  BarChart2,
  Trophy,
  ArrowRight,
  Shield,
  Activity
} from 'lucide-react';
import { AdminQuizState, compareParticipants } from '../../types';

interface AdminDashboardProps {
  adminState: AdminQuizState;
  onNavigate: (route: string) => void;
}

export const AdminDashboardScreen: React.FC<AdminDashboardProps> = ({
  adminState,
  onNavigate,
}) => {
  const participants = [...adminState.participants].sort(compareParticipants);
  const activeCount = participants.filter((p) => p.status === 'ACTIVE').length;
  const joinedCount = participants.filter((p) => p.status !== 'NOT_JOINED').length;
  const submittedCount = participants.filter(
    (p) => p.status === 'SUBMITTED' || p.stage1Submitted || p.stage2Submitted || p.stage3Submitted
  ).length;
  const qualifiedCount = participants.filter((p) => p.status === 'QUALIFIED').length;

  const isLive = adminState.stageLifecycle === 'RUNNING';

  return (
    <div id="admin-dashboard-container" className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 pb-16">
      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-[#140b28] border-2 border-magenta-500/60 p-5 box-glow-magenta">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <span className="font-arcade text-lg sm:text-2xl text-[#ff007f] text-glow-magenta">
              {adminState.quizName}
            </span>
            {isLive ? (
              <StatusPill status="LIVE" size="md" showPulse />
            ) : (
              <StatusPill status="READY" size="md" />
            )}
          </div>
          <p className="font-tech text-xs sm:text-sm text-cyan-300">
            ROOM CODE: <strong className="text-yellow-300 font-arcade">{adminState.roomCode}</strong> • HOST STATUS: NORMAL • OPERATOR AUTH: ROOT
          </p>
        </div>

        {/* Action Button & Stage Timer */}
        <div className="flex items-center gap-4 flex-wrap">
          {adminState.stageDeadline && (
            <NeonTimer
              deadline={adminState.stageDeadline}
              format="mmss"
              label="STAGE DEADLINE"
              size="md"
              accent="auto"
            />
          )}

          <ArcadeButton
            variant="magenta"
            size="md"
            onClick={() => onNavigate('/admin/live')}
            sound="powerup"
          >
            <Radio className="w-4 h-4 mr-1.5" />
            OPEN MISSION CONTROL
          </ArcadeButton>
        </div>
      </div>

      {/* Big Stat Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Tile 1: Total Participants */}
        <ArcadeCard
          accent="cyan"
          title="PLAYERS IN ARENA"
          headerRight={<Users className="w-4 h-4 text-cyan-400" />}
        >
          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="font-digital text-4xl sm:text-5xl text-[#00f3ff] text-glow-cyan font-bold">
                {joinedCount}
              </span>
              <span className="font-arcade text-xs text-slate-400">
                CAP: {adminState.maxParticipants}
              </span>
            </div>
            <div className="w-full bg-black h-2 border border-slate-700">
              <div
                className="h-full bg-cyan-400"
                style={{ width: `${(joinedCount / adminState.maxParticipants) * 100}%` }}
              />
            </div>
            <div className="font-tech text-xs text-slate-300 flex justify-between">
              <span>ACTIVE IN MATCH:</span>
              <strong className="text-cyan-300">{activeCount}</strong>
            </div>
          </div>
        </ArcadeCard>

        {/* Tile 2: Current Stage */}
        <ArcadeCard
          accent="yellow"
          title="CURRENT STAGE"
          headerRight={<Layers className="w-4 h-4 text-yellow-400" />}
        >
          <div className="space-y-2">
            <div className="font-arcade text-lg sm:text-xl text-[#ffe600] text-glow-yellow font-bold truncate">
              {adminState.currentStage}
            </div>
            <div className="font-tech text-xs text-slate-300">
              LIFECYCLE: <strong className="text-yellow-300">{adminState.stageLifecycle}</strong>
            </div>
            <div className="font-tech text-xs text-slate-400">
              {adminState.currentStage === 'STAGE_1' && 'Stage 1: Standard Core (Top 50% Advance)'}
              {adminState.currentStage === 'STAGE_2' && 'Stage 2: Time Attack 20s (Top 50% Advance)'}
              {adminState.currentStage === 'STAGE_3' && 'Stage 3: Final Boss (Podium Top 3)'}
              {adminState.currentStage === 'LOBBY' && 'Lobby: Standing by for start'}
              {adminState.currentStage === 'STATUS' && 'Tournament Cutoff in evaluation'}
            </div>
          </div>
        </ArcadeCard>

        {/* Tile 3: Total Submissions */}
        <ArcadeCard
          accent="green"
          title="SUBMISSIONS LOGGED"
          headerRight={<CheckCircle className="w-4 h-4 text-green-400" />}
        >
          <div className="space-y-2">
            <div className="font-digital text-4xl sm:text-5xl text-[#00ff66] text-glow-green font-bold">
              {submittedCount}
            </div>
            <div className="font-tech text-xs text-slate-300 flex justify-between">
              <span>QUALIFIED SURVIVORS:</span>
              <strong className="text-[#00ff66]">{qualifiedCount}</strong>
            </div>
            <div className="font-tech text-xs text-slate-400">
              Responses evaluated in real-time
            </div>
          </div>
        </ArcadeCard>

        {/* Tile 4: Question Pool */}
        <ArcadeCard
          accent="magenta"
          title="QUESTION REPO"
          headerRight={<HelpCircle className="w-4 h-4 text-magenta-400" />}
        >
          <div className="space-y-2">
            <div className="font-digital text-4xl sm:text-5xl text-[#ff007f] text-glow-magenta font-bold">
              {adminState.questions.length}
            </div>
            <div className="font-tech text-xs text-slate-300 flex justify-between">
              <span>ACROSS 3 STAGES:</span>
              <strong className="text-magenta-300">S1(6) • S2(6) • S3(5)</strong>
            </div>
            <div className="font-tech text-xs text-slate-400">
              Scoring + Negative marking configured
            </div>
          </div>
        </ArcadeCard>
      </div>

      {/* Control Quick Jump Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ArcadeCard
          accent="cyan"
          title="MISSION CONTROL // REALTIME"
          subtitle="STAGE CONTROLS & TIMERS"
        >
          <div className="space-y-3">
            <p className="font-sans text-xs text-slate-300">
              Broadcast start signals, track live active participant counts, inspect Stage 2 distribution matrix, and execute stage cuts.
            </p>
            <ArcadeButton
              variant="cyan"
              size="md"
              fullWidth
              onClick={() => onNavigate('/admin/live')}
            >
              LAUNCH LIVE HOSTING <ArrowRight className="w-4 h-4 ml-1" />
            </ArcadeButton>
          </div>
        </ArcadeCard>

        <ArcadeCard
          accent="gold"
          title="LEADERBOARD & DRILL-DOWN"
          subtitle="SCORING & CSV EXPORT"
        >
          <div className="space-y-3">
            <p className="font-sans text-xs text-slate-300">
              Examine per-question participant answers, verify timestamps, compute stage rankings, and download tournament CSV logs.
            </p>
            <div className="flex gap-2">
              <ArcadeButton
                variant="gold"
                size="md"
                className="flex-1"
                onClick={() => onNavigate('/admin/results')}
              >
                VIEW RESULTS
              </ArcadeButton>
              <ArcadeButton
                variant="yellow"
                size="md"
                className="flex-1"
                onClick={() => onNavigate('/admin/winners')}
              >
                PODIUM
              </ArcadeButton>
            </div>
          </div>
        </ArcadeCard>

        <ArcadeCard
          accent="dark"
          title="ARENA & STAGES SETUP"
          subtitle="SETTINGS & RULES"
        >
          <div className="space-y-3">
            <p className="font-sans text-xs text-slate-300">
              Modify room codes, question counts, duration timers, points per correct node, and participant limit gates.
            </p>
            <div className="flex gap-2">
              <ArcadeButton
                variant="dark"
                size="md"
                className="flex-1"
                onClick={() => onNavigate('/admin/stages')}
              >
                STAGE RULES
              </ArcadeButton>
              <ArcadeButton
                variant="dark"
                size="md"
                className="flex-1"
                onClick={() => onNavigate('/admin/questions')}
              >
                QUESTIONS
              </ArcadeButton>
            </div>
          </div>
        </ArcadeCard>
      </div>

      {/* Live Participants Snippet */}
      <ArcadeCard
        accent="dark"
        title="LIVE PARTICIPANT FEED"
        subtitle="RECENT ACTIVITY IN THIS ROOM"
        headerRight={
          <button
            onClick={() => onNavigate('/admin/participants')}
            className="font-arcade text-[10px] text-cyan-400 hover:underline"
          >
            VIEW ALL ({participants.length}) →
          </button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left font-tech text-xs sm:text-sm">
            <thead className="bg-[#181131] text-cyan-300 uppercase text-xs border-b border-slate-700">
              <tr>
                <th className="p-3">BADGE ID</th>
                <th className="p-3">CALLSIGN</th>
                <th className="p-3">STATUS</th>
                <th className="p-3">S1 / S2 / S3</th>
                <th className="p-3">TOTAL SCORE</th>
                <th className="p-3">JOINED AT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {participants.slice(0, 6).map((p) => (
                <tr key={p.id} className="hover:bg-[#1a1235]/60 transition-colors">
                  <td className="p-3 font-arcade text-xs text-slate-300">{p.id}</td>
                  <td className="p-3 font-bold text-yellow-300">{p.name}</td>
                  <td className="p-3">
                    <StatusPill status={p.status} size="sm" />
                  </td>
                  <td className="p-3 text-slate-300">
                    <span className={p.stage1Submitted ? 'text-green-400' : 'text-slate-600'}>S1</span> •{' '}
                    <span className={p.stage2Submitted ? 'text-green-400' : 'text-slate-600'}>S2</span> •{' '}
                    <span className={p.stage3Submitted ? 'text-green-400' : 'text-slate-600'}>S3</span>
                  </td>
                  <td className="p-3 font-arcade text-xs text-[#00f3ff] font-bold">
                    {p.totalScore} PTS
                  </td>
                  <td className="p-3 text-slate-400">{p.joinedAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ArcadeCard>
    </div>
  );
};
