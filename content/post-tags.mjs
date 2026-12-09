// xref https://github.com/jupyter-book/myst-theme/issues/639
// TODO: upstream this somewhere?
import {
  authorPages,
  frontmatterAuthors,
  frontmatterList,
  postPath,
  tagList,
} from './post-shared.mjs';

/** @type {import('myst-common').TransformSpec} */
const postTagsTransform = {
  name: 'post-tags',
  doc: 'Show the authors and tags of every post below its title.',
  stage: 'document',
  plugin: () => {
    const pages = authorPages();
    return (tree, vfile) => {
      if (!postPath(vfile)) return;
      // the theme's own author list opens a popover, hide_authors turns it off
      const authors = frontmatterAuthors(vfile.path).map((name) => {
        const label = { type: 'text', value: name };
        const author = pages.has(name) ? { type: 'link', url: pages.get(name), children: [label] } : label;
        return { type: 'span', class: 'post-author', children: [author] };
      });
      const tags = frontmatterList(vfile.path, 'tags');
      if (authors.length + tags.length === 0) return;
      tree.children.unshift({
        type: 'block',
        children: [
          {
            type: 'div',
            // tools/atom_feed.py drops this by its class
            class: 'post-meta',
            style: { marginBottom: '1rem' },
            children: [
              authors.length > 0 && { type: 'div', class: 'post-list-meta', children: authors },
              tags.length > 0 && tagList(tags, 'post-tags'),
            ].filter(Boolean),
          },
        ],
      });
    };
  },
};

const plugin = {
  name: 'Post tags',
  transforms: [postTagsTransform],
};

export default plugin;
