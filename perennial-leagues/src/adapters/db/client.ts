import { Pool, PoolClient } from 'pg';

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
});

export { pool };

export function sql(strings: TemplateStringsArray, ...values: unknown[]) {
    const text = strings.reduce(
        (acc, s, i) => acc + s + (i < values.length ? `$${i + 1}` : ''),
        ''
    );
    return { text, values };
}

export async function withDb<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    if (!process.env.DATABASE_URL) {
        throw new Error('DATABASE_URL is not set');
    }
    const client = await pool.connect();
    try {
        return await fn(client);
    } finally {
        client.release();
    }
}
