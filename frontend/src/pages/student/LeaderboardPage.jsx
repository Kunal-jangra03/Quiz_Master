import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { analyticsApi } from '../../api/analyticsApi';
import { showToast } from '../../features/ui/uiSlice';
import EmptyState from '../../components/EmptyState';
import { Award, ArrowLeft, Clock, ShieldCheck, Trophy, Medal } from 'lucide-react';

const LeaderboardPage = () => {
  const { id: testId } = useParams();
  const dispatch = useDispatch();

  const [leaderboardData, setLeaderboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        setLoading(true);
        const res = await analyticsApi.getTestLeaderboard(testId);
        setLeaderboardData(res.data);
      } catch (err) {
        dispatch(showToast('error', 'Failed to load leaderboard.'));
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [testId, dispatch]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!leaderboardData) return null;

  const { test, totalParticipants, leaderboard = [] } = leaderboardData;

  const getRankBadge = (rank) => {
    if (rank === 1) return <span className="text-amber-500 font-bold text-base flex items-center gap-1">🥇 #1</span>;
    if (rank === 2) return <span className="text-slate-400 font-bold text-base flex items-center gap-1">🥈 #2</span>;
    if (rank === 3) return <span className="text-amber-700 font-bold text-base flex items-center gap-1">🥉 #3</span>;
    return <span className="text-slate-600 font-semibold text-sm">#{rank}</span>;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 py-4">
      {/* Back button */}
      <Link
        to="/student"
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </Link>

      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-2">
        <div className="flex items-center gap-2 text-indigo-600">
          <Trophy className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-wider">Official Examination Leaderboard</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {test.title}
        </h1>
        <p className="text-xs text-slate-500">
          Rankings are determined by total score in descending order. Ties are resolved by the earliest timestamp of completion.
        </p>
      </div>

      {/* Leaderboard Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        {leaderboard.length === 0 ? (
          <div className="p-12">
            <EmptyState
              icon={Medal}
              title="No submitted attempts yet"
              description="Be the first candidate to take this exam and claim the top ranking!"
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-6">Rank</th>
                  <th className="py-3.5 px-6">Candidate Name</th>
                  <th className="py-3.5 px-6">Score</th>
                  <th className="py-3.5 px-6">Percentage</th>
                  <th className="py-3.5 px-6">Percentile</th>
                  <th className="py-3.5 px-6 text-right">Time Taken</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaderboard.map((cand) => (
                  <tr key={cand.rank} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-6 font-bold">{getRankBadge(cand.rank)}</td>
                    <td className="py-4 px-6 font-semibold text-slate-900 flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs">
                        {cand.userName.charAt(0)}
                      </div>
                      <span>{cand.userName}</span>
                    </td>
                    <td className="py-4 px-6 font-mono font-bold text-indigo-600">
                      {cand.score} / {cand.maxScore}
                    </td>
                    <td className="py-4 px-6 font-bold text-slate-800">{cand.percentage}%</td>
                    <td className="py-4 px-6 font-semibold text-emerald-600">
                      {cand.percentile}th %tile
                    </td>
                    <td className="py-4 px-6 text-right font-mono text-slate-500">
                      {cand.timeTakenSeconds > 0
                        ? `${Math.floor(cand.timeTakenSeconds / 60)}m ${cand.timeTakenSeconds % 60}s`
                        : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default LeaderboardPage;
