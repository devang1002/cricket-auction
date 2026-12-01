import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Search, Users, Trophy, ArrowRight, MapPin } from 'lucide-react';
import { cricketApi } from '@/services/cricketHeroesApi';
import { Team, Country } from '@/types/cricketHeroes';

export const TeamsPage: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [search, setSearch] = useState<string>('');
  const [teamType, setTeamType] = useState<string>('ALL');
  const [countryId, setCountryId] = useState<number | undefined>(undefined);

  useEffect(() => {
    cricketApi.getCountries().then((res) => {
      if (res.data.success) setCountries(res.data.data);
    });
  }, []);

  const fetchTeams = async () => {
    setLoading(true);
    try {
      const res = await cricketApi.getTeams({
        search,
        teamType: teamType === 'ALL' ? undefined : teamType,
        countryId,
        pageSize: 30,
      });
      if (res.data.success && res.data.data) {
        setTeams(res.data.data.items);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, [teamType, countryId]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight flex items-center gap-3">
            <Shield className="w-8 h-8 text-blue-400 shrink-0" />
            <span>Teams & <span className="blue-gradient-text">Franchises</span></span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">Explore national teams, IPL franchises, and domestic cricket clubs</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl glass-panel bg-slate-900/80 border border-slate-800 shadow-xl">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchTeams()}
            placeholder="Search team name..."
            className="w-full bg-slate-950 border border-slate-800 focus:border-blue-600 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        <select
          value={teamType}
          onChange={(e) => setTeamType(e.target.value)}
          className="bg-slate-950 border border-slate-800 text-slate-200 text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:border-blue-600 cursor-pointer"
        >
          <option value="ALL" className="bg-slate-950 text-white">All Team Types</option>
          <option value="International" className="bg-slate-950 text-white">International Teams</option>
          <option value="Franchise" className="bg-slate-950 text-white">Franchise / League Teams</option>
          <option value="Domestic" className="bg-slate-950 text-white">Domestic Cricket Teams</option>
        </select>

        <select
          value={countryId ?? ''}
          onChange={(e) => setCountryId(e.target.value ? Number(e.target.value) : undefined)}
          className="bg-slate-950 border border-slate-800 text-slate-200 text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none focus:border-blue-600 cursor-pointer"
        >
          <option value="" className="bg-slate-950 text-white">All Countries</option>
          {countries.map((c) => (
            <option key={c.id} value={c.id} className="bg-slate-950 text-white">{c.name}</option>
          ))}
        </select>
      </div>

      {/* Grid of Teams */}
      {loading ? (
        <div className="py-24 text-center">
          <div className="w-10 h-10 border-4 border-slate-800 border-t-blue-600 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-400 font-mono">Loading teams...</p>
        </div>
      ) : teams.length === 0 ? (
        <div className="py-20 text-center rounded-2xl glass-panel bg-slate-900/60 border border-slate-800 shadow-xl">
          <Shield className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white">No teams found</h3>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {teams.map((t) => (
            <Link
              key={t.id}
              to={`/teams/${t.id}`}
              className="group p-6 rounded-3xl glass-panel bg-slate-900/80 hover:bg-slate-900/95 border border-slate-800/90 hover:border-blue-600/50 shadow-xl transition-all block space-y-5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-slate-950 p-2 border border-slate-800 flex items-center justify-center shrink-0 shadow-inner">
                    {t.teamLogo && !t.teamLogo.includes('unsplash') ? (
                      <img src={t.teamLogo} alt="" className="w-full h-full object-cover rounded-xl" />
                    ) : (
                      <div className="w-full h-full rounded-xl bg-gradient-to-br from-blue-600 via-indigo-700 to-slate-950 flex flex-col items-center justify-center text-white">
                        <span className="font-mono font-black text-xs">{t.shortName || t.teamName?.substring(0, 2).toUpperCase()}</span>
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white group-hover:text-blue-400 font-display transition-colors line-clamp-1">
                      {t.teamName}
                    </h3>
                    <span className="text-xs font-mono font-bold text-blue-400 uppercase tracking-wider">{t.shortName}</span>
                    <p className="text-[11px] text-slate-400 font-mono">{t.teamType} • {t.countryName || 'Global'}</p>
                  </div>
                </div>
              </div>

              {/* Home Ground & Leadership */}
              <div className="space-y-1.5 text-xs text-slate-300 pt-2 border-t border-slate-800/80">
                {t.captain && (
                  <p><span className="text-slate-500">Captain:</span> <strong className="text-white font-semibold">{t.captain}</strong></p>
                )}
                {t.coach && (
                  <p><span className="text-slate-500">Head Coach:</span> <strong className="text-white font-semibold">{t.coach}</strong></p>
                )}
                {t.homeGround && (
                  <p className="flex items-center gap-1 text-slate-400 truncate">
                    <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span className="truncate">{t.homeGround}</span>
                  </p>
                )}
              </div>

              {/* View Squad CTA */}
              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-bold text-blue-400 font-mono">
                <span>Explore Squad & Fixtures</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default TeamsPage;
