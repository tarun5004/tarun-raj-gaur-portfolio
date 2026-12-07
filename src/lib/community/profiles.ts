import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { communityDatabase } from './database';
import type { Cover } from './posts';

export type PublicAuthor = { id?: string; name: string; photo?: { alt: string } | null };
type Profile = PublicAuthor & { id: string };
export const originalAuthor: PublicAuthor = { name: 'Tarun Raj Gaur' };
const cookieName = 'portfolio_community_profile';

function hash(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export async function currentProfile() {
  const token = cookies().get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const sql = await communityDatabase();
  if (!sql) return null;
  const [profile] = await sql<Profile[]>`
    select id, name, case when photo_alt is not null then jsonb_build_object('alt', photo_alt) end as photo
    from portfolio_community.profiles where token_hash = ${hash(token)}
  `;
  return profile ?? null;
}

export async function saveProfile(name: string, photo?: Cover, removePhoto = false) {
  const sql = await communityDatabase();
  if (!sql) return false;
  const current = await currentProfile();
  if (current) {
    const images = photo
      ? sql`, photo_data = ${photo.data}, photo_mime = ${photo.mime}, photo_alt = ${photo.alt}`
      : removePhoto ? sql`, photo_data = null, photo_mime = null, photo_alt = null` : sql``;
    await sql`update portfolio_community.profiles set name = ${name} ${images} where id = ${current.id}`;
  } else {
    const token = randomBytes(32).toString('hex');
    await sql`
      insert into portfolio_community.profiles (id, name, token_hash, photo_data, photo_mime, photo_alt)
      values (${randomUUID()}, ${name}, ${hash(token)}, ${photo?.data ?? null}, ${photo?.mime ?? null}, ${photo?.alt ?? null})
    `;
    cookies().set(cookieName, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/community',
      maxAge: 365 * 24 * 60 * 60,
    });
  }
  return true;
}

export async function publicAuthors(ids: (string | undefined)[]) {
  const unique = Array.from(new Set(ids.filter((id): id is string => Boolean(id))));
  if (!unique.length) return new Map<string, PublicAuthor>();
  const sql = await communityDatabase();
  const entries = sql ? await sql<Profile[]>`
    select id, name, case when photo_alt is not null then jsonb_build_object('alt', photo_alt) end as photo
    from portfolio_community.profiles where id = any(${unique}::text[])
  ` : [];
  return new Map(entries.map(profile => [profile.id, profile]));
}

export async function profilePhoto(id: string) {
  const sql = await communityDatabase();
  if (!sql) return null;
  const [photo] = await sql<{ data: Buffer; mime: string }[]>`
    select photo_data as data, photo_mime as mime from portfolio_community.profiles
    where id = ${id} and photo_data is not null
  `;
  return photo ?? null;
}
