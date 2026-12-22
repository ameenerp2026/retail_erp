const MAX_NAME_LENGTH = 150;

/**
 * Name given to a soft-deleted record. Names are unique in the database, so
 * without this a deleted record would block a new one with the same name.
 */
export const archivedName = (name: string, id: number): string => {
  const suffix = ` [deleted ${id}]`;
  return name.slice(0, MAX_NAME_LENGTH - suffix.length) + suffix;
};
