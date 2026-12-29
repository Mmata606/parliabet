import { NextResponse } from 'next/server'
import { getMatchweek } from '@/lib/feed'

export const revalidate = 120

export async function GET() {
  const matchweek = await getMatchweek()
  return NextResponse.json(matchweek, {
    headers: {
      'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300',
    },
  })
}
