import type { ArchiveMatch } from '@doru/domain';
import type { MessageKey } from '@doru/platform';

export const ARCHIVE_MATCH_LABELS: Record<ArchiveMatch, MessageKey> = {
  reliable: 'features.tree.archiveMatch.reliable',
  probable: 'features.tree.archiveMatch.probable',
  doubtful: 'features.tree.archiveMatch.doubtful',
  onlyReliable: 'features.tree.archiveMatch.onlyReliable',
  onlyProbable: 'features.tree.archiveMatch.onlyProbable',
  onlyUnproven: 'features.tree.archiveMatch.onlyUnproven',
};
