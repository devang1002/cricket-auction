import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Calendar, User as UserIcon, Eye } from 'lucide-react-native';
import { News } from '../../types';
import { colors, spacing, typography } from '../../theme';
import { formatDate } from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';

interface NewsCardProps {
  news: News;
  onPress: (news: News) => void;
  horizontal?: boolean;
}

export const NewsCard: React.FC<NewsCardProps> = ({
  news,
  onPress,
  horizontal = false,
}) => {
  return (
    <TouchableOpacity
      style={[styles.card, horizontal && styles.horizontalCard]}
      onPress={() => onPress(news)}
      activeOpacity={0.8}
    >
      {news.featuredImage ? (
        <Image
          source={{ uri: news.featuredImage }}
          style={[styles.image, horizontal && styles.horizontalImage]}
        />
      ) : (
        <View style={[styles.imagePlaceholder, horizontal && styles.horizontalImage]}>
          <Text style={styles.placeholderText}>Cricket Heroes News</Text>
        </View>
      )}

      <View style={styles.content}>
        <View style={styles.topRow}>
          <StatusBadge
            label={news.category || 'Editorial'}
            color={colors.primary}
            bg={colors.primarySubtle}
            size="sm"
          />
          <View style={styles.metaItem}>
            <Eye size={12} color={colors.textMuted} />
            <Text style={styles.metaText}>{news.viewsCount || 0}</Text>
          </View>
        </View>

        <Text style={styles.title} numberOfLines={2}>
          {news.title}
        </Text>

        {news.summary ? (
          <Text style={styles.summary} numberOfLines={2}>
            {news.summary}
          </Text>
        ) : null}

        <View style={styles.footerRow}>
          <View style={styles.metaItem}>
            <UserIcon size={12} color={colors.textMuted} />
            <Text style={styles.metaText} numberOfLines={1}>
              {news.author || 'Editorial Desk'}
            </Text>
          </View>
          <View style={styles.metaItem}>
            <Calendar size={12} color={colors.textMuted} />
            <Text style={styles.metaText}>{formatDate(news.publishedDate)}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceCard,
    borderRadius: spacing.borderRadius.lg,
    overflow: 'hidden',
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 2,
  },
  horizontalCard: {
    width: 260,
    marginRight: spacing.md,
    marginBottom: 0,
  },
  image: {
    width: '100%',
    height: 140,
    backgroundColor: colors.surfaceElevated,
  },
  horizontalImage: {
    height: 120,
  },
  imagePlaceholder: {
    width: '100%',
    height: 140,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  content: {
    padding: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.h4,
    color: colors.text,
    marginVertical: 4,
  },
  summary: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.xs,
    marginTop: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 10.5,
  },
});
