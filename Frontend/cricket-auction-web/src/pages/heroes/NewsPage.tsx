import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cricketApi } from '@/services/cricketHeroesApi';
import { News } from '@/types/cricketHeroes';
import { Newspaper, Calendar, User, Eye, Search, Flame, ArrowRight, BookOpen, Clock } from 'lucide-react';

export default function NewsPage() {
  const [newsList, setNewsList] = useState<News[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const categories = ['All', 'Match Report', 'Player Analysis', 'Tournament News', 'Editorial', 'Transfer & Auction'];

  const fetchNews = async () => {
    try {
      setLoading(true);
      const res = await cricketApi.getNews({
        pageNumber: page,
        pageSize: 9,
        search: search || undefined,
        category: category !== 'All' ? category : undefined,
      });

      if (res.data.success && res.data.data) {
        setNewsList(res.data.data.items || []);
        setTotalPages(res.data.data.totalPages || 1);
      }
    } catch (err) {
      console.error('Error fetching news:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNews();
  }, [page, category]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchNews();
  };

  const featured = newsList.length > 0 ? newsList[0] : null;
  const recentArticles = newsList.length > 0 ? newsList.slice(1) : [];

  return (
    <div className="w-full py-6 space-y-8 animate-fadeIn">
      {/* Header Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/40 border border-slate-800 p-8 md:p-10 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold uppercase tracking-wider">
              <Newspaper className="w-3.5 h-3.5" />
              Cricket Heroes Newsroom
            </div>
            <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight">
              Headlines, Insights & Tactical Breakdown
            </h1>
            <p className="text-slate-400 text-sm md:text-base max-w-2xl">
              Deep-dive player analysis, tournament updates, statistical milestones, and exclusive editorial coverage from the international cricketing arena.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="relative min-w-[280px] md:min-w-[340px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search articles, series, players..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-2xl bg-slate-950/80 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-all shadow-inner"
            />
          </form>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none border-b border-slate-800">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => {
              setCategory(cat);
              setPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              category === cat
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Hero Featured Article (If on Page 1 and no search) */}
      {page === 1 && !search && featured && (
        <div className="group relative rounded-3xl overflow-hidden bg-slate-900 border border-slate-800 hover:border-indigo-500/40 transition-all shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-0">
          <div className="lg:col-span-7 relative h-72 lg:h-auto min-h-[320px] overflow-hidden bg-slate-950">
            <img
              src={featured.featuredImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1200&q=80'}
              alt={featured.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-slate-900"></div>
            <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-600 text-white text-xs font-black uppercase tracking-wider shadow-lg">
              <Flame className="w-3.5 h-3.5 fill-white" /> Featured Story
            </div>
          </div>

          <div className="lg:col-span-5 p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="px-2.5 py-0.5 rounded-md bg-slate-800 text-indigo-400 font-bold border border-indigo-500/20">
                  {featured.category}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(featured.publishedDate).toLocaleDateString()}
                </span>
                <span className="flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" />
                  {featured.viewsCount} reads
                </span>
              </div>

              <Link to={`/news/${featured.slug || featured.id}`}>
                <h2 className="text-2xl lg:text-3xl font-black text-white hover:text-indigo-400 transition-colors leading-tight">
                  {featured.title}
                </h2>
              </Link>

              <p className="text-slate-400 text-sm line-clamp-3 leading-relaxed">
                {featured.summary || featured.content.substring(0, 160) + '...'}
              </p>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-800">
              <div className="flex items-center gap-2 text-xs text-slate-300 font-medium">
                <User className="w-4 h-4 text-indigo-400" />
                <span>{featured.author || 'Cricket Heroes Editorial'}</span>
              </div>
              <Link
                to={`/news/${featured.slug || featured.id}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/20"
              >
                Read Full Story <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* News Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-80 rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse"></div>
          ))}
        </div>
      ) : newsList.length === 0 ? (
        <div className="text-center py-20 bg-slate-900/30 rounded-3xl border border-slate-800">
          <BookOpen className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">No news stories found</h3>
          <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">
            Try adjusting your search criteria or explore other categories.
          </p>
          <button
            onClick={() => {
              setSearch('');
              setCategory('All');
              setPage(1);
            }}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-all"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(page === 1 && !search ? recentArticles : newsList).map((item) => (
            <article
              key={item.id}
              className="group flex flex-col bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300"
            >
              <div className="relative h-48 overflow-hidden bg-slate-950">
                <img
                  src={item.featuredImage || 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=600&q=80'}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/80 backdrop-blur border border-slate-700 text-indigo-400 text-[10px] font-black uppercase tracking-wider">
                  {item.category}
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-3 text-[11px] text-slate-400 font-medium">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(item.publishedDate).toLocaleDateString()}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      {item.viewsCount}
                    </span>
                  </div>

                  <Link to={`/news/${item.slug || item.id}`}>
                    <h3 className="text-lg font-bold text-white group-hover:text-indigo-400 transition-colors line-clamp-2 leading-snug">
                      {item.title}
                    </h3>
                  </Link>

                  <p className="text-slate-400 text-xs line-clamp-2 leading-relaxed">
                    {item.summary || item.content.substring(0, 110) + '...'}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-slate-400 flex items-center gap-1.5 font-medium text-[11px]">
                    <User className="w-3.5 h-3.5 text-indigo-400" />
                    {item.author || 'Cricket Heroes'}
                  </span>
                  <Link
                    to={`/news/${item.slug || item.id}`}
                    className="text-indigo-400 font-bold hover:text-indigo-300 inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform text-xs"
                  >
                    Read <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-6">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-800 transition-colors"
          >
            Previous
          </button>
          <span className="text-xs text-slate-400 font-semibold px-3">
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page === totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-800 transition-colors"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
