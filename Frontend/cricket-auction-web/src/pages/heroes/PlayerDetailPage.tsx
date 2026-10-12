import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Trophy,
  Heart,
  UserPlus,
  UserCheck,
  Zap,
  Shield,
  Award,
  Calendar,
  Sparkles,
  TrendingUp,
  Activity,
  CheckCircle2,
  Share2,
  ArrowLeft
} from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Player, PlayerCareerStat, PlayerAchievement, Team, HeroScoreDetail, PlayerRanking } from '@/types/cricketHeroes';
import { HeroScoreBadge } from '@/components/heroes/HeroScoreBadge';
import { useAuth } from '@/contexts/CricketHeroesAuthContext';

export const PlayerDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();

  const [player, setPlayer] = useState<(Player & {
    careerStats: PlayerCareerStat[];
    achievements: PlayerAchievement[];
    teams: Team[];
    heroScoreDetail?: HeroScoreDetail;
    rankings: PlayerRanking[];
    recentBatting: any[];
    recentBowling: any[];
  }) | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'batting' | 'bowling' | 'achievements' | 'heroscore' | 'teams'>('overview');

  const [isFavorited, setIsFavorited] = useState<boolean>(false);
  const [isFollowed, setIsFollowed] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  useEffect(() => {
    if (id) {
      setLoading(true);
      cricketApi.getPlayerById(Number(id))
        .then((res) => {
          if (res.data.success && res.data.data) {
            setPlayer(res.data.data);
            setIsFavorited(res.data.data.isFavorited ?? false);
            setIsFollowed(res.data.data.isFollowed ?? false);
          }
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [id]);

  const handleFavoriteToggle = async () => {
    if (!isAuthenticated || !player) {
      alert('Please log in to add favorites.');
      return;
    }
    setActionLoading(true);
    try {
      if (isFavorited) {
        await cricketApi.removeFavorite(player.id);
        setIsFavorited(false);
      } else {
        await cricketApi.addFavorite(player.id);
        setIsFavorited(true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!isAuthenticated || !player) {
      alert('Please log in to follow players.');
      return;
    }
    setActionLoading(true);
    try {
      if (isFollowed) {
        await cricketApi.unfollowPlayer(player.id);
        setIsFollowed(false);
      } else {
        await cricketApi.followPlayer(player.id);
        setIsFollowed(true);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin" />
        <p className="text-xs font-semibold text-slate-400">Loading player profile...</p>
      </div>
    );
  }

  if (!player) {
    return (
      <div className="max-w-xl mx-auto py-24 text-center space-y-4">
        <Trophy className="w-12 h-12 text-slate-600 mx-auto" />
        <h2 className="text-xl font-bold text-white">Player Not Found</h2>
        <Link to="/players" className="inline-block px-5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs">
          Return to Players
        </Link>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'batting', label: 'Batting Career' },
    { id: 'bowling', label: 'Bowling Career' },
    { id: 'heroscore', label: 'Hero Score Breakdown' },
    { id: 'achievements', label: `Achievements (${player.achievements?.length ?? 0})` },
    { id: 'teams', label: 'Teams & Squads' },
  ];

  return (
    <div className="space-y-8 pb-20">
      {/* 1. Profile Hero Banner */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#0e172e] via-[#090e1a] to-[#070b14] border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12">
          {/* Back button */}
          <Link to="/players" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white mb-6">
            <ArrowLeft className="w-4 h-4" /> Back to Players
          </Link>

          <div className="flex flex-col lg:flex-row items-center lg:items-start gap-8">
            {/* Player Avatar */}
            <div className="relative group shrink-0">
              <div className="w-44 h-44 sm:w-52 sm:h-52 rounded-3xl overflow-hidden bg-slate-900 border-2 border-emerald-500/40 p-1 shadow-[0_0_40px_rgba(16,185,129,0.25)]">
                <img
                  src={player.profileImage || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500'}
                  alt={player.fullName}
                  className="w-full h-full object-cover rounded-2xl"
                />
              </div>
              {player.jerseyNumber && (
                <div className="absolute -bottom-3 -right-3 bg-slate-900 border-2 border-emerald-500 text-emerald-400 font-black text-base px-3 py-1 rounded-xl shadow-xl">
                  #{player.jerseyNumber}
                </div>
              )}
            </div>

            {/* Profile Info Details */}
            <div className="flex-1 text-center lg:text-left space-y-4">
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                  {player.playingRole}
                </span>
                {player.isRetired && (
                  <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-bold uppercase tracking-wider">
                    Legend (Retired)
                  </span>
                )}
                <span className="text-xs text-slate-400 font-medium">
                  {player.followersCount} Followers
                </span>
              </div>

              <div>
                <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
                  {player.fullName}
                </h1>
                <p className="text-base font-semibold text-emerald-400 mt-1">{player.displayName}</p>
              </div>

              {/* Attributes row */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 text-xs text-slate-300">
                <div className="flex items-center gap-1.5 font-semibold">
                  {player.countryFlagImage && <img src={player.countryFlagImage} alt="" className="w-4 h-3 rounded-sm" />}
                  <span>{player.countryName || player.nationality}</span>
                </div>
                <span>•</span>
                <span>Bat: <strong className="text-white">{player.battingStyle}</strong></span>
                <span>•</span>
                <span>Bowl: <strong className="text-white">{player.bowlingStyle}</strong></span>
                {player.age && (
                  <>
                    <span>•</span>
                    <span>Age: <strong className="text-white">{player.age} yrs</strong></span>
                  </>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleFollowToggle}
                  disabled={actionLoading}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs transition-all ${
                    isFollowed
                      ? 'bg-slate-800 text-slate-200 border border-slate-700'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg'
                  }`}
                >
                  {isFollowed ? <UserCheck className="w-4 h-4 text-emerald-400" /> : <UserPlus className="w-4 h-4" />}
                  {isFollowed ? 'Following' : 'Follow Player'}
                </button>

                <button
                  type="button"
                  onClick={handleFavoriteToggle}
                  disabled={actionLoading}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs border transition-all ${
                    isFavorited
                      ? 'bg-red-500/20 text-red-400 border-red-500/40'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isFavorited ? 'fill-red-500' : ''}`} />
                  {isFavorited ? 'Favorited' : 'Add to Favorites'}
                </button>

                <Link
                  to={`/compare?ids=${player.id}`}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-emerald-500 text-slate-200 text-xs font-bold transition-all"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-400" /> Compare Player
                </Link>
              </div>
            </div>

            {/* Big Hero Score Gauge */}
            <div className="shrink-0 p-6 rounded-3xl bg-slate-900/90 border border-slate-800 flex flex-col items-center justify-center shadow-2xl">
              <HeroScoreBadge score={player.heroScore} level={player.performanceLevel} size="xl" />
              <span className="text-[11px] font-semibold text-slate-400 mt-2">Form: <strong className="text-emerald-400">{player.recentForm}</strong></span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex overflow-x-auto gap-2 pb-2 border-b border-slate-800">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                activeTab === t.id
                  ? 'bg-emerald-500 text-slate-950 shadow-md'
                  : 'bg-slate-900/80 text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Tab Contents */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Biography */}
            {player.biography && (
              <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Biography</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{player.biography}</p>
              </div>
            )}

            {/* Quick Aggregated Career Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Runs</span>
                <span className="block text-3xl font-black text-white mt-1">{player.totalRuns.toLocaleString()}</span>
              </div>
              <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Centuries (100s)</span>
                <span className="block text-3xl font-black text-amber-400 mt-1">{player.totalHundreds}</span>
              </div>
              <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Fifties (50s)</span>
                <span className="block text-3xl font-black text-emerald-400 mt-1">{player.totalFifties}</span>
              </div>
              <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 text-center">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Wickets</span>
                <span className="block text-3xl font-black text-blue-400 mt-1">{player.totalWickets}</span>
              </div>
            </div>

            {/* Career Stats Summary Table */}
            <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">All Formats Career Record</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-3">Format</th>
                      <th className="p-3">Mat</th>
                      <th className="p-3">Inns</th>
                      <th className="p-3">Runs</th>
                      <th className="p-3">HS</th>
                      <th className="p-3">Avg</th>
                      <th className="p-3">SR</th>
                      <th className="p-3">100s</th>
                      <th className="p-3">50s</th>
                      <th className="p-3">Wkts</th>
                      <th className="p-3">BBI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                    {player.careerStats.map((stat) => (
                      <tr key={stat.id} className="hover:bg-slate-800/40">
                        <td className="p-3 font-bold text-emerald-400">{stat.format}</td>
                        <td className="p-3">{stat.matches}</td>
                        <td className="p-3">{stat.innings}</td>
                        <td className="p-3 font-bold text-white">{stat.runs}</td>
                        <td className="p-3">{stat.highestScore}</td>
                        <td className="p-3 text-amber-400">{stat.battingAverage.toFixed(2)}</td>
                        <td className="p-3">{stat.battingStrikeRate.toFixed(2)}</td>
                        <td className="p-3 font-bold text-amber-400">{stat.hundreds}</td>
                        <td className="p-3">{stat.fifties}</td>
                        <td className="p-3 font-bold text-blue-400">{stat.wickets}</td>
                        <td className="p-3">{stat.bestBowlingMatch || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* BATTING TAB */}
        {activeTab === 'batting' && (
          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Detailed Batting Statistics</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="p-3">Format</th>
                    <th className="p-3">Matches</th>
                    <th className="p-3">Innings</th>
                    <th className="p-3">Not Out</th>
                    <th className="p-3">Runs</th>
                    <th className="p-3">Highest Score</th>
                    <th className="p-3">Average</th>
                    <th className="p-3">Balls Faced</th>
                    <th className="p-3">Strike Rate</th>
                    <th className="p-3">100s</th>
                    <th className="p-3">50s</th>
                    <th className="p-3">4s</th>
                    <th className="p-3">6s</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                  {player.careerStats.map((stat) => (
                    <tr key={stat.id} className="hover:bg-slate-800/40">
                      <td className="p-3 font-bold text-emerald-400">{stat.format}</td>
                      <td className="p-3">{stat.matches}</td>
                      <td className="p-3">{stat.innings}</td>
                      <td className="p-3 text-slate-400">{stat.notOuts}</td>
                      <td className="p-3 font-bold text-white text-sm">{stat.runs.toLocaleString()}</td>
                      <td className="p-3 font-bold">{stat.highestScore}</td>
                      <td className="p-3 text-amber-400 font-bold">{stat.battingAverage.toFixed(2)}</td>
                      <td className="p-3 text-slate-400">{stat.ballsFaced.toLocaleString()}</td>
                      <td className="p-3 font-bold text-emerald-400">{stat.battingStrikeRate.toFixed(2)}</td>
                      <td className="p-3 font-bold text-amber-400">{stat.hundreds}</td>
                      <td className="p-3">{stat.fifties}</td>
                      <td className="p-3">{stat.fours}</td>
                      <td className="p-3 text-blue-400 font-bold">{stat.sixes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* BOWLING TAB */}
        {activeTab === 'bowling' && (
          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Detailed Bowling Statistics</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/80 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="p-3">Format</th>
                    <th className="p-3">Matches</th>
                    <th className="p-3">Innings</th>
                    <th className="p-3">Overs</th>
                    <th className="p-3">Maidens</th>
                    <th className="p-3">Runs</th>
                    <th className="p-3">Wickets</th>
                    <th className="p-3">BBI</th>
                    <th className="p-3">Average</th>
                    <th className="p-3">Economy</th>
                    <th className="p-3">Strike Rate</th>
                    <th className="p-3">5W</th>
                    <th className="p-3">10W</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-semibold text-slate-200">
                  {player.careerStats.map((stat) => (
                    <tr key={stat.id} className="hover:bg-slate-800/40">
                      <td className="p-3 font-bold text-emerald-400">{stat.format}</td>
                      <td className="p-3">{stat.matches}</td>
                      <td className="p-3">{stat.bowlingInnings || stat.innings}</td>
                      <td className="p-3">{stat.oversBowled}</td>
                      <td className="p-3">{stat.maidens}</td>
                      <td className="p-3">{stat.runsConceded}</td>
                      <td className="p-3 font-bold text-blue-400 text-sm">{stat.wickets}</td>
                      <td className="p-3 font-bold">{stat.bestBowlingMatch || '-'}</td>
                      <td className="p-3 text-amber-400 font-bold">{stat.bowlingAverage.toFixed(2)}</td>
                      <td className="p-3 text-emerald-400 font-bold">{stat.economyRate.toFixed(2)}</td>
                      <td className="p-3">{stat.bowlingStrikeRate.toFixed(2)}</td>
                      <td className="p-3 font-bold text-purple-400">{stat.fiveWickets}</td>
                      <td className="p-3">{stat.tenWickets}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* HERO SCORE TAB */}
        {activeTab === 'heroscore' && player.heroScoreDetail && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="text-xs font-semibold text-slate-400 uppercase">Performance Score (30%)</span>
                <span className="block text-2xl font-black text-emerald-400">{player.heroScoreDetail.performanceScore.toFixed(1)}</span>
                <p className="text-[11px] text-slate-400">Total runs, centuries, wickets & match winner metrics.</p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="text-xs font-semibold text-slate-400 uppercase">Consistency Index (20%)</span>
                <span className="block text-2xl font-black text-blue-400">{player.heroScoreDetail.consistencyScore.toFixed(1)}</span>
                <p className="text-[11px] text-slate-400">Batting average and steady contribution rate across innings.</p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="text-xs font-semibold text-slate-400 uppercase">Recent Form (20%)</span>
                <span className="block text-2xl font-black text-amber-400">{player.heroScoreDetail.recentFormScore.toFixed(1)}</span>
                <p className="text-[11px] text-slate-400">Rolling recent performance across past 5 match outings.</p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="text-xs font-semibold text-slate-400 uppercase">Match Impact (15%)</span>
                <span className="block text-2xl font-black text-purple-400">{player.heroScoreDetail.matchImpactScore.toFixed(1)}</span>
                <p className="text-[11px] text-slate-400">High-leverage innings, game finishes and breakthroughs.</p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="text-xs font-semibold text-slate-400 uppercase">Awards & Honors (10%)</span>
                <span className="block text-2xl font-black text-yellow-400">{player.heroScoreDetail.awardsScore.toFixed(1)}</span>
                <p className="text-[11px] text-slate-400">ICC trophies, Player of Tournaments and records.</p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
                <span className="text-xs font-semibold text-slate-400 uppercase">Big Match Impact (5%)</span>
                <span className="block text-2xl font-black text-rose-400">{player.heroScoreDetail.bigMatchImpactScore.toFixed(1)}</span>
                <p className="text-[11px] text-slate-400">World Cup knockouts and final performance ratings.</p>
              </div>
            </div>
          </div>
        )}

        {/* ACHIEVEMENTS TAB */}
        {activeTab === 'achievements' && (
          <div className="space-y-4">
            {player.achievements.length === 0 ? (
              <div className="p-12 text-center rounded-2xl bg-slate-900 border border-slate-800">
                <Award className="w-10 h-10 text-slate-600 mx-auto mb-2" />
                <p className="text-xs text-slate-400">No achievements recorded yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {player.achievements.map((ach) => (
                  <div key={ach.id} className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex items-start gap-4">
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 shrink-0">
                      <Award className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">{ach.category || 'Milestone'}</span>
                      <h4 className="text-base font-bold text-white mt-0.5">{ach.title}</h4>
                      {ach.description && <p className="text-xs text-slate-300 mt-1">{ach.description}</p>}
                      {ach.tournament && <p className="text-[11px] text-slate-400 mt-2">Tournament: {ach.tournament}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TEAMS TAB */}
        {activeTab === 'teams' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {player.teams.map((t) => (
              <Link key={t.id} to={`/teams/${t.id}`} className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 flex items-center gap-4 transition-all">
                <img src={t.teamLogo || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=100'} alt="" className="w-12 h-12 rounded-xl object-cover" />
                <div>
                  <h4 className="text-sm font-bold text-white">{t.teamName}</h4>
                  <span className="text-xs text-emerald-400">{t.teamType}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PlayerDetailPage;
