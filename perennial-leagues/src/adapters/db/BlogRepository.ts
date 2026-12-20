import { PoolClient } from 'pg';
import { sql } from './client';
import { IBlogRepository } from '@/domain/ports/IBlogRepository';
import { BlogPost } from '@/app/lib/definitions';

export class BlogRepository implements IBlogRepository {
    constructor(private readonly client: PoolClient) {}

    async findAll(): Promise<BlogPost[]> {
        const r = await this.client.query(sql`SELECT * FROM blog ORDER BY id DESC`);
        return r.rows as BlogPost[];
    }

    async findById(id: number): Promise<BlogPost | null> {
        const r = await this.client.query(sql`SELECT * FROM blog WHERE id = ${id}`);
        return r.rows.length > 0 ? r.rows[0] as BlogPost : null;
    }

    async findLast(): Promise<BlogPost | null> {
        const r = await this.client.query(sql`SELECT * FROM blog ORDER BY id DESC LIMIT 1`);
        return r.rows.length > 0 ? r.rows[0] as BlogPost : null;
    }

    async findIdsForSitemap(): Promise<{ id: number }[]> {
        const r = await this.client.query(sql`SELECT id FROM blog ORDER BY id DESC`);
        return r.rows as { id: number }[];
    }
}
