import React, { useMemo } from 'react';
import { ArcadeCard } from '../../components/ArcadeCard';
import { ArrowLeft, Clock, Target, ShieldAlert, CheckCircle, XCircle } from 'lucide-react';
import { AdminQuizState, ParticipantRecord } from '../../types';

interface AdminInspectScreenProps {
  adminState: AdminQuizState;
  onNavigate: (route: string) => void;
  participantId: string;
}

export const AdminInspectScreen: React.FC<AdminInspectScreenProps> = ({
  adminState,
  onNavigate,
  participantId,
}) => {
  const participant = useMemo(() => {
    return adminState.participants.find(p => p.id === participantId);
  }, [adminState.participants, participantId]);

  if (!participant) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 min-h-[85vh] flex flex-col justify-center items-center">
        <h2 className="font-arcade text-2xl text-red-500 mb-4">PARTICIPANT NOT FOUND</h2>
        <button
          onClick={() => onNavigate('/admin/participants')}
          className="px-6 py-2 bg-slate-800 text-white font-tech text-sm hover:bg-slate-700 transition-colors"
        >
          RETURN TO DIRECTORY
        </button>
      </div>
    );
  }

  const renderStageBreakdown = (stageNum: 1 | 2 | 3) => {
    const stageQuestions = adminState.questions.filter(q => q.stageNumber === stageNum);
    
    // Sort questions by order
    stageQuestions.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

    return (
      <ArcadeCard
        key={stageNum}
        title={`STAGE ${stageNum} LOGS`}
        subtitle={`SCORE: ${participant[`stage${stageNum}Score`] || 0} PTS`}
        accent={stageNum === 1 ? 'cyan' : stageNum === 2 ? 'magenta' : 'yellow'}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="p-3 font-tech text-[10px] text-slate-400 font-normal uppercase tracking-widest">Q#</th>
                <th className="p-3 font-tech text-[10px] text-slate-400 font-normal uppercase tracking-widest">PROMPT</th>
                <th className="p-3 font-tech text-[10px] text-slate-400 font-normal uppercase tracking-widest text-center">SELECTED</th>
                <th className="p-3 font-tech text-[10px] text-slate-400 font-normal uppercase tracking-widest text-center">CORRECT</th>
                <th className="p-3 font-tech text-[10px] text-slate-400 font-normal uppercase tracking-widest text-center">RESULT</th>
                <th className="p-3 font-tech text-[10px] text-slate-400 font-normal uppercase tracking-widest text-center">PTS</th>
                <th className="p-3 font-tech text-[10px] text-slate-400 font-normal uppercase tracking-widest text-right">TIME (s)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {stageQuestions.map((q, idx) => {
                const answer = participant.answers[q.id];
                const isAnswered = !!answer;
                
                return (
                  <tr key={q.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-3 font-digital text-lg text-slate-300">{(idx + 1).toString().padStart(2, '0')}</td>
                    <td className="p-3 font-sans text-sm text-slate-300 max-w-md truncate">
                      {q.prompt}
                      {!isAnswered && <div className="text-xs text-slate-500 font-tech mt-1">NO RESPONSE LOGGED</div>}
                    </td>
                    <td className="p-3 text-center font-bold text-slate-300">
                      {isAnswered ? ['A', 'B', 'C', 'D'][answer.selectedOption] : '-'}
                    </td>
                    <td className="p-3 text-center font-bold text-slate-400">
                      {['A', 'B', 'C', 'D'][q.correctOptionIndex]}
                    </td>
                    <td className="p-3 text-center">
                      {isAnswered ? (
                        answer.actualIsCorrect ? (
                          <div className="flex items-center justify-center gap-1 text-emerald-400">
                            <CheckCircle className="w-4 h-4" />
                            <span className="text-xs font-bold">CORRECT</span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-1 text-red-400">
                            <XCircle className="w-4 h-4" />
                            <span className="text-xs font-bold">INCORRECT</span>
                          </div>
                        )
                      ) : (
                        <span className="text-slate-600 font-tech text-xs">-</span>
                      )}
                    </td>
                    <td className="p-3 text-center font-digital text-lg">
                      <span className={isAnswered && answer.pointsAwarded && answer.pointsAwarded > 0 ? 'text-emerald-400' : isAnswered && answer.pointsAwarded && answer.pointsAwarded < 0 ? 'text-red-400' : 'text-slate-500'}>
                        {isAnswered ? (answer.pointsAwarded! > 0 ? `+${answer.pointsAwarded}` : answer.pointsAwarded) : '-'}
                      </span>
                    </td>
                    <td className="p-3 text-right font-digital text-lg text-slate-300">
                      {isAnswered ? answer.timeSeconds.toFixed(3) : '-'}
                    </td>
                  </tr>
                );
              })}
              {stageQuestions.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-6 text-center font-tech text-sm text-slate-500">
                    NO QUESTIONS FOUND FOR THIS STAGE
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </ArcadeCard>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 min-h-[85vh] space-y-8 animate-in fade-in duration-300 pb-20">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => onNavigate('/admin/participants')}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors rounded group"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          </button>
          <div>
            <h1 className="font-arcade text-2xl text-white tracking-widest flex items-center gap-3">
              {participant.name}
            </h1>
            <div className="font-tech text-xs text-slate-400 tracking-widest uppercase mt-1 flex items-center gap-4">
              <span>CODE: {participant.id.substring(0,8)}</span>
              <span>•</span>
              <span className={
                participant.status === 'ELIMINATED' ? 'text-red-400' :
                participant.status === 'QUALIFIED' ? 'text-emerald-400' : 'text-cyan-400'
              }>
                {participant.status}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-[#150f2c] border border-slate-700 p-6 flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <Target className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <div className="font-tech text-xs text-slate-400 uppercase tracking-widest">TOTAL SCORE</div>
            <div className="font-digital text-4xl text-emerald-400 text-glow-green mt-1">
              {participant.totalScore}
            </div>
          </div>
        </div>

        <div className="bg-[#150f2c] border border-slate-700 p-6 flex items-center gap-4">
          <div className="w-12 h-12 bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6 text-cyan-400" />
          </div>
          <div>
            <div className="font-tech text-xs text-slate-400 uppercase tracking-widest">TOTAL TIME</div>
            <div className="font-digital text-4xl text-cyan-400 text-glow-cyan mt-1">
              {participant.totalTimeSeconds ? participant.totalTimeSeconds.toFixed(3) : '0.000'}s
            </div>
          </div>
        </div>

        <div className="bg-[#150f2c] border border-slate-700 p-6 flex items-center gap-4">
          <div className="w-12 h-12 bg-red-500/10 border border-red-500/30 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-6 h-6 text-red-400" />
          </div>
          <div>
            <div className="font-tech text-xs text-slate-400 uppercase tracking-widest">SECURITY STRIKES</div>
            <div className="font-digital text-4xl text-red-400 text-glow-red mt-1">
              {participant.securityStrikes || 0}
            </div>
          </div>
        </div>
      </div>

      {/* Stage Breakdowns */}
      <div className="space-y-8">
        {renderStageBreakdown(1)}
        {renderStageBreakdown(2)}
        {renderStageBreakdown(3)}
      </div>

      {/* Full Timeline */}
      <ArcadeCard title="FULL TIMELINE" subtitle="CHRONOLOGICAL EVENTS" accent="magenta">
        <div className="space-y-4">
          {[1, 2, 3].map(stageNum => {
            const startedAt = participant[`stage${stageNum as 1|2|3}StartedAt`];
            const completedAt = participant[`stage${stageNum as 1|2|3}CompletedAt`];
            
            const stageAnswers = Object.entries(participant.answers || {})
              .map(([qId, ans]) => ({ qId, ...(ans as any) }))
              .filter(ans => {
                const q = adminState.questions.find(q => q.id === ans.qId);
                return q && q.stageNumber === stageNum;
              })
              .sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime());

            if (!startedAt && stageAnswers.length === 0) return null;

            return (
              <div key={stageNum} className="border border-slate-800 p-4 bg-slate-900/50">
                <h3 className="font-arcade text-lg text-magenta-400 mb-4">STAGE {stageNum}</h3>
                <div className="space-y-2 border-l-2 border-slate-800 ml-2 pl-4">
                  {startedAt && (
                    <div className="flex items-center gap-4 text-sm font-tech text-slate-400">
                      <div className="w-24 text-right">{new Date(startedAt).toLocaleTimeString()}</div>
                      <div className="w-2 h-2 rounded-full bg-cyan-400 -ml-[21px]" />
                      <div>STAGE STARTED</div>
                    </div>
                  )}
                  
                  {stageAnswers.map(ans => (
                    <div key={ans.qId} className="flex items-center gap-4 text-sm font-tech">
                      <div className="w-24 text-right text-slate-500">{new Date(ans.submittedAt).toLocaleTimeString()}</div>
                      <div className={`w-2 h-2 rounded-full -ml-[21px] ${ans.actualIsCorrect ? 'bg-emerald-400' : 'bg-red-400'}`} />
                      <div className="flex-1">
                        ANSWERED <span className="text-white">Q{adminState.questions.find(q => q.id === ans.qId)?.questionNumber}</span> 
                        {' '}(OPT {['A', 'B', 'C', 'D'][ans.selectedOption]})
                      </div>
                      <div className={ans.actualIsCorrect ? 'text-emerald-400' : 'text-red-400'}>
                        {ans.pointsAwarded! > 0 ? `+${ans.pointsAwarded}` : ans.pointsAwarded} PTS
                      </div>
                    </div>
                  ))}

                  {completedAt && (
                    <div className="flex items-center gap-4 text-sm font-tech text-slate-400">
                      <div className="w-24 text-right">{new Date(completedAt).toLocaleTimeString()}</div>
                      <div className="w-2 h-2 rounded-full bg-magenta-400 -ml-[21px]" />
                      <div>STAGE COMPLETED</div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {(!participant.stage1StartedAt && !participant.stage2StartedAt && !participant.stage3StartedAt && Object.keys(participant.answers || {}).length === 0) && (
            <div className="text-center font-tech text-slate-500 py-8">
              NO TIMELINE EVENTS RECORDED
            </div>
          )}
        </div>
      </ArcadeCard>
    </div>
  );
};
