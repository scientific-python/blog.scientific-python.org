// `posts` display for myst-listing, load after it
// https://contrib.mystmd.org/myst-listing/develop/extending
import { dirname, relative, resolve } from 'node:path';
import { authorPages, pageTitle, tagList } from './post-shared.mjs';

const DISPLAY = 'posts';
const PARTS = ['date', 'authors', 'description', 'thumbnail', 'tags'];

const dateFormat = new Intl.DateTimeFormat('en', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  // frontmatter dates are midnight UTC
  timeZone: 'UTC',
});

const styles = {
  title: { fontSize: '1.25rem', fontWeight: 700, lineHeight: 1.3 },
  meta: { fontSize: '0.875rem', marginTop: '0.25rem' },
  summary: { marginTop: '0.5rem' },
  thumbnail: { float: 'right', width: '9rem', maxWidth: '40%', margin: '0 0 0.5rem 1rem' },
};

const text = (value) => ({ type: 'text', value });

function authorName(author) {
  const name = typeof author === 'string' ? author : author?.name;
  return typeof name === 'string' ? name : (name?.literal ?? '');
}

const authorNames = (item) => (item.authors ?? []).map(authorName).filter(Boolean);

function postDate(item) {
  const date = new Date(item.date);
  return Number.isNaN(date.getTime()) ? null : date;
}

function newestFirst(a, b) {
  return (postDate(b)?.getTime() ?? -Infinity) - (postDate(a)?.getTime() ?? -Infinity);
}

function matches(item, filter) {
  if (!filter) return true;
  const [field, ...rest] = filter.split('=');
  const wanted = rest.join('=').trim();
  const values =
    field.trim() === 'authors' ? authorNames(item) : [item[field.trim()] ?? []].flat().map(String);
  return values.includes(wanted);
}

// make the path relative to the listing page so MyST copies the image
function thumbnailUrl(item, vfile) {
  if (/^https?:\/\//.test(item.thumbnail)) return item.thumbnail;
  const post = resolve(process.cwd(), `.${item.url}`);
  return relative(dirname(vfile.path), resolve(dirname(post), item.thumbnail));
}

function renderPost(item, vfile, show, pages) {
  const title = text(String(item.title));
  const date = show.has('date') ? postDate(item) : null;
  const authors = show.has('authors')
    ? authorNames(item).map((name) =>
        pages.has(name) ? { type: 'link', url: pages.get(name), children: [text(name)] } : text(name),
      )
    : [];
  const tags = show.has('tags') ? (item.tags ?? []) : [];

  // icons come from the stylesheet
  const meta = [
    ...authors.map((author) => ({ type: 'span', class: 'post-author', children: [author] })),
    date && { type: 'span', class: 'post-date', children: [text(dateFormat.format(date))] },
  ].filter(Boolean);

  const summary = [];
  if (show.has('thumbnail') && item.thumbnail && item.url) {
    summary.push({
      type: 'div',
      class: 'post-list-thumbnail not-prose',
      style: styles.thumbnail,
      // theme drops an empty alt
      children: [{ type: 'image', url: thumbnailUrl(item, vfile), alt: `Thumbnail of ${item.title}` }],
    });
  }
  if (show.has('description') && item.description) {
    summary.push(text(String(item.description).replace(/\s+/g, ' ').trim()));
  }

  return {
    type: 'grid-item',
    class: 'post-list-item',
    children: [
      {
        type: 'div',
        class: 'post-list-title',
        style: styles.title,
        children: [item.url ? { type: 'link', url: item.url, children: [title] } : title],
      },
      meta.length > 0 && { type: 'div', class: 'post-list-meta', style: styles.meta, children: meta },
      tags.length > 0 && tagList(tags, 'post-list-tags'),
      summary.length > 0 && {
        type: 'div',
        class: 'post-list-summary',
        style: styles.summary,
        children: summary,
      },
    ].filter(Boolean),
  };
}

// tools/atom_feed.py writes one beside every page that lists posts
function feedUrl(vfile) {
  const page = relative(process.cwd(), vfile.path).split('\\').join('/').replace(/\.md$/, '');
  if (page === 'posts') return '/atom.xml';
  if (!/^(authors|posts|tags)\//.test(page)) return null;
  return `/${page.toLowerCase().replace(/[._]/g, '-')}/atom.xml`;
}

function renderPosts(node, vfile, pages) {
  // myst-listing only filters and sorts for its own displays
  const limit = node.limit ?? 10;
  const posts = node.items.filter((item) => matches(item, node.filter)).sort(newestFirst);
  const shown = limit > 0 ? posts.slice(0, limit) : posts;
  if (shown.length === 0) {
    return { type: 'paragraph', children: [text('No posts found.')] };
  }
  const show = new Set(node.columns ?? PARTS);
  return {
    type: 'grid',
    class: 'post-list',
    columns: [1, 1, 2, 2],
    children: shown.map((item) => renderPost(item, vfile, show, pages)),
  };
}

// the stylesheet shows this link as an icon
function addFeedLink(rendered, vfile, above) {
  const url = feedUrl(vfile);
  if (!url) return rendered;
  const link = { type: 'link', url, children: [text('Atom feed')] };
  if (above?.type === 'heading') {
    above.children.push(text(' '), link);
    return rendered;
  }
  // no heading above the list: draw the page title, the stylesheet hides the theme's
  const title = {
    type: 'heading',
    depth: 1,
    identifier: 'post-list-title',
    html_id: 'post-list-title',
    implicit: true,
    children: [text(`${pageTitle(vfile.path)} `), link],
  };
  return { type: 'div', class: 'post-listing', children: [title, rendered] };
}

// listings with the node before them, looking through directive wrappers
function listings(parent, above, found = []) {
  (parent.children ?? []).forEach((child, i) => {
    const before = i > 0 ? parent.children[i - 1] : above;
    if (child.type === 'listingPlaceholder') found.push([child, before]);
    else listings(child, child.type === 'mystDirective' ? before : undefined, found);
  });
  return found;
}

/** @type {import('myst-common').TransformSpec} */
const postListTransform = {
  name: 'post-list',
  doc: 'Render `{listing}` directives that use `:display: posts`.',
  stage: 'document',
  plugin: () => {
    const pages = authorPages();
    return (tree, vfile) => {
      for (const [node, above] of listings(tree)) {
        if (node.display !== DISPLAY || node.items === undefined) continue;
        const rendered = addFeedLink(renderPosts(node, vfile, pages), vfile, above);
        for (const key of Object.keys(node)) delete node[key];
        Object.assign(node, rendered);
      }
    };
  },
};

const plugin = {
  name: 'Post list',
  transforms: [postListTransform],
};

export default plugin;
