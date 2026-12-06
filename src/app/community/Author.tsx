import type { PublicAuthor } from '@/lib/community/profiles';

export default function Author({ author }: { author: PublicAuthor }) {
  const initial = Array.from(author.name.trim())[0]?.toLocaleUpperCase() || '?';
  return (
    <span className="community-author">
      {author.id && author.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="community-avatar" src={`/community/profile-photo/${author.id}`} alt="" loading="lazy" />
      ) : <span className="community-avatar community-initial" aria-hidden="true">{initial}</span>}
      <strong>{author.name}</strong>
    </span>
  );
}
