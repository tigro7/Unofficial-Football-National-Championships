'use server'

import { withDb } from "@/adapters/db/client";
import { BlogRepository } from "@/adapters/db/BlogRepository";
import { NextResponse } from 'next/server';

export async function GET(request: Request, {params,}: {params: Promise<{ post: string }>}) {

    const {post: postStr} = await params;
    const post = Number(postStr);

    if (!postStr || isNaN(post)) {
      return NextResponse.json({ error: 'Parametro post mancante o non valido' }, { status: 400 });
    }

    try {
        const row = await withDb(async (client) => {
            const blogRepo = new BlogRepository(client);
            return blogRepo.findById(post);
        });
        return NextResponse.json(row ? [row] : [], { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
