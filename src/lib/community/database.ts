import postgres from 'postgres';
import { supabaseCa } from './supabase-ca';

type Connection = ReturnType<typeof postgres>;
const runtime = globalThis as typeof globalThis & { communityPostgres?: Promise<Connection> };

export async function communityDatabase() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;

  if (!runtime.communityPostgres) {
    const hostname = new URL(url).hostname;
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(hostname);
    const supabase = hostname.endsWith('.pooler.supabase.com')
      || (hostname.startsWith('db.') && hostname.endsWith('.supabase.co'));
    const ssl = local ? false : supabase ? { ca: supabaseCa, rejectUnauthorized: true } : 'verify-full';
    const sql = postgres(url, {
      prepare: false,
      max: 3,
      connect_timeout: 7,
      idle_timeout: 20,
      ssl,
    });
    runtime.communityPostgres = sql.begin(async tx => {
      await tx`select pg_advisory_xact_lock(194592036)`;
      await tx`create schema if not exists portfolio_community`;
      await tx`
        create table if not exists portfolio_community.profiles (
          id text primary key, name text not null, token_hash text not null unique,
          photo_data bytea, photo_mime text, photo_alt text
        )
      `;
      await tx`
        create table if not exists portfolio_community.posts (
          slug text primary key, author_id text not null references portfolio_community.profiles(id),
          title text not null, summary text not null, body text not null,
          status text not null check (status in ('draft', 'published')),
          kind text not null check (kind in ('article', 'suggestion')),
          created_at timestamptz not null default now(), published_at timestamptz,
          cover_data bytea, cover_mime text, cover_alt text
        )
      `;
      await tx`create index if not exists community_posts_feed on portfolio_community.posts (published_at desc) where status = 'published'`;
      await tx`create index if not exists community_posts_author on portfolio_community.posts (author_id, created_at desc)`;
    }).then(() => sql).catch(async error => {
      delete runtime.communityPostgres;
      await sql.end({ timeout: 1 });
      throw error;
    });
  }

  return runtime.communityPostgres;
}
