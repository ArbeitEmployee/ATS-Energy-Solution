import { AboutContent, LeadershipMember } from '@/types';

/**
 * Returns dynamic leadership members while preserving legacy CEO and MD fields
 * so existing database records are never lost.
 */
export function normalizeLeadershipMembers(
  about: Partial<AboutContent> | null | undefined,
  fallback: AboutContent
): LeadershipMember[] {
  if (Array.isArray(about?.leadershipMembers) && about.leadershipMembers.length > 0) {
    return about.leadershipMembers;
  }

  const members: LeadershipMember[] = [];

  const ceoName = (about?.ceoName ?? fallback.ceoName ?? '').trim();
  const ceoTitle = (about?.ceoTitle ?? fallback.ceoTitle ?? '').trim();
  const ceoImage = about?.ceoImage ?? fallback.ceoImage ?? '';
  const ceoMessage = (about?.ceoMessage ?? fallback.ceoMessage ?? '').trim();

  if (ceoName || ceoMessage || ceoImage) {
    members.push({
      id: 'leader_ceo',
      name: ceoName || 'Chief Executive Officer',
      title: ceoTitle || 'Chief Executive Officer (CEO)',
      image: ceoImage,
      message: ceoMessage,
    });
  }

  const mdName = (about?.mdName ?? fallback.mdName ?? '').trim();
  const mdTitle = (about?.mdTitle ?? fallback.mdTitle ?? '').trim();
  const mdImage = about?.mdImage ?? fallback.mdImage ?? '';
  const mdMessage = (about?.mdMessage ?? fallback.mdMessage ?? '').trim();

  if (mdName || mdMessage || mdImage) {
    members.push({
      id: 'leader_md',
      name: mdName || 'Managing Director',
      title: mdTitle || 'Managing Director (MD)',
      image: mdImage,
      message: mdMessage,
    });
  }

  return members;
}
