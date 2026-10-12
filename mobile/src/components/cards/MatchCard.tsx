import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { MapPin, Calendar, Activity } from 'lucide-react-native';
import { Match } from '../../types';
import { colors, spacing, typography } from '../../theme';
import { formatDate, getMatchStatusInfo } from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';

interface MatchCardProps {
  match: Match;
  onPress: (match: Match) => void;
  showVenue?: boolean;
}

export const MatchCard: React.FC<MatchCardProps> = ({
  match,
  onPress,
  showVenue = true,
}) => {
  const statusInfo = getMatchStatusInfo(match.status);

  return (
    <TouchableOpacity
      style={[
        styles.card,
        statusInfo.isLive && styles.liveCardBorder,
      ]}
      onPress={() => onPress(match)}
      activeOpacity={0.8}
    >
      {/* Top Header: Tournament / Format & Status */}
      <View style={styles.headerRow}>
        <Text style={styles.tournamentText} numberOfLines={1}>
          {match.tournamentName || match.matchType || 'Match Fixture'}
        </Text>
        <StatusBadge
          label={statusInfo.label}
          color={statusInfo.color}
          bg={statusInfo.bg}
          dot={statusInfo.isLive}
          size="sm"
        />
      </View>

      {/* Main Teams & Score Section */}
      <View style={styles.teamsContainer}>
        {/* Team 1 */}
        <View style={styles.teamRow}>
          <View style={styles.teamInfo}>
            {match.team1Logo ? (
              <Image source={{ uri: match.team1Logo }} style={styles.teamLogo} />
            ) : (
              <View style={styles.teamPlaceholder}>
                <Text style={styles.placeholderText}>
                  {(match.team1ShortName || match.team1Name || 'T1').substring(0, 2)}
                </Text>
              </View>
            )}
            <Text style={styles.teamName} numberOfLines={1}>
              {match.team1Name}
            </Text>
          </View>
          <Text style={styles.scoreText}>
            {match.team1ScoreSummary || '—'}
          </Text>
        </View>

        {/* Team 2 */}
        <View style={styles.teamRow}>
          <View style={styles.teamInfo}>
            {match.team2Logo ? (
              <Image source={{ uri: match.team2Logo }} style={styles.teamLogo} />
            ) : (
              <View style={styles.teamPlaceholder}>
                <Text style={styles.placeholderText}>
                  {(match.team2ShortName || match.team2Name || 'T2').substring(0, 2)}
                </Text>
              </View>
            )}
            <Text style={styles.teamName} numberOfLines={1}>
              {match.team2Name}
            </Text>
          </View>
          <Text style={styles.scoreText}>
            {match.team2ScoreSummary || '—'}
          </Text>
        </View>
      </View>

      {/* Live Commentary / Result Summary */}
      {match.resultSummary || match.liveMatchStatusText ? (
        <View style={styles.resultContainer}>
          <Text style={styles.resultText} numberOfLines={1}>
            {match.resultSummary || match.liveMatchStatusText}
          </Text>
        </View>
      ) : null}

      {/* Footer Info: Venue & Date */}
      {showVenue && (
        <View style={styles.footerRow}>
          <View style={styles.footerItem}>
            <MapPin size={13} color={colors.textMuted} />
            <Text style={styles.footerText} numberOfLines={1}>
              {match.venue || 'Cricket Stadium'}
            </Text>
          </View>
          <View style={styles.footerItem}>
            <Calendar size={13} color={colors.textMuted} />
            <Text style={styles.footerText}>
              {formatDate(match.matchDate)}
            </Text>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceCard,
    borderRadius: spacing.borderRadius.lg,
    padding: spacing.cardPadding,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  liveCardBorder: {
    borderColor: 'rgba(239, 68, 68, 0.4)',
    backgroundColor: '#161F2B',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  tournamentText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
    flex: 1,
    marginRight: spacing.sm,
  },
  teamsContainer: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  teamRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  teamInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.md,
  },
  teamLogo: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: spacing.sm,
    backgroundColor: colors.surfaceElevated,
  },
  teamPlaceholder: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  placeholderText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  teamName: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    flex: 1,
  },
  scoreText: {
    ...typography.h4,
    color: colors.text,
    fontWeight: '700',
  },
  resultContainer: {
    backgroundColor: colors.surfaceElevated,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: spacing.borderRadius.sm,
    marginBottom: spacing.sm,
  },
  resultText: {
    ...typography.caption,
    color: colors.gold,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
    marginTop: 2,
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  footerText: {
    ...typography.bodySmall,
    color: colors.textMuted,
    fontSize: 11.5,
  },
});
