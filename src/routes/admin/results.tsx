import React, { useState } from "react";
import { ArcadeCard } from "../../components/ArcadeCard";
import { ArcadeButton } from "../../components/ArcadeButton";
import { StatusPill } from "../../components/StatusPill";
import { Download, Trophy, Search, CheckCircle2, Timer, Clock, Zap, Flame } from "lucide-react";
import { AdminQuizState, compareParticipants, compareStage1Participants, compareStage2Participants, compareStage3Participants, formatDuration } from "../../types";
import { playRetroSound } from "../../lib/audio";

interface AdminResultsProps {
  adminState: AdminQuizState;
  onNavigate: (route: string) => void;
}

type LeaderboardTab = "OVERALL" | "STAGE_1" | "STAGE_2" | "STAGE_3";

export const AdminResultsScreen: React.FC<AdminResultsProps> = ({ adminState, onNavigate }) => {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<LeaderboardTab>("OVERALL");

  const allParticipants = [...adminState.participants];

  // Per-tab sorted lists
  const overallSorted = [...allParticipants].sort(compareParticipants);
  const stage1Sorted = [...allParticipants]
    .filter((p) => p.stage1Submitted || p.stage1Score > 0)
    .sort(compareStage1Participants);
  const stage2Sorted = [...allParticipants]
    .filter((p) => p.stage2Submitted || p.stage2Score > 0)
    .sort(compareStage2Participants);
  const stage3Sorted = [...allParticipants]
    .filter((p) => p.stage3Submitted || p.stage3Score > 0)
    .sort(compareStage3Participants);

  const getSortedList = () => {
    switch (activeTab) {
      case "STAGE_1": return stage1Sorted;
      case "STAGE_2": return stage2Sorted;
      case "STAGE_3": return stage3Sorted;
      default: return overallSorted;
    }
  };

  const participants = getSortedList();
  const filtered = participants.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.id.toLowerCase().includes(search.toLowerCase())
  );

  const handleExportCSV = () => {
    playRetroSound("powerup");
    const headers = ["Rank", "Participant ID", "Callsign", "Status", "Total Score", "S1 Score", "S2 Score", "S3 Score", "Total Time", "Joined Time"];
    const rows = overallSorted.map((p, idx) => [
      idx + 1, p.id, p.name, p.status, p.totalScore, p.stage1Score, p.stage2Score, p.stage3Score,
      formatDuration(p.totalTimeSeconds), p.joinedAt,
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", `techquiz_results_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const TABS: { key: LeaderboardTab; label: string; icon: React.ReactNode; color: string }[] = [
    { key: "OVERALL", label: "OVERALL FINAL", icon: <Trophy className="w-3.5 h-3.5" />, color: "cyan" },
    { key: "STAGE_1", label: "STAGE 1 // BOOT", icon: <Zap className="w-3.5 h-3.5" />, color: "cyan" },
    { key: "STAGE_2", label: "STAGE 2 // SPEED", icon: <Timer className="w-3.5 h-3.5" />, color: "yellow" },
    { key: "STAGE_3", label: "STAGE 3 // BOSS", icon: <Flame className="w-3.5 h-3.5" />, color: "red" },
  ];

  const getScoreForTab = (p: typeof participants[0]) => {
    switch (activeTab) {
      case "STAGE_1": return p.stage1Score;
      case "STAGE_2": return p.stage2Score;
      case "STAGE_3": return p.stage3Score;
      default: return p.totalScore;
    }
  };

  const top3 = overallSorted.slice(0, 3);

  return (
    <div id="admin-results-analytics" className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-arcade text-xl text-[#00f3ff] text-glow-cyan">SPCA TECHQUIZ TOURNAMENT RESULTS</h2>
          <p className="font-tech text-xs sm:text-sm text-slate-400">OFFICIAL LEADERBOARD — RANKED BY SCORE WITH TIMING TIE-BREAKER</p>
        </div>
        <div className="flex items-center gap-3">
          <ArcadeButton variant="gold" size="md" onClick={handleExportCSV} sound="coin">
            <Download className="w-4 h-4 mr-1.5" />EXPORT CSV LOGS
          </ArcadeButton>
          <ArcadeButton variant="yellow" size="md" onClick={() => onNavigate("/admin/winners")} className="animate-pulse shadow-lg shadow-yellow-500/20">
            <Trophy className="w-4 h-4 mr-1.5 text-yellow-300" />PODIUM VIEW
          </ArcadeButton>
        </div>
      </div>

      {/* Tie-breaker Rule Banner */}
      <div className="bg-[#120826] border border-cyan-500/40 p-3 flex items-center justify-between font-tech text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <Timer className="w-4 h-4 text-yellow-400 shrink-0" />
          <span>
            <strong className="text-yellow-300">RANKING CRITERIA:</strong> Winners ranked by{" "}
            <strong className="text-white">HIGHEST SCORE</strong>. Ties broken by{" "}
            <strong className="text-cyan-300">FASTEST TOTAL TIME</strong>.
          </span>
        </div>
        <span className="font-arcade text-[10px] text-cyan-400 hidden md:inline">AUTONOMOUS VERIFICATION ACTIVE</span>
      </div>

      {/* Top 3 Overall Podium Preview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {top3.map((p, idx) => {
          const colors = [
            { border: "border-[#ffb700]", bg: "bg-[#ffb700]/10", text: "text-[#ffb700]", badge: "1ST PLACE CHAMPION" },
            { border: "border-slate-400", bg: "bg-slate-500/10", text: "text-slate-200", badge: "2ND PLACE RUNNER-UP" },
            { border: "border-amber-700", bg: "bg-amber-800/10", text: "text-amber-400", badge: "3RD PLACE BRONZE" },
          ][idx];
          return (
            <div key={p.id} className={`p-4 border-2 ${colors.border} ${colors.bg} flex items-center justify-between`}>
              <div className="space-y-1">
                <span className={`font-arcade text-[10px] ${colors.text} font-bold tracking-wider`}>{colors.badge}</span>
                <div className="font-tech text-lg text-white font-bold">{p.name}</div>
                <div className="font-tech text-xs text-cyan-300 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-cyan-400" />TIME: {formatDuration(p.totalTimeSeconds)}
                </div>
              </div>
              <div className="text-right">
                <div className={`font-digital text-3xl font-bold ${colors.text}`}>{p.totalScore}</div>
                <span className="font-tech text-xs text-slate-400">POINTS</span>
              </div>
            </div>
          );
        })}
        {top3.length === 0 && (
          <div className="md:col-span-3 p-6 text-center font-tech text-slate-500 border border-slate-800">
            NO COMPLETED PARTICIPANTS YET — TOURNAMENT IN PROGRESS
          </div>
        )}
      </div>

      {/* Stage Leaderboard Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => { setActiveTab(tab.key); playRetroSound("select"); }}
            className={`flex items-center gap-1.5 px-4 py-2 font-arcade text-[10px] border transition-all cursor-pointer ${
              activeTab === tab.key
                ? "bg-[#00f3ff]/20 border-[#00f3ff] text-[#00f3ff]"
                : "bg-black/60 border-slate-700 text-slate-400 hover:border-slate-500"
            }`}
          >
            {tab.icon}{tab.label}
          </button>
        ))}
      </div>

      {/* Leaderboard Table */}
      <ArcadeCard
        accent="cyan"
        title={`${activeTab === "OVERALL" ? "COMPLETE ARENA LEADERBOARD" : `${activeTab.replace("_", " ")} LEADERBOARD`}`}
        subtitle={`PARTICIPANTS: ${filtered.length}`}
        headerRight={
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="SEARCH CALLSIGN..."
              className="bg-black/60 border border-slate-700 font-tech text-xs text-white pl-8 pr-3 py-1.5 uppercase"
            />
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left font-tech text-xs sm:text-sm">
            <thead className="bg-[#181131] text-cyan-300 uppercase text-xs border-b border-slate-700">
              <tr>
                <th className="p-3">RANK</th>
                <th className="p-3">CALLSIGN</th>
                <th className="p-3">STATUS</th>
                {activeTab === "OVERALL" ? (
                  <>
                    <th className="p-3">S1 PTS</th>
                    <th className="p-3">S2 PTS</th>
                    <th className="p-3">S3 PTS</th>
                    <th className="p-3">TOTAL TIME</th>
                    <th className="p-3">TOTAL</th>
                  </>
                ) : (
                  <>
                    <th className="p-3">SCORE</th>
                    <th className="p-3">SUBMITTED</th>
                    <th className="p-3">TIME</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filtered.map((p, idx) => (
                <tr key={p.id} className="hover:bg-[#1a1235]/60 transition-colors">
                  <td className="p-3 font-arcade text-xs text-yellow-300">#{idx + 1}</td>
                  <td className="p-3">
                    <div className="font-bold text-white">{p.name}</div>
                    <div className="text-[10px] text-slate-500 font-arcade truncate max-w-[120px]">{p.id.substring(0, 8)}…</div>
                  </td>
                  <td className="p-3"><StatusPill status={p.status} size="sm" /></td>
                  {activeTab === "OVERALL" ? (
                    <>
                      <td className="p-3 font-tech text-xs text-cyan-300">{p.stage1Score}</td>
                      <td className="p-3 font-tech text-xs text-yellow-300">{p.stage2Score}</td>
                      <td className="p-3 font-tech text-xs text-red-400">{p.stage3Score}</td>
                      <td className="p-3 font-tech text-xs text-slate-300">{formatDuration(p.totalTimeSeconds)}</td>
                      <td className="p-3 font-arcade text-xs text-yellow-300 font-bold">{p.totalScore} PTS</td>
                    </>
                  ) : (
                    <>
                      <td className="p-3 font-arcade text-xs text-yellow-300 font-bold">{getScoreForTab(p)} PTS</td>
                      <td className="p-3">
                        {(activeTab === "STAGE_1" ? p.stage1Submitted : activeTab === "STAGE_2" ? p.stage2Submitted : p.stage3Submitted) ? (
                          <CheckCircle2 className="w-4 h-4 text-green-400" />
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>
                      <td className="p-3 font-tech text-xs text-cyan-300">{formatDuration(activeTab === "STAGE_1" ? p.stage1TimeSeconds : activeTab === "STAGE_2" ? p.stage2TimeSeconds : p.stage3TimeSeconds)}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="p-8 text-center text-slate-400 font-tech">
              {activeTab === "OVERALL"
                ? "NO PARTICIPANTS FOUND"
                : `NO PARTICIPANTS HAVE COMPLETED ${activeTab.replace("_", " ")} YET`}
            </div>
          )}
        </div>
      </ArcadeCard>
    </div>
  );
};
