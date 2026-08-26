import React, { useState } from "react";
import { ArcadeCard } from "../../components/ArcadeCard";
import { ArcadeButton } from "../../components/ArcadeButton";
import { Save, CheckCircle2, Zap, Flame, Clock, Users } from "lucide-react";
import { AdminQuizState, StageConfig } from "../../types";
import { playRetroSound } from "../../lib/audio";

interface AdminStagesProps {
  adminState: AdminQuizState;
  onUpdateStageConfig: (stageNum: 1 | 2 | 3, config: Partial<StageConfig>) => void;
  onNavigate: (route: string) => void;
}

export const AdminStagesScreen: React.FC<AdminStagesProps> = ({
  adminState,
  onUpdateStageConfig,
}) => {
  const [stagesData, setStagesData] = useState<Record<1 | 2 | 3, StageConfig>>(adminState.stages);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleChange = (stageNum: 1 | 2 | 3, field: keyof StageConfig, value: unknown) => {
    setStagesData((prev) => ({
      ...prev,
      [stageNum]: { ...prev[stageNum], [field]: value },
    }));
  };

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateStageConfig(1, stagesData[1]);
    onUpdateStageConfig(2, stagesData[2]);
    onUpdateStageConfig(3, stagesData[3]);
    setSavedSuccess(true);
    playRetroSound("powerup");
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const totalJoined = adminState.participants.filter((p) => p.status !== "NOT_JOINED").length;
  const stage1Eligible = totalJoined;
  const stage1Cutoff = Math.max(1, Math.ceil(stage1Eligible * 0.5));
  const stage2Eligible = adminState.participants.filter(
    (p) => p.status === "QUALIFIED"
  ).length || stage1Cutoff;
  const stage2Cutoff = Math.max(1, Math.ceil(stage2Eligible * 0.5));
  const stage3Cutoff = 3;

  return (
    <div id="admin-stages-config" className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 pb-16">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-arcade text-xl text-[#00f3ff] text-glow-cyan">STAGE PROGRESSION &amp; CUTOFF MATRIX</h2>
          <p className="font-tech text-xs sm:text-sm text-slate-400">CONFIGURE 3-TIER TECHNICAL TOURNAMENT BRACKET</p>
        </div>
        <ArcadeButton variant="cyan" size="md" onClick={handleSaveAll} sound="powerup">
          <Save className="w-4 h-4 mr-1.5" />SAVE ALL 3 STAGES
        </ArcadeButton>
      </div>

      <div className="bg-[#090514] border-2 border-cyan-800/60 p-4 font-tech text-xs text-slate-300 flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-yellow-400 shrink-0" />
          <span className="font-arcade text-[10px] text-yellow-300">LIVE PARTICIPANTS: {totalJoined}</span>
        </div>
        <span><strong className="text-cyan-300">S1→S2:</strong> Top {stage1Cutoff} (50% of {stage1Eligible})</span>
        <span><strong className="text-yellow-300">S2→S3:</strong> Top {stage2Cutoff} (50% of {stage2Eligible})</span>
        <span><strong className="text-red-300">S3 Podium:</strong> Top {stage3Cutoff}</span>
        <span className="font-arcade text-[9px] text-slate-500 italic w-full">Cutoffs are computed automatically from live participant count.</span>
      </div>

      {savedSuccess && (
        <div className="p-3 bg-green-950/80 border-2 border-[#00ff66] text-[#00ff66] font-tech text-xs sm:text-sm font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /><span>ALL STAGE CONFIGURATIONS SAVED SUCCESSFULLY</span>
        </div>
      )}

      <form onSubmit={handleSaveAll} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ArcadeCard accent="cyan" title="STAGE 1: SYSTEM BOOT" subtitle="CORE ARCHITECTURE & SYSTEMS" headerRight={<Zap className="w-4 h-4 text-cyan-400" />}>
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="font-arcade text-[10px] text-cyan-300">STAGE TITLE</label>
              <input type="text" value={stagesData[1].title} onChange={(e) => handleChange(1, "title", e.target.value)} className="w-full bg-black/70 border border-slate-700 focus:border-cyan-400 font-tech text-xs text-white p-2" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-arcade text-[10px] text-cyan-300">QUESTIONS</label>
                <input type="number" min={1} max={50} value={isNaN(stagesData[1].questionCount) ? "" : stagesData[1].questionCount} onChange={(e) => handleChange(1, "questionCount", parseInt(e.target.value, 10) || 0)} className="w-full bg-black/70 border border-slate-700 font-arcade text-xs text-cyan-300 p-2" />
              </div>
              <div className="space-y-1">
                <label className="font-arcade text-[10px] text-cyan-300">DURATION (SEC)</label>
                <input type="number" min={30} max={3600} value={isNaN(stagesData[1].durationSeconds) ? "" : stagesData[1].durationSeconds} onChange={(e) => handleChange(1, "durationSeconds", parseInt(e.target.value, 10) || 0)} className="w-full bg-black/70 border border-slate-700 font-arcade text-xs text-yellow-300 p-2" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-arcade text-[10px] text-cyan-300">PTS / CORRECT</label>
                <input type="number" min={1} value={isNaN(stagesData[1].pointsPerCorrect) ? "" : stagesData[1].pointsPerCorrect} onChange={(e) => handleChange(1, "pointsPerCorrect", parseInt(e.target.value, 10) || 0)} className="w-full bg-black/70 border border-slate-700 font-arcade text-xs text-green-400 p-2" />
              </div>
              <div className="space-y-1">
                <label className="font-arcade text-[10px] text-cyan-300">NEG PENALTY</label>
                <input type="number" min={0} value={isNaN(stagesData[1].negativeMarking) ? "" : stagesData[1].negativeMarking} onChange={(e) => handleChange(1, "negativeMarking", parseInt(e.target.value, 10) || 0)} className="w-full bg-black/70 border border-slate-700 font-arcade text-xs text-red-400 p-2" />
              </div>
            </div>
            <div className="bg-[#090514] p-3 border border-cyan-900/60 font-tech text-xs text-slate-300">
              Cutoff: <strong className="text-cyan-300">Top 50%</strong> = <strong className="text-yellow-300">{stage1Cutoff}</strong> advance. Free navigation, no negative marking.
            </div>
          </div>
        </ArcadeCard>

        <ArcadeCard accent="yellow" title="STAGE 2: SPEED RUN" subtitle="TIME-ATTACK (20s PER NODE)" headerRight={<Clock className="w-4 h-4 text-yellow-400" />}>
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="font-arcade text-[10px] text-yellow-300">STAGE TITLE</label>
              <input type="text" value={stagesData[2].title} onChange={(e) => handleChange(2, "title", e.target.value)} className="w-full bg-black/70 border border-slate-700 focus:border-yellow-400 font-tech text-xs text-white p-2" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-arcade text-[10px] text-yellow-300">QUESTIONS</label>
                <input type="number" min={1} max={50} value={isNaN(stagesData[2].questionCount) ? "" : stagesData[2].questionCount} onChange={(e) => handleChange(2, "questionCount", parseInt(e.target.value, 10) || 0)} className="w-full bg-black/70 border border-slate-700 font-arcade text-xs text-yellow-300 p-2" />
              </div>
              <div className="space-y-1">
                <label className="font-arcade text-[10px] text-yellow-300">SEC / QUESTION</label>
                <input type="number" min={5} max={120} value={stagesData[2].perQuestionSeconds || 20} onChange={(e) => handleChange(2, "perQuestionSeconds", parseFloat(e.target.value) || 20)} className="w-full bg-black/70 border border-slate-700 font-arcade text-xs text-yellow-300 p-2" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-arcade text-[10px] text-yellow-300">PTS / CORRECT</label>
                <input type="number" min={1} value={isNaN(stagesData[2].pointsPerCorrect) ? "" : stagesData[2].pointsPerCorrect} onChange={(e) => handleChange(2, "pointsPerCorrect", parseInt(e.target.value, 10) || 0)} className="w-full bg-black/70 border border-slate-700 font-arcade text-xs text-green-400 p-2" />
              </div>
              <div className="space-y-1">
                <label className="font-arcade text-[10px] text-yellow-300">DURATION (SEC)</label>
                <input type="number" min={30} max={3600} value={isNaN(stagesData[2].durationSeconds) ? "" : stagesData[2].durationSeconds} onChange={(e) => handleChange(2, "durationSeconds", parseInt(e.target.value, 10) || 0)} className="w-full bg-black/70 border border-slate-700 font-arcade text-xs text-yellow-300 p-2" />
              </div>
            </div>
            <div className="bg-[#140e02] p-3 border border-yellow-900/60 font-tech text-xs text-yellow-200">
              Cutoff: <strong className="text-yellow-300">Top 50%</strong> = <strong className="text-white">{stage2Cutoff}</strong> advance. Sequential only — auto-advance on timeout.
            </div>
          </div>
        </ArcadeCard>

        <ArcadeCard accent="red" title="STAGE 3: FINAL BOSS" subtitle="MAINFRAME OVERLOAD" headerRight={<Flame className="w-4 h-4 text-red-400" />}>
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="font-arcade text-[10px] text-red-400">STAGE TITLE</label>
              <input type="text" value={stagesData[3].title} onChange={(e) => handleChange(3, "title", e.target.value)} className="w-full bg-black/70 border border-slate-700 focus:border-red-400 font-tech text-xs text-white p-2" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-arcade text-[10px] text-red-400">QUESTIONS</label>
                <input type="number" min={1} max={50} value={isNaN(stagesData[3].questionCount) ? "" : stagesData[3].questionCount} onChange={(e) => handleChange(3, "questionCount", parseInt(e.target.value, 10) || 0)} className="w-full bg-black/70 border border-slate-700 font-arcade text-xs text-red-400 p-2" />
              </div>
              <div className="space-y-1">
                <label className="font-arcade text-[10px] text-red-400">DURATION (SEC)</label>
                <input type="number" min={30} max={3600} value={isNaN(stagesData[3].durationSeconds) ? "" : stagesData[3].durationSeconds} onChange={(e) => handleChange(3, "durationSeconds", parseInt(e.target.value, 10) || 0)} className="w-full bg-black/70 border border-slate-700 font-arcade text-xs text-yellow-300 p-2" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-arcade text-[10px] text-red-400">PTS / CORRECT</label>
                <input type="number" min={1} value={isNaN(stagesData[3].pointsPerCorrect) ? "" : stagesData[3].pointsPerCorrect} onChange={(e) => handleChange(3, "pointsPerCorrect", parseInt(e.target.value, 10) || 0)} className="w-full bg-black/70 border border-slate-700 font-arcade text-xs text-green-400 p-2" />
              </div>
              <div className="space-y-1">
                <label className="font-arcade text-[10px] text-red-400">NEG PENALTY (-pts)</label>
                <input type="number" min={0} value={isNaN(stagesData[3].negativeMarking) ? "" : stagesData[3].negativeMarking} onChange={(e) => handleChange(3, "negativeMarking", parseInt(e.target.value, 10) || 0)} className="w-full bg-black/70 border border-slate-700 font-arcade text-xs text-red-400 p-2" />
              </div>
            </div>
            <div className="bg-[#1a0508] p-3 border border-red-900/60 font-tech text-xs text-red-200">
              Winners: <strong className="text-amber-300">Top {stage3Cutoff} Podium Victors</strong> crowned champions. Free navigation with negative marking.
            </div>
          </div>
        </ArcadeCard>
      </form>
    </div>
  );
};
