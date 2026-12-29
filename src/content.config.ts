import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One Markdown file per guide; the file name is its address under /guides/.
const guides = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/guides' }),
  schema: z.object({
    title: z.string(),
    heading: z.string(),
    description: z.string(),
    summary: z.string(),
    order: z.number(),
    published: z.coerce.date(),
    updated: z.coerce.date(),
  }),
});

export const collections = { guides };
