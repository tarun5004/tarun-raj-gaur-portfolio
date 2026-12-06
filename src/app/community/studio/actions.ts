'use server';

import { Binary } from 'mongodb';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { communityPosts, newPostSlug } from '@/lib/community/posts';
import type { CommunityPost } from '@/lib/community/posts';
import { currentProfile, saveProfile } from '@/lib/community/profiles';

const studio = '/community/studio';

function field(form: FormData, name: string, max: number) {
  const input = form.get(name);
  if (typeof input !== 'string') return '';
  const value = input.trim();
  if (value.length > max) throw new Error('Field too long');
  return value;
}

async function readImage(form: FormData, name: string, maxBytes: number, alt: string) {
  const file = form.get(name);
  if (!(file instanceof Blob) || file.size === 0) return undefined;
  if (file.size > maxBytes) throw new Error('Image too large');
  const buffer = Buffer.from(await file.arrayBuffer());
  const mime = buffer.subarray(0, 3).equals(Buffer.from([255, 216, 255])) ? 'image/jpeg'
    : buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'image/png'
    : buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP' ? 'image/webp' : null;
  if (!mime) throw new Error('Unsupported image');
  if (!alt) throw new Error('Image description required');
  return { data: new Binary(buffer), mime, alt };
}

export async function saveCommunityProfile(form: FormData) {
  let name: string;
  let photo: CommunityPost['cover'];
  try {
    name = field(form, 'name', 60);
    if (!name) throw new Error('Name required');
    photo = await readImage(form, 'photo', 1024 * 1024, `Photo of ${name}`);
  } catch {
    redirect(studio + '?profile=1&message=profile-invalid');
  }
  if (!await saveProfile(name, photo, form.get('removePhoto') === 'on')) redirect(studio + '?message=unavailable');
  revalidatePath('/community', 'layout');
  redirect(studio);
}

export async function saveCommunityPost(form: FormData) {
  const profile = await currentProfile();
  if (!profile) redirect(studio + '?message=profile');
  const slug = field(form, 'slug', 120);
  const editor = slug ? `${studio}?edit=${encodeURIComponent(slug)}&` : studio + '?';
  let values: Pick<CommunityPost, 'title' | 'summary' | 'body' | 'status' | 'kind'>;
  let cover: CommunityPost['cover'];
  try {
    values = {
      title: field(form, 'title', 120),
      summary: field(form, 'summary', 300),
      body: field(form, 'body', 30000),
      kind: form.get('kind') === 'suggestion' ? 'suggestion' : 'article',
      status: form.get('intent') === 'publish' ? 'published' : 'draft',
    };
    if (!values.title || !values.body) throw new Error('Title and body required');
    cover = await readImage(form, 'cover', 2 * 1024 * 1024, field(form, 'alt', 180));
  } catch {
    redirect(editor + 'message=invalid');
  }

  const posts = await communityPosts();
  if (!posts) redirect(editor + 'message=unavailable');
  const now = new Date();
  if (!slug) {
    const post: CommunityPost = { ...values, authorId: profile.id, slug: newPostSlug(values.title), createdAt: now, publishedAt: values.status === 'published' ? now : null };
    if (cover) post.cover = cover;
    await posts.insertOne(post);
  } else {
    const current = await posts.findOne({ slug, authorId: profile.id }, { projection: { publishedAt: 1 } });
    if (!current) redirect(studio);
    const unset = !cover && form.get('removeCover') === 'on' ? { cover: '' as const } : null;
    await posts.updateOne({ slug, authorId: profile.id }, {
      $set: { ...values, ...(cover ? { cover } : {}), publishedAt: values.status === 'published' ? current.publishedAt ?? now : null },
      ...(unset ? { $unset: unset } : {}),
    });
  }
  revalidatePath('/community', 'layout');
  redirect(studio + (values.status === 'published' ? '?message=published' : '?message=draft'));
}

export async function removeCommunityPost(form: FormData) {
  const profile = await currentProfile();
  if (!profile) redirect(studio + '?message=profile');
  const slug = field(form, 'slug', 120);
  const posts = await communityPosts();
  if (slug && posts && form.get('confirm') === 'on') {
    await posts.deleteOne({ slug, authorId: profile.id });
    revalidatePath('/community', 'layout');
  }
  redirect(studio);
}
