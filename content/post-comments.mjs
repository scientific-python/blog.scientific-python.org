import { readFileSync } from 'node:fs';
import { postPath } from './post-shared.mjs';

const DISCOURSE_URL = 'https://discuss.scientific-python.org';
const SITE_URL = 'https://blog.scientific-python.org';
const WIDGET = '/assets/widgets/discourse-comments.mjs';
const REDIRECTS = 'config/redirects.yml';

const normalise = (path) =>
  path
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// Discourse topics are filed under the old address of a post
function previousAddresses() {
  const addresses = new Map();
  const lines = readFileSync(REDIRECTS, 'utf-8').split('\n');
  for (const line of lines) {
    const [, from, to] = line.match(/^\s*-\s+(\/\S+)\s*->\s*(\/\S+)\s*$/) ?? [];
    if (from && to) addresses.set(normalise(to), from);
  }
  return addresses;
}

/** @type {import('myst-common').TransformSpec} */
const postCommentsTransform = {
  name: 'post-comments',
  doc: 'Add Discourse comments to the end of every post.',
  stage: 'document',
  plugin: () => {
    const previous = previousAddresses();
    return (tree, vfile) => {
      const post = postPath(vfile);
      if (!post) return;
      const before = previous.get(normalise(post));
      tree.children.push({
        type: 'block',
        children: [
          {
            type: 'div',
            // the theme keeps headings in this class out of the page outline
            class: 'exclude-from-outline',
            children: [
              {
                type: 'heading',
                depth: 2,
                // tools/atom_feed.py finds the section by this id
                identifier: 'post-comments',
                html_id: 'post-comments',
                implicit: true,
                children: [{ type: 'text', value: 'Comments' }],
              },
              {
                type: 'anywidget',
                id: 'discourse-comments',
                esm: WIDGET,
                model: {
                  discourseUrl: DISCOURSE_URL,
                  siteUrl: SITE_URL,
                  ...(before ? { embedUrl: `${SITE_URL}${before}` } : {}),
                },
              },
            ],
          },
        ],
      });
    };
  },
};

const plugin = {
  name: 'Post comments',
  transforms: [postCommentsTransform],
};

export default plugin;
