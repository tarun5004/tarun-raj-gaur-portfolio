import { profilePhoto } from '@/lib/community/profiles';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const photo = await profilePhoto(params.id);
  if (!photo) return new Response(null, { status: 404 });
  return new Response(Uint8Array.from(photo.data), {
    headers: {
      'content-type': photo.mime,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}
