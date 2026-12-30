// What one feedback issue looks like to the person who sent it: where it stands, and the
// developer's answers.
//
// The issue is the only record. A comment that starts with "/reply" is an answer; every
// other comment is a private note and never leaves GitHub. What the person writes back is
// filed by the GitHub App under WROTE_BACK, inside a code fence, so it can't pass for an
// answer.

export type Status = 'sent' | 'replied' | 'done';

export interface Answer {
  id: number;
  /** When it was written, as GitHub gives it (ISO 8601, UTC). */
  at: string;
  text: string;
}

export interface Conversation {
  status: Status;
  answers: Answer[];
}

/** The parts of a GitHub issue comment this reads. */
export interface Comment {
  id: number;
  body?: string | null;
  created_at: string;
  user: { type: string } | null;
}

const WROTE_BACK = '**They wrote back:**';

/** The answer in a comment, or null when it's a private note. */
function answerText(comment: Comment): string | null {
  if (comment.user?.type !== 'User') return null;
  const match = /^\s*\/reply(?:\s+|$)([\s\S]*)$/i.exec(comment.body ?? '');
  return match?.[1].replace(/\r\n?/g, '\n').trim() || null;
}

/** The conversation in an issue's comments, oldest first. */
export function conversation(closed: boolean, comments: Comment[]): Conversation {
  const answers: Answer[] = [];
  let answeredLast = false;
  for (const comment of comments) {
    const text = answerText(comment);
    if (text !== null) {
      answers.push({ id: comment.id, at: comment.created_at, text });
      answeredLast = true;
    } else if (comment.user?.type === 'Bot' && comment.body?.startsWith(WROTE_BACK)) {
      answeredLast = false;
    }
  }
  return { status: closed ? 'done' : answeredLast ? 'replied' : 'sent', answers };
}

/** The comment that files what the person wrote back. */
export function wroteBack(message: string): string {
  return `${WROTE_BACK}\n\n${fenced(message)}`;
}

/**
 * `text` in a fence longer than any run of tildes in it, so nothing in it can close the
 * block: links, images and @mentions inside show as plain text.
 */
export function fenced(text: string): string {
  const longest = Math.max(0, ...(text.match(/~+/g) ?? []).map((run) => run.length));
  const fence = '~'.repeat(Math.max(3, longest + 1));
  return `${fence}text\n${text}\n${fence}`;
}
