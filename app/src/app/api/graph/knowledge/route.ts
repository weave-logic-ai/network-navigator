// GET /api/graph/knowledge — Local knowledge graph for a niche (or all contacts)

import { NextRequest, NextResponse } from 'next/server';
import {
  buildKnowledgeGraph,
  getCachedSnapshot,
  saveSnapshot,
} from '@/lib/graph/knowledge-local';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const nicheId = searchParams.get('nicheId') || null;
    const forceRefresh = searchParams.get('refresh') === 'true';

    // Check cache first unless forced refresh
    if (!forceRefresh) {
      const cached = await getCachedSnapshot(nicheId);
      if (cached) {
        return NextResponse.json({
          data: cached,
          cached: true,
        });
      }
    }

    // Build fresh knowledge graph
    const graph = await buildKnowledgeGraph(nicheId ?? undefined);

    // Cache the result (best-effort, don't fail the request if caching fails)
    try {
      await saveSnapshot(graph, nicheId);
    } catch {
      // Caching failure is non-fatal — table may not exist yet
    }

    return NextResponse.json({
      data: graph,
      cached: false,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: 'Failed to build knowledge graph',
        details: error instanceof Error ? error.message : undefined,
      },
      { status: 500 }
    );
  }
}
