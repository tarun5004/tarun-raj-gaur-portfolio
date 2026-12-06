import Link from 'next/link';
import { communityPosts } from '@/lib/community/posts';
import { currentProfile } from '@/lib/community/profiles';
import { removeCommunityPost, saveCommunityPost, saveCommunityProfile } from './actions';
import PhotoPicker from './PhotoPicker';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Community Studio | Tarun Raj Gaur', robots: { index: false, follow: false } };

const messages = {
  profile: 'Create a profile to write a post.',
  'profile-invalid': 'Enter a display name and choose a JPEG, PNG, or WebP photo up to 1 MB.',
  invalid: 'Check the title, body, and cover photo. Photos need a description and must be JPEG, PNG, or WebP, up to 2 MB.',
  unavailable: 'The studio database is unavailable.',
  published: 'Post published. Open its public link to share it.',
  draft: 'Draft saved.',
} as const;

export default async function Studio({ searchParams }: { searchParams: { edit?: string; message?: string; profile?: string } }) {
  const key = searchParams.message;
  const notice = key && Object.prototype.hasOwnProperty.call(messages, key) ? messages[key as keyof typeof messages] : null;

  if (!process.env.MONGODB_URI) return <><h1>Write a post<span>.</span></h1><p>Publishing setup is pending.</p></>;

  const profile = await currentProfile();
  if (!profile || searchParams.profile) return (
    <>
      <section className="studio-profile" aria-labelledby="studio-profile-title">
      <Link className="community-link studio-back" href="/community">← Community</Link>
      <header className="studio-heading">
        <h1 id="studio-profile-title">{profile ? <>Edit your <em>profile</em></> : <>Create your <em>profile</em></>}</h1>
        <p className="community-intro">Your name and photo appear beside your posts. Use this browser to manage them later.</p>
      </header>
      <form className="community-form studio-panel" action={saveCommunityProfile}>
        <label>Display name<input name="name" maxLength={60} defaultValue={profile?.name} required /></label>
        <PhotoPicker name="photo" label="Profile photo" currentSrc={profile?.photo ? `/community/profile-photo/${profile.id}` : undefined} />
        {profile?.photo ? <label className="community-check"><input type="checkbox" name="removePhoto" /> Remove current profile photo</label> : null}
        <button type="submit">{profile ? 'Save profile' : 'Create profile'}</button>
        {notice ? <p role="status">{notice}</p> : null}
      </form>
      </section>
    </>
  );

  const posts = await communityPosts();
  const entries = await posts?.find({ authorId: profile.id }).project({ slug: 1, title: 1, status: 1 }).sort({ createdAt: -1 }).toArray() ?? [];
  const selected = searchParams.edit ? await posts?.findOne({ slug: searchParams.edit, authorId: profile.id }, { projection: { 'cover.data': 0 } }) : null;

  return (
    <>
      <div className="community-studio-head">
        <h1 className="studio-compose-title">Write a <em>post</em></h1>
        <Link className="studio-profile-link" href="/community/studio?profile=1">Edit profile · {profile.name}</Link>
      </div>
      {selected ? <h2>Edit post</h2> : null}
      <form className="community-form studio-panel" key={selected?.slug ?? 'new'} action={saveCommunityPost}>
        {selected ? <input type="hidden" name="slug" value={selected.slug} /> : null}
        <label>Post type<select name="kind" defaultValue={selected?.kind ?? 'article'}><option value="article">Article</option><option value="suggestion">Suggestion</option></select></label>
        <label>Title<input name="title" maxLength={120} defaultValue={selected?.title} required /></label>
        <label>Summary <small>Optional</small><textarea name="summary" maxLength={300} rows={2} defaultValue={selected?.summary} /></label>
        <label>Post body<textarea name="body" maxLength={30000} rows={11} defaultValue={selected?.body} required /></label>
        <PhotoPicker name="cover" label="Cover photo" currentSrc={selected?.cover && selected.status === 'published' ? `/community/media/${selected.slug}` : undefined} />
        <label>Photo description <small>Required when uploading a photo</small><input name="alt" maxLength={180} defaultValue={selected?.cover?.alt} /></label>
        {selected?.cover ? <label className="community-check"><input type="checkbox" name="removeCover" /> Remove the current cover photo</label> : null}
        <div className="community-actions">
          <button name="intent" value="publish" type="submit">{selected?.status === 'published' ? 'Update published post' : 'Publish post'}</button>
          <button name="intent" value="draft" type="submit">{selected?.status === 'published' ? 'Move to draft' : 'Save draft'}</button>
          {selected ? <Link href="/community/studio">New post</Link> : null}
        </div>
        {notice ? <p role="status">{notice}</p> : null}
      </form>
      <section className="community-records" aria-label="Manage posts">
        <h2>Your posts</h2>
        {entries.length ? <ul>{entries.map(post => (
          <li key={post.slug}>
            <strong>{post.title}</strong> <small>{post.status}</small>
            <div className="community-actions">
              <Link href={`/community/studio?edit=${post.slug}`}>Edit</Link>
              {post.status === 'published' ? <Link href={`/community/${post.slug}`}>Public link</Link> : null}
              <details>
                <summary>Delete</summary>
                <form action={removeCommunityPost}>
                  <input name="slug" type="hidden" value={post.slug} />
                  <label className="community-check"><input type="checkbox" name="confirm" required /> Permanently delete this post</label>
                  <button type="submit">Delete post</button>
                </form>
              </details>
            </div>
          </li>
        ))}</ul> : <p>No posts yet.</p>}
      </section>
    </>
  );
}
