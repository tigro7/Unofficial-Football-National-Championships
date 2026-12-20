'use server'

import { withDb } from "@/adapters/db/client";
import { BlogRepository } from "@/adapters/db/BlogRepository";
import { NextResponse } from 'next/server';

export async function GET() {

    try {
        const row = await withDb(async (client) => {
            const blogRepo = new BlogRepository(client);
            return blogRepo.findLast();
        });

        if (!row) {
            return NextResponse.json({ error: 'Post non trovati' }, { status: 404 });
        }
        return NextResponse.json([row], { status: 200 });
    } catch (error) {
        console.error('Errore durante l\'esecuzione della query:', error);
        return NextResponse.json({ error: 'Errore durante l\'esecuzione della query' }, { status: 500 });
    }
}
