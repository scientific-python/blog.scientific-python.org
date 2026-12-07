// xref https://github.com/jupyter-book/myst-theme/issues/639
// TODO: upstream this somewhere?
import { frontmatterList, postPath, tagList } from './post-shared.mjs';

/** @type {import('myst-common').TransformSpec} */
const postTagsTransform = {
  name: 'post-tags',
  doc: 'Show the tags of every post below its title.',
  stage: 'document',
  plugin: () => (tree, vfile) => {
    if (!postPath(vfile)) return;
    const tags = frontmatterList(vfile.path, 'tags');
    if (tags.length === 0) return;
    tree.children.unshift({
      type: 'block',
      children: [tagList(tags, 'post-tags', { marginBottom: '1rem' })],
    });
  },
};

const plugin = {
  name: 'Post tags',
  transforms: [postTagsTransform],
};

export default plugin;
