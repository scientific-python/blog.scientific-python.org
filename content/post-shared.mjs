import { readFileSync, readdirSync } from 'node:fs';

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

export function joined(nodes, separator) {
  return nodes.flatMap((node, i) => (i ? [{ type: 'text', value: separator }, node] : [node]));
}

function frontmatterText(path) {
  return readFileSync(path, 'utf-8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
}

const unquote = (value) => value.trim().replace(/^(["'])(.*)\1$/, '$2');

export function authorPages() {
  const pages = new Map();
  let files = [];
  try {
    files = readdirSync('authors');
  } catch {
    return pages;
  }
  for (const file of files.filter((name) => name.endsWith('.md'))) {
    const title = frontmatterText(`authors/${file}`).match(/^title:[ \t]*(.+)$/m)?.[1];
    if (title) pages.set(unquote(title), `/authors/${file}`);
  }
  return pages;
}
