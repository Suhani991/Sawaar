import type { IUserRepository } from '@interfaces/user-repository.interface';

const MENTION_PATTERN = /@([a-z0-9_]{3,30})/gi;
const MAX_MENTIONS = 20;

/** Extracts unique, lowercased @usernames from free text — capped defensively. */
export function parseMentionedUsernames(text: string): string[] {
  const matches = text.matchAll(MENTION_PATTERN);
  const usernames = new Set<string>();
  for (const match of matches) {
    usernames.add(match[1].toLowerCase());
    if (usernames.size >= MAX_MENTIONS) {
      break;
    }
  }
  return [...usernames];
}

/**
 * Resolves @mentions in text to real user ids, silently dropping unknown
 * usernames (a typo shouldn't fail the whole post/comment). Shared by
 * PostService and InteractionService (comments) so mention parsing never
 * drifts between the two places that need it.
 */
export async function resolveMentions(
  text: string,
  userRepo: IUserRepository,
): Promise<string[]> {
  const usernames = parseMentionedUsernames(text);
  if (usernames.length === 0) {
    return [];
  }
  const users = await Promise.all(usernames.map((username) => userRepo.findByUsername(username)));
  return users.filter((user): user is NonNullable<typeof user> => user !== null).map((user) => user.id as string);
}
