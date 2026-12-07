import { randomUUID } from 'node:crypto';
import { communityDatabase } from './database';

export type Cover = { data: Buffer; mime: string; alt: string };
export type PostInput = {
  title: string;
  summary: string;
  body: string;
  status: 'draft' | 'published';
  kind: 'article' | 'suggestion';
};
type Entry = Omit<PostInput, 'body'> & {
  slug: string;
  authorId: string;
  publishedAt: Date | null;
  cover: { alt: string } | null;
};
type Article = Entry & { body: string };

export async function publicPosts() {
  const sql = await communityDatabase();
  return sql ? sql<Entry[]>`
    select slug, author_id as "authorId", title, summary, status, kind, published_at as "publishedAt",
      case when cover_alt is not null then jsonb_build_object('alt', cover_alt) end as cover
    from portfolio_community.posts where status = 'published' order by published_at desc limit 100
  ` : [];
}

export async function publicPost(slug: string) {
  const sql = await communityDatabase();
  if (!sql) return null;
  const [post] = await sql<Article[]>`
    select slug, author_id as "authorId", title, summary, body, status, kind, published_at as "publishedAt",
      case when cover_alt is not null then jsonb_build_object('alt', cover_alt) end as cover
    from portfolio_community.posts where slug = ${slug} and status = 'published'
  `;
  return post ?? null;
}

export async function postCover(slug: string) {
  const sql = await communityDatabase();
  if (!sql) return null;
  const [cover] = await sql<{ data: Buffer; mime: string }[]>`
    select cover_data as data, cover_mime as mime from portfolio_community.posts
    where slug = ${slug} and status = 'published' and cover_data is not null
  `;
  return cover ?? null;
}

export async function authorPosts(authorId: string) {
  const sql = await communityDatabase();
  return sql ? sql<Pick<Entry, 'slug' | 'title' | 'status'>[]>`
    select slug, title, status from portfolio_community.posts
    where author_id = ${authorId} order by created_at desc
  ` : [];
}

export async function authorPost(authorId: string, slug: string) {
  const sql = await communityDatabase();
  if (!sql) return null;
  const [post] = await sql<Article[]>`
    select slug, author_id as "authorId", title, summary, body, status, kind, published_at as "publishedAt",
      case when cover_alt is not null then jsonb_build_object('alt', cover_alt) end as cover
    from portfolio_community.posts where slug = ${slug} and author_id = ${authorId}
  `;
  return post ?? null;
}

export async function insertPost(authorId: string, post: PostInput, cover?: Cover) {
  const sql = await communityDatabase();
  if (!sql) return false;
  const name = post.title.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || 'post';
  const slug = `${name}-${randomUUID()}`;
  await sql`
    insert into portfolio_community.posts
      (slug, author_id, title, summary, body, kind, status, published_at, cover_data, cover_mime, cover_alt)
    values (${slug}, ${authorId}, ${post.title}, ${post.summary}, ${post.body}, ${post.kind}, ${post.status},
      ${post.status === 'published' ? new Date() : null}, ${cover?.data ?? null}, ${cover?.mime ?? null}, ${cover?.alt ?? null})
  `;
  return true;
}

export async function updatePost(authorId: string, slug: string, post: PostInput, cover?: Cover, remove = false) {
  const sql = await communityDatabase();
  if (!sql) return false;
  const images = cover
    ? sql`cover_data = ${cover.data}, cover_mime = ${cover.mime}, cover_alt = ${cover.alt},`
    : remove ? sql`cover_data = null, cover_mime = null, cover_alt = null,` : sql``;
  const result = await sql`
    update portfolio_community.posts set
      title = ${post.title}, summary = ${post.summary}, body = ${post.body}, kind = ${post.kind},
      ${images}
      status = ${post.status},
      published_at = case when ${post.status} = 'published' then coalesce(published_at, now()) else null end
    where slug = ${slug} and author_id = ${authorId}
  `;
  return result.count === 1;
}

export async function deletePost(authorId: string, slug: string) {
  const sql = await communityDatabase();
  if (sql) await sql`delete from portfolio_community.posts where slug = ${slug} and author_id = ${authorId}`;
}
