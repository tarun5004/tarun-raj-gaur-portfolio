import { postCover } from '@/lib/community/posts';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: { slug: string } }) {
  const photo = await postCover(params.slug);
  if (!photo) return new Response(null, { status: 404 });
  return new Response(Uint8Array.from(photo.data), {
    headers: {
      'content-type': photo.mime,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}
