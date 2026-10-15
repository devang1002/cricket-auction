import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Newspaper } from '../../components/common/Icons';
import { AppStackParamList } from '../../navigation/types';
import { colors, spacing, typography } from '../../theme';
import { cricketApi } from '../../api/client';
import { News } from '../../types';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { AppHeader } from '../../components/common/AppHeader';
import { SearchBar } from '../../components/common/SearchBar';
import { NewsCard } from '../../components/cards/NewsCard';
import { LoadingView } from '../../components/feedback/LoadingView';
import { EmptyState } from '../../components/feedback/EmptyState';

type NavProp = NativeStackNavigationProp<AppStackParamList>;

const CATEGORIES = ['All', 'Match Report', 'Editorial', 'Tournament', 'Analysis'];

export const NewsListScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();

  const [newsList, setNewsList] = useState<News[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const fetchNews = useCallback(async () => {
    try {
      setLoading(true);
      const catParam = selectedCategory === 'All' ? undefined : selectedCategory;
      const res = await cricketApi.getNews({
        search: search.trim() || undefined,
        category: catParam,
        pageSize: 30,
      });

      if (res.data.success && res.data.data) {
        setNewsList(res.data.data.items || []);
      }
    } catch (err) {
      console.warn('Failed to fetch news:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, selectedCategory]);

  useEffect(() => {
    fetchNews();
  }, [fetchNews]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchNews();
  };

  return (
    <ScreenContainer scrollable={false} padding={0}>
      <AppHeader title="Cricket Newsroom" subtitle="Editorial & Match Reports" />

      <View style={styles.filtersHeader}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search cricket news & articles..."
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryTabs}
        >
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.catTab,
                selectedCategory === cat && styles.activeCatTab,
              ]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text
                style={[
                  styles.catTabText,
                  selectedCategory === cat && styles.activeCatTabText,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading && !refreshing ? (
        <LoadingView message="Loading cricket editorial articles..." />
      ) : (
        <FlatList
          data={newsList}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              title="No Articles Found"
              description="No articles found matching your category filter or search query."
              icon={<Newspaper size={48} color={colors.textMuted} />}
            />
          }
          renderItem={({ item }) => (
            <NewsCard
              news={item}
              onPress={(n) => navigation.navigate('NewsDetail', { slug: n.slug, news: n })}
            />
          )}
        />
      )}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  filtersHeader: {
    paddingHorizontal: spacing.screenPadding,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.sm,
  },
  categoryTabs: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  catTab: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: spacing.borderRadius.full,
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.border,
  },
  activeCatTab: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catTabText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  activeCatTabText: {
    color: colors.white,
  },
  listContent: {
    padding: spacing.screenPadding,
    paddingBottom: spacing.xxxl,
  },
});
