# Blog of the Scientific Python community

An open source, _community_ driven blog for the Scientific Python community.

## Call for Contributions

We appreciate and welcome contributions. Head over to our website for more
information on how you can help make a difference!

- For authors:
  https://blog.scientific-python.org/about/submit/

- To help review content:
  https://blog.scientific-python.org/about/review/

## For blog developers

The site is built with [MyST Markdown](https://mystmd.org/) from the `content/` folder,
and follows the layout of the other Scientific Python sites, such as
[learn.scientific-python.org](https://github.com/scientific-python/learn.scientific-python.org).

### Building the site

Install MyST, which needs [Node.js](https://mystmd.org/guide/install-node), and the other build requirements:

```bash
pip install -r requirements/build.txt
```

Then run one of:

- `make serve`: live-reloading server at `localhost:3000`
- `make html`: static build in `content/_build/html/`, with the Atom feeds

### Terms

- **description**: A short description of a blog post. It is shown in the lists of posts, and when a link to the post is shared (many social media sites then render that description in a "card").
- **summary**: An optional, longer introduction to a blog post. It is shown in a box at the top of the post.
- **thumbnail**: The image shown next to a post in the lists of posts, and in link cards.

### Layout

- `content/myst.yml`: the configuration of the site, with its table of contents, plugins, and navigation
- `content/index.md`: front page
- `content/posts.md`: list of all posts
- `content/posts/[library].md`: list of the posts of one project
- `content/posts/[library]/[title]/index.md`: a post
- `content/bios/[name].md`: a few words that an author wrote about themselves
- `content/tags/[tag].md` and `content/authors/[name].md`: the lists of the posts of one tag or one author. MyST writes them at the start of every build, so they are not in the repository.
- `content/about/`: the about pages. The team galleries on `index.md` are read from the JSON files next to it, which `make teams` writes (it needs a `GH_TOKEN` that can read the teams).
- `content/config/redirects.yml`: redirects from the addresses that pages had on the previous, Hugo-based site

### Theme

The look of the site comes from the
[Scientific Python MyST theme](https://github.com/scientific-python/scientific-python-myst-theme),
a [copier](https://copier.readthedocs.io/) template.
It provides `content/config/scientific-python.yml`, `content/footer.md`, `content/footer-items.mjs`, `content/team-grid.mjs`, `content/tools/team_query.py`, and `content/assets/` (apart from `widgets/`).
To pull in changes to the theme, run `copier update --defaults` in `content/` and review the diff.
The links and icons of the footer are set in `content/assets/json/footer_items.json`.

### Plugins

Located in `content/`, and listed under `plugins` in `content/myst.yml`.

- [myst-listing](https://contrib.mystmd.org/myst-listing/): provides the `listing` directive, which collects the posts for the pages that list them
- `post-list.mjs`: draws a listing as posts with date, authors, tags, description, and thumbnail (`:display: posts`)
- `post-tags.mjs`: shows the tags of every post below its title
- `post-comments.mjs`: adds the Discourse comments to the end of every post, using the widget in `assets/widgets/discourse-comments.mjs`
- `post-shared.mjs`: helpers for the three plugins above. It is not a plugin itself.
- `tools/listing_pages.py`: writes the page of every tag and author when MyST loads it. It needs PyYAML, which is in `requirements/build.txt`.

Not a plugin, but part of the build:

- `tools/atom_feed.py`: writes the Atom feeds after MyST has built the site, which are `atom.xml` for all posts, and an `atom.xml` under the address of each tag, project, and author

### Accessibility

The site has to conform to [WCAG](https://www.w3.org/WAI/standards-guidelines/wcag/).
When you change how something looks, check it in light and dark mode, such as with [axe](https://www.deque.com/axe/).
Every image needs alt text.
