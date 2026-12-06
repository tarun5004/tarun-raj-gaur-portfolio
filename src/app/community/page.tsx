import Link from 'next/link';
import { publicPosts } from '@/lib/community/posts';
import { originalAuthor, publicAuthors } from '@/lib/community/profiles';
import Author from './Author';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Community | Tarun Raj Gaur', description: 'Read and share community articles and suggestions.' };
const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

export default async function CommunityPage() {
  const posts = await publicPosts();
  const authors = await publicAuthors(posts.map(post => post.authorId));
  return (
    <>
      <div className="community-studio-head">
        <div><h1>Community<span>.</span></h1><p className="community-intro">Read and share articles, project updates, and suggestions.</p></div>
        <Link className="community-write" href="/community/studio">Write a post</Link>
      </div>
      {posts.length ? (
        <ol className="community-feed">
          {posts.map(post => (
            <li key={post.slug} className="community-card">
              {post.cover ? (
                <Link className="community-image-link" href={`/community/${post.slug}`} aria-label={`Read ${post.title}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="community-cover" src={`/community/media/${post.slug}`} alt={post.cover.alt} loading="lazy" />
                </Link>
              ) : null}
              <div className="community-card-copy">
                <p className="community-category">{post.kind === 'suggestion' ? 'Suggestion' : 'Article'}</p>
                <h2><Link href={`/community/${post.slug}`}>{post.title}</Link></h2>
                {post.summary ? <p className="community-excerpt">{post.summary}</p> : null}
                <div className="community-card-meta">
                  <Author author={authors.get(post.authorId ?? '') ?? originalAuthor} />
                  {post.publishedAt ? <time dateTime={post.publishedAt.toISOString()}>{date.format(post.publishedAt)}</time> : null}
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : <p className="community-empty">Be the first to share an article or suggestion.</p>}
    </>
  );
}
