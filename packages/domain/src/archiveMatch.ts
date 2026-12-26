/**
 * How firmly a person is matched to an archive record. The status travels as
 * a short mark in the name suffix: it needs no schema change, survives a
 * GEDCOM round trip and stays readable in other programs. The app never shows
 * the mark as part of the name.
 *
 * The first three describe a person the family knows of; the grade is about
 * the record, not about the person. The `only*` ones were found in archives
 * alone, so the kinship itself has that grade.
 */
export const ARCHIVE_MATCHES = [
  'reliable',
  'probable',
  'doubtful',
  'onlyReliable',
  'onlyProbable',
  'onlyUnproven',
] as const;

export type ArchiveMatch = (typeof ARCHIVE_MATCHES)[number];

export const ARCHIVE_MATCH_MARKS: Record<ArchiveMatch, string> = {
  reliable: '✓',
  probable: '~',
  doubtful: '?',
  onlyReliable: '*✓',
  onlyProbable: '*~',
  onlyUnproven: '*?',
};

/** The status a name suffix stands for, or undefined for an ordinary suffix. */
export function archiveMatchOf(nameSuffix: string | undefined): ArchiveMatch | undefined {
  const mark = nameSuffix?.trim();
  return ARCHIVE_MATCHES.find((match) => ARCHIVE_MATCH_MARKS[match] === mark);
}
