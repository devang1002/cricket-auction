import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { cricketApi } from '@/services/cricketHeroesApi';
import { News } from '@/types/cricketHeroes';
import {
  Calendar,
  User,
  Eye,
  ArrowLeft,
  Share2,
  Bookmark,
  Sparkles,
  TrendingUp,
  Clock,
  CheckCircle,
} from 'lucide-react';

export default function NewsDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<News | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [recentNews, setRecentNews] = useState<News[]>([]);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    const fetchArticle = async () => {
      if (!slug) return;
      try {
        setLoading(true);
        const res = await cricketApi.getNewsBySlug(slug);
        if (res.data.success && res.data.data) {
          setArticle(res.data.data);
        }

        // Fetch related recent news
        const recRes = await cricketApi.getNews({ pageNumber: 1, pageSize: 4 });
        if (recRes.data.success && recRes.data.data) {
          setRecentNews(recRes.data.data.items?.filter((n) => n.slug !== slug && n.id.toString() !== slug) || []);
        }
      } catch (err) {
        console.error('Error fetching article:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchArticle();
  }, [slug]);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="w-full py-12 space-y-8 animate-pulse max-w-5xl mx-auto">
        <div className="h-8 w-40 bg-slate-800 rounded-xl"></div>
        <div className="h-12 w-3/4 bg-slate-800 rounded-xl"></div>
        <div className="h-96 w-full bg-slate-800 rounded-3xl"></div>
        <div className="space-y-4">
          <div className="h-4 w-full bg-slate-800 rounded"></div>
          <div className="h-4 w-5/6 bg-slate-800 rounded"></div>
          <div className="h-4 w-4/6 bg-slate-800 rounded"></div>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="w-full py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold text-white">Story Not Found</h2>
        <p className="text-slate-400">The requested article could not be located or has been archived.</p>
        <Link
          to="/news"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-bold transition-all"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Newsroom
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full py-6 space-y-8 animate-fadeIn">
      {/* Back Button */}
      <div>
        <Link
          to="/news"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to All Articles
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Main Editorial Content */}
        <article className="lg:col-span-8 space-y-8">
          {/* Header */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-black uppercase tracking-wider">
                {article.category}
              </span>
              <span className="text-slate-400 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                {new Date(article.publishedDate).toLocaleDateString(undefined, {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </span>
              <span className="text-slate-400 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                {article.viewsCount} readers
              </span>
            </div>

            <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-tight">
              {article.title}
            </h1>

            {article.summary && (
              <p className="text-lg text-slate-300 font-medium leading-relaxed border-l-4 border-indigo-500 pl-4 italic">
                {article.summary}
              </p>
            )}

            {/* Author & Action Bar */}
            <div className="flex items-center justify-between py-4 border-y border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-bold">
                  {article.author ? article.author[0] : 'C'}
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{article.author || 'Cricket Heroes Desk'}</div>
                  <div className="text-xs text-slate-400">Senior Cricket Analyst</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleShare}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 text-xs font-bold transition-all flex items-center gap-2"
                >
                  {copied ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Share'}
                </button>
              </div>
            </div>
          </div>

          {/* Featured Image */}
          {article.featuredImage && (
            <div className="relative rounded-3xl overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl max-h-[480px]">
              <img
                src={article.featuredImage}
                alt={article.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Body Prose */}
          <div className="prose prose-invert max-w-none text-slate-300 leading-relaxed space-y-6 text-base md:text-lg">
            {article.content.split('\n\n').map((paragraph, index) => (
              <p key={index} className="whitespace-pre-line">
                {paragraph}
              </p>
            ))}
          </div>

          {/* Tags / Footer */}
          <div className="pt-8 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tags:</span>
              <span className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 font-medium">#CricketHeroes</span>
              <span className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 font-medium">#{article.category.replace(/\s+/g, '')}</span>
              <span className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 font-medium">#LiveAnalysis</span>
            </div>

            <button
              onClick={handleShare}
              className="inline-flex items-center gap-2 text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" /> Share this report
            </button>
          </div>
        </article>

        {/* Sidebar */}
        <aside className="lg:col-span-4 space-y-8">
          {/* Related Stories */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xl">
            <div className="flex items-center gap-2 text-white font-bold text-base">
              <TrendingUp className="w-4 h-4 text-indigo-400" />
              <span>Trending Cricket News</span>
            </div>

            <div className="space-y-4">
              {recentNews.map((item) => (
                <Link
                  key={item.id}
                  to={`/news/${item.slug || item.id}`}
                  className="group block p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 hover:border-indigo-500/40 transition-all space-y-2"
                >
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-400">
                    {item.category}
                  </span>
                  <h4 className="text-xs font-bold text-white group-hover:text-indigo-400 transition-colors line-clamp-2 leading-snug">
                    {item.title}
                  </h4>
                  <div className="flex items-center gap-2 text-[10px] text-slate-500">
                    <span>{new Date(item.publishedDate).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>{item.viewsCount} views</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Mini CTA: Hero Score Promo */}
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-emerald-950/60 to-slate-900 border border-emerald-500/30 p-6 space-y-4 shadow-xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-black uppercase tracking-wider">
              <Sparkles className="w-3 h-3" /> Live Algorithm
            </div>
            <h4 className="text-base font-black text-white">Compare Player Hero Scores</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Explore dynamic metric breakdown, form ratings, and historical performance index for modern legends.
            </p>
            <Link
              to="/heroes"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-all shadow-md shadow-emerald-500/20"
            >
              Explore Hero Leaderboard
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
