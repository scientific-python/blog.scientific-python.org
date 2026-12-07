---
title: "Submitting a Post"
---

(scope)=

## Scope

We publish quality blog posts covering packages part of the Scientific Python
Ecosystem. While we focus on showcasing great use of the packages, we are also
interested in the non-coding or technical side of projects.

We love code examples. While a fair quality is expected, we focus more on the
story than on the code and are less nitpicky that what you would expect
when submitting code to a major library. Still, best practices are to be
observed (both in terms of general Python construction, style and also
in terms of good practices using libraries) and the reviewers make sure of
this point.

We do not accept any sponsored or promotional article. It is accepted to
mention your organization, but it must not be the focus of the article.

At a bare minimum, submissions must:

- The main subject relates to at least one project affiliated to the
  Scientific Python Ecosystem.
- Authors have the right to publish the content under BSD 3-Clause
  License for the code and Creative Common CC-BY-4.0 License for the text.
- Respect our
  [code of conduct](https://scientific-python.org/code_of_conduct/).
- Be written in English.

## Submit a Post

Anyone is welcome to submit a blog post and very little technical
knowledge is required.

We use GitHub to manage post submissions. To create a submission, open a pull
request (PR) on our Git repository:

https://github.com/scientific-python/blog.scientific-python.org/pulls

If you are new to GitHub, see
[here](https://learn.scientific-python.org/contributors/setup/git-intro/)
for more information on how to make a PR.

A few extra notes.

- This project is using pre-commit hooks. The hooks will
  be installed automatically when you will build the blog.
- Do not rebase or force push on your branch. Only merge it with `main` if you
  need to get the latest version. This prevents past reviews to get out of
  sync with your branch.

## Create a Post

The blog is built with [MyST Markdown](https://mystmd.org/).
For a better experience, we recommend you to install it on your local
machine. It needs [Node.js](https://mystmd.org/guide/install-node).

```bash
pip install -r requirements/build.txt
```

This will allow you to build the blog and see how your post would look like.

**Note:** you will be able to see a rendered version of the blog with your
content when making a PR.

Create a folder for your post, where `[library]` is one of the
affiliated projects (see existing content for examples), and add a file
named `index.md` to it:

```
content/posts/[library]/[title]/index.md
```

This folder will be your working directory for the post. If you want to add
external content to your post (e.g., images), you will add it to this folder.

If your project does not have a folder under `content/posts` yet, it also
needs a page that lists its posts. Copy `content/posts/numpy.md` to
`content/posts/[library].md`, change its title and path, and add both the
page and the folder to the table of contents in `content/myst.yml`, next to
the other projects.

### Preamble

Your `index.md` starts with a header section delimited by `---`. For example:

```yaml
---
title: "Your fancy title"
date: 2019-09-01
description: "This is my first post contribution."
tags: ["tutorials", "[library]"]
authors:
  - name: Bob
    github: bob
thumbnail: my-image.png
---
```

Let us go through all the headings you can configure:

```yaml
title: "Your fancy title"
```

This is the title of your post that will appear at the beginning of the page.
Pick a catchy one.

```yaml
date: 2019-09-01
```

The date of publication. Reviewers will help you set it.

```yaml
description: "This is my first post contribution."
```

This is a long description of the topic of your post. It is shown in the
lists of posts, and when a link to your post is shared.

```yaml
tags: ["tutorials", "[library]"]
```

Pick the categories you want your post to be added to. Reviewers will help with
that. Write tags in lowercase, with dashes instead of spaces. Each tag gets a
page that lists its posts.

```yaml
authors:
  - name: Bob
    github: bob
```

Add your name as author. Each author is one item of the list. Besides `name`,
you can add links such as `github`, `url`, `mastodon`, or `linkedin`, which are
shown when a reader clicks on your name. See the
[MyST guide](https://mystmd.org/guide/frontmatter#frontmatter-authors)
for all the options.

Each author gets a page that lists their posts. To show a few words about
yourself above that list, add a file to `content/bios`, such as
`content/bios/bob.md`. Its title must be your name as you write it in
`authors`, and its file name becomes the address of your page.

```yaml
thumbnail: my-image.png
```

Select an image to be associated to your post, which will appear aside the
title in the homepage, and when a link to your post is shared. Make sure to
add _my-image.png_ to your post folder.

```yaml
summary: "A few sentences on what your post covers."
```

Optional. A summary in plain language, which is shown in a box at the top of
your post.

### Write!

Now, you can write the main text of your post. We fully support
[markdown](https://mystmd.org/guide/typography),
so use it to format your post. MyST adds
[directives](https://mystmd.org/guide/syntax-overview) for richer content such as
[figures](https://mystmd.org/guide/figures),
[admonitions](https://mystmd.org/guide/admonitions), and
[math](https://mystmd.org/guide/math).

To preview your new post, open a terminal and type:

```bash
make myst-serve
```

Then open the browser and visit [http://localhost:3000](http://localhost:3000)
to make sure your post appears in the homepage. If you spot errors or something
that you want to tune, go back to your `index.md` file and modify it.

### Images

Images must be in PNG and compressed using a tool like `pngcrush` or
`pngquant`. For instance:

```bash
pngquant --ext .png --force my_figure.png
```

Another important aspect is alt-text. All figures must include alt-text.
This is very important for inclusiveness.

```markdown
![my image description](my-image.png)
```

To add a caption, use a figure:

```markdown
:::{figure} my-image.png
:alt: my image description

The caption of my image.
:::
```
