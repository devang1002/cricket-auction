import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  RefreshControl,
  Share,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Calendar, User as UserIcon, Eye, Share2 } from '../../components/common/Icons';
import { AppStackParamList } from '../../navigation/types';
import { colors, spacing, typography } from '../../theme';
import { cricketApi } from '../../api/client';
import { News } from '../../types';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppHeader } from '../../components/common/AppHeader';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingView } from '../../components/feedback/LoadingView';
import { ErrorView } from '../../components/feedback/ErrorView';
import { formatDate } from '../../utils/formatters';

type Props = NativeStackScreenProps<AppStackParamList, 'NewsDetail'>;

export const NewsDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const slug = route.params?.slug || 'news';
  const initialNews = route.params?.news;

  const [news, setNews] = useState<News | null>(initialNews || null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNewsDetail = useCallback(async () => {
    try {
      setError(null);
      const res = await cricketApi.getNewsBySlug(slug);
      if (res.data.success && res.data.data) {
        setNews(res.data.data);
      } else {
        setError(res.data.message || 'Article not found');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch article');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [slug]);

  useEffect(() => {
    fetchNewsDetail();
  }, [fetchNewsDetail]);

  const handleShare = async () => {
    if (!news) return;
    try {
      await Share.share({
        message: `${news.title}\n\nRead more on Cricket Heroes: ${news.summary || ''}`,
      });
    } catch (err) {
      console.warn('Share failed', err);
    }
  };

  if (loading && !refreshing && !news) {
    return (
      <ScreenContainer>
        <AppHeader title="Cricket News" showBack onBack={() => navigation.goBack()} />
        <LoadingView message="Loading article..." />
      </ScreenContainer>
    );
  }

  if (error && !news) {
    return (
      <ScreenContainer>
        <AppHeader title="Cricket News" showBack onBack={() => navigation.goBack()} />
        <ErrorView message={error} onRetry={fetchNewsDetail} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scrollable={false} padding={0}>
      <AppHeader
        title="Article"
        showBack
        onBack={() => navigation.goBack()}
        rightElement={
          <TouchableOpacity
            style={styles.shareBtn}
            onPress={handleShare}
            activeOpacity={0.7}
          >
            <Share2 size={18} color={colors.text} />
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchNewsDetail();
            }}
            tintColor={colors.primary}
          />
        }
      >
        {/* Featured Image */}
        {news?.featuredImage ? (
          <Image source={{ uri: news.featuredImage }} style={styles.featuredImage} />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.placeholderText}>Cricket Heroes Newsroom</Text>
          </View>
        )}

        <View style={styles.articleBody}>
          {/* Category & Views */}
          <View style={styles.metaTopRow}>
            <StatusBadge
              label={news?.category || 'Editorial'}
              color={colors.primary}
              bg={colors.primarySubtle}
              size="sm"
            />
            <View style={styles.viewsBadge}>
              <Eye size={12} color={colors.textMuted} />
              <Text style={styles.viewsText}>{news?.viewsCount || 0} views</Text>
            </View>
          </View>

          {/* Title */}
          <Text style={styles.title}>{news?.title}</Text>

          {/* Author & Date Bar */}
          <View style={styles.authorBar}>
            <View style={styles.authorInfo}>
              <UserIcon size={14} color={colors.gold} />
              <Text style={styles.authorText}>By {news?.author || 'Editorial Desk'}</Text>
            </View>
            <View style={styles.dateInfo}>
              <Calendar size={14} color={colors.textMuted} />
              <Text style={styles.dateText}>{formatDate(news?.publishedDate)}</Text>
            </View>
          </View>

          {/* Summary Callout */}
          {news?.summary ? (
            <View style={styles.summaryCallout}>
              <Text style={styles.summaryText}>{news.summary}</Text>
            </View>
          ) : null}

          {/* Full Content */}
          <Text style={styles.contentParagraphs}>
            {news?.content || 'Full content text is being loaded.'}
          </Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  shareBtn: {
    padding: 6,
    borderRadius: spacing.borderRadius.sm,
    backgroundColor: colors.surfaceCard,
  },
  scrollContent: {
    paddingBottom: spacing.xxxl,
  },
  featuredImage: {
    width: '100%',
    height: 220,
    backgroundColor: colors.surfaceElevated,
  },
  imagePlaceholder: {
    width: '100%',
    height: 200,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    ...typography.h4,
    color: colors.textMuted,
  },
  articleBody: {
    padding: spacing.screenPadding,
  },
  metaTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  viewsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewsText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  title: {
    ...typography.h2,
    color: colors.text,
    lineHeight: 30,
    marginBottom: spacing.md,
  },
  authorBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    marginBottom: spacing.lg,
  },
  authorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  authorText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  dateInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  summaryCallout: {
    backgroundColor: colors.surfaceCard,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    padding: spacing.md,
    borderRadius: spacing.borderRadius.sm,
    marginBottom: spacing.lg,
  },
  summaryText: {
    ...typography.body,
    color: colors.text,
    fontStyle: 'italic',
    lineHeight: 22,
  },
  contentParagraphs: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 26,
  },
});
