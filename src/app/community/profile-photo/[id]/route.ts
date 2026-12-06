import { communityProfiles } from '@/lib/community/profiles';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const profiles = await communityProfiles();
  const profile = await profiles?.findOne({ id: params.id }, { projection: { photo: 1 } });
  if (!profile?.photo) return new Response(null, { status: 404 });
  return new Response(Uint8Array.from(profile.photo.data.value()), {
    headers: {
      'content-type': profile.photo.mime,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}
