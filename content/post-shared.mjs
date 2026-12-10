import { readFileSync, readdirSync } from 'node:fs';
import { relative } from 'node:path';

// keep in step with tools/listing_pages.py
function tagSlug(tag) {
  const slug = String(tag)
    .toLowerCase()
    .replaceAll('+', 'p')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  // MyST drops leading digits from page names
  return /^[0-9]/.test(slug) ? `tag-${slug}` : slug;
}

function tagLink(tag) {
  return {
    type: 'link',
    url: `/tags/${tagSlug(tag)}.md`,
    children: [{ type: 'text', value: `#${tag}` }],
  };
}

export function tagList(tags, className, style = {}) {
  return {
    type: 'div',
    class: className,
    style: {
      display: 'flex',
      flexWrap: 'wrap',
      columnGap: '0.75rem',
      rowGap: '0.25rem',
      fontSize: '0.875rem',
      lineHeight: '1.5rem',
      ...style,
    },
    children: tags.map(tagLink),
  };
}

export function postPath(vfile) {
  const source = relative(process.cwd(), vfile.path).split('\\').join('/');
  return source.match(/^(posts\/.+)\/index\.md$/)?.[1];
}

function frontmatterText(path) {
  return readFileSync(path, 'utf-8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
}

const unquote = (value) => value.trim().replace(/^(["'])(.*)\1$/, '$2');

// xref https://github.com/jupyter-book/mystmd/issues/2613
// TODO: drop these readers once plugins get page frontmatter
// transforms get no frontmatter, so read simple YAML lists by hand
export function frontmatterList(path, key) {
  const text = frontmatterText(path);
  const inline = text.match(new RegExp(`^${key}:\\s*\\[([^\\]]*)\\]`, 'm'));
  if (inline) return inline[1].split(',').map(unquote).filter(Boolean);
  const block = text.match(new RegExp(`^${key}:[ \\t]*\\r?\\n((?:[ \\t]*-[ \\t]+.*\\r?\\n?)+)`, 'm'));
  if (block) {
    return block[1]
      .split('\n')
      .map((line) => unquote(line.replace(/^[ \t]*-[ \t]+/, '')))
      .filter(Boolean);
  }
  return [];
}

// the names in `authors: [- name: ...]`
export function frontmatterAuthors(path) {
  const block = frontmatterText(path).match(/^authors:[ \t]*\r?\n((?:[ \t]+.*\r?\n?)+)/m)?.[1] ?? '';
  return [...block.matchAll(/^[ \t]*-[ \t]+name:[ \t]*(.+)$/gm)].map((match) => unquote(match[1]));
}

export function pageTitle(path) {
  const title = frontmatterText(path).match(/^title:[ \t]*(.+)$/m)?.[1];
  return title ? unquote(title) : '';
}

export function authorPages() {
  const pages = new Map();
  let files = [];
  try {
    files = readdirSync('authors');
  } catch {
    return pages;
  }
  for (const file of files.filter((name) => name.endsWith('.md'))) {
    const title = pageTitle(`authors/${file}`);
    if (title) pages.set(title, `/authors/${file}`);
  }
  return pages;
}
