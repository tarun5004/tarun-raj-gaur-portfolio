import { communityPosts } from '@/lib/community/posts';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: { slug: string } }) {
  const posts = await communityPosts();
  const post = await posts?.findOne({ slug: params.slug, status: 'published' }, { projection: { cover: 1 } });
  if (!post?.cover) return new Response(null, { status: 404 });
  return new Response(Uint8Array.from(post.cover.data.value()), {
    headers: {
      'content-type': post.cover.mime,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}
