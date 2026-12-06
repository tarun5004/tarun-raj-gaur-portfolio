import { Binary, MongoClient } from 'mongodb';
import { randomUUID } from 'node:crypto';

export type Cover = { data: Binary; mime: string; alt: string };
export type CommunityPost = {
  slug: string;
  title: string;
  summary: string;
  body: string;
  status: 'draft' | 'published';
  createdAt: Date;
  publishedAt: Date | null;
  cover?: Cover;
  authorId?: string;
  kind?: 'article' | 'suggestion';
};

const connection = globalThis as typeof globalThis & { communityMongo?: Promise<MongoClient> };

export async function communityDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;

  connection.communityMongo ??= new MongoClient(uri, {
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 5000,
  }).connect().catch(error => {
    delete connection.communityMongo;
    throw error;
  });

  return (await connection.communityMongo).db(process.env.MONGODB_DB || 'field_notes');
}

export async function communityPosts() {
  return (await communityDatabase())?.collection<CommunityPost>('community_posts') ?? null;
}

export async function publicPosts() {
  const posts = await communityPosts();
  return posts?.find({ status: 'published' })
    .project<Omit<CommunityPost, 'body' | 'cover'> & { cover?: { alt: string } }>({ body: 0, 'cover.data': 0 })
    .sort({ publishedAt: -1 }).limit(100).toArray() ?? [];
}

export async function publicPost(slug: string) {
  const posts = await communityPosts();
  return posts?.findOne<Omit<CommunityPost, 'cover'> & { cover?: { alt: string } }>(
    { slug, status: 'published' }, { projection: { 'cover.data': 0 } },
  ) ?? null;
}

export function newPostSlug(title: string) {
  const name = title.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || 'post';
  return `${name}-${randomUUID()}`;
}
