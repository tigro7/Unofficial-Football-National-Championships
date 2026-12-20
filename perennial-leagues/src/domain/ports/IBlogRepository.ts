import { BlogPost } from '@/app/lib/definitions';

export interface IBlogRepository {
    findAll(): Promise<BlogPost[]>;
    findById(id: number): Promise<BlogPost | null>;
    findLast(): Promise<BlogPost | null>;
    findIdsForSitemap(): Promise<{ id: number }[]>;
}
