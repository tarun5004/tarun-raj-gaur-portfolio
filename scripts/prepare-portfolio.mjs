import { cp, mkdir, rm } from 'node:fs/promises';

const source = new URL('../portfolio/', import.meta.url);
const destination = new URL('../public/redesigned-portfolio/', import.meta.url);

await mkdir(new URL('../public/', import.meta.url), { recursive: true });
await rm(destination, { recursive: true, force: true });
await cp(source, destination, {
  recursive: true,
  filter: path => !path.endsWith('/README.md'),
});
