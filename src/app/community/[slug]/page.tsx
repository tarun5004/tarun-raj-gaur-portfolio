import { cache } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { publicPost } from '@/lib/community/posts';
import { originalAuthor, publicAuthors } from '@/lib/community/profiles';
import Author from '../Author';

export const dynamic = 'force-dynamic';
const getPost = cache(publicPost);
const date = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' });
type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props) {
  const post = await getPost(params.slug);
  if (!post) return {};
  const description = post.summary || post.body.slice(0, 160);
  const base = process.env.COMMUNITY_SITE_URL || 'https://tarun-raj-gaur-portfolio.vercel.app';
  const url = new URL(`/community/${post.slug}`, base);
  return {
    title: `${post.title} | Tarun Raj Gaur`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      title: post.title,
      description,
      url,
      ...(post.cover ? { images: [{ url: new URL(`/community/media/${post.slug}`, base), alt: post.cover.alt }] } : {}),
    },
  };
}

export default async function CommunityArticle({ params }: Props) {
  const post = await getPost(params.slug);
  if (!post) notFound();
  const authors = await publicAuthors([post.authorId]);
  const author = authors.get(post.authorId ?? '') ?? originalAuthor;
  return (
    <article className="community-article">
      <Link className="community-link" href="/community">← All posts</Link>
      <h1>{post.title}</h1>
      <div className="community-card-meta community-byline"><Author author={author} />{post.publishedAt ? <time dateTime={post.publishedAt.toISOString()}>{date.format(post.publishedAt)}</time> : null}</div>
      {post.summary ? <p className="community-intro">{post.summary}</p> : null}
      {post.cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="community-cover" src={`/community/media/${post.slug}`} alt={post.cover.alt} />
      ) : null}
      <div className="community-prose">{post.body.split(/\r?\n(?:\s*\r?\n)+/).map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}</div>
    </article>
  );
}
