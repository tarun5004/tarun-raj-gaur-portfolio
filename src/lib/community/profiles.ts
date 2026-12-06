import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { communityDatabase } from './posts';
import type { Cover } from './posts';

export type CommunityProfile = {
  id: string;
  name: string;
  tokenHash: string;
  photo?: Cover;
};

export type PublicAuthor = { id?: string; name: string; photo?: { alt: string } };
export const originalAuthor: PublicAuthor = { name: 'Tarun Raj Gaur' };
const cookieName = 'portfolio_community_profile';

function hash(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export async function communityProfiles() {
  return (await communityDatabase())?.collection<CommunityProfile>('community_profiles') ?? null;
}

export async function currentProfile() {
  const token = cookies().get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const profiles = await communityProfiles();
  return profiles?.findOne<PublicAuthor & { id: string }>(
    { tokenHash: hash(token) }, { projection: { _id: 0, id: 1, name: 1, 'photo.alt': 1 } },
  ) ?? null;
}

export async function saveProfile(name: string, photo?: Cover, removePhoto = false) {
  const profiles = await communityProfiles();
  if (!profiles) return false;
  const current = await currentProfile();
  if (current) {
    await profiles.updateOne({ id: current.id }, {
      $set: { name, ...(photo ? { photo } : {}) },
      ...(!photo && removePhoto ? { $unset: { photo: '' as const } } : {}),
    });
  } else {
    const token = randomBytes(32).toString('hex');
    await profiles.insertOne({ id: randomUUID(), name, tokenHash: hash(token), ...(photo ? { photo } : {}) });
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
  const profiles = await communityProfiles();
  const entries = await profiles?.find({ id: { $in: unique } })
    .project<PublicAuthor & { id: string }>({ _id: 0, id: 1, name: 1, 'photo.alt': 1 }).toArray() ?? [];
  return new Map(entries.map(profile => [profile.id, profile]));
}
