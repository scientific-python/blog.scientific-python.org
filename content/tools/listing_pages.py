#!/usr/bin/env python3
"""Write the pages that list the posts of a tag or of an author."""

# Loaded as a plugin so that MyST runs it before every build.
# xref https://github.com/jupyter-book/mystmd/issues/1616
# TODO: drop once plugins can create pages

import json
import re
from pathlib import Path

import yaml
from slugify import slugify

POSTS = Path("posts")
BIOS = Path("bios")
TAGS = Path("tags")
AUTHORS = Path("authors")

LISTING = """\
```{{listing}}
:path: ../posts/**/index.md
:filter: {filter}
:display: posts
:columns: date,authors,tags
:limit: 0
```
"""

TAG_PAGE = "---\ntitle: {title}\n---\n\n" + LISTING

# the label keeps MyST from making an anchor out of the name, which drops accented letters
# TODO: open issue in jupyter-book/mystmd, heading anchors drop accented letters
AUTHOR_PAGE = (
    "---\ntitle: {title}\n---\n{bio}\n(posts-by-{file})=\n\n## Posts by {name}\n\n"
    + LISTING
)


def slug(text):
    text = str(text).lower().replace("+", "p")
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")


# keep in step with post-shared.mjs
def tag_slug(tag):
    name = slug(tag)
    # MyST drops leading digits from page names
    # "3" in "3d" is getting dropped. somewhat related to https://github.com/jupyter-book/mystmd/issues/1648
    return f"tag-{name}" if name[:1].isdigit() else name


def split_frontmatter(path):
    text = path.read_text(encoding="utf-8")
    match = re.match(r"^---\n(.*?\n)---\n", text, re.S)
    if not match:
        return {}, text
    return yaml.safe_load(match.group(1)) or {}, text[match.end() :]


def author_name(author):
    name = author.get("name") if isinstance(author, dict) else author
    return name.get("literal") if isinstance(name, dict) else name


def tags_and_authors():
    tags, authors = set(), set()
    for path in POSTS.glob("**/index.md"):
        meta, _ = split_frontmatter(path)
        tags.update(str(tag) for tag in meta.get("tags") or [])
        authors.update(str(author_name(author)) for author in meta.get("authors") or [])
    return tags, authors


# xref https://github.com/myst-contrib/myst-listing/issues/4
# TODO: use MyST contributors once listings resolve author ids
def bios():
    found = {}
    for path in sorted(BIOS.glob("*.md")):
        meta, text = split_frontmatter(path)
        found[meta["title"]] = (path.stem, text.strip())
    return found


def quoted(text):
    return json.dumps(text, ensure_ascii=False)


def write_pages(folder, pages):
    folder.mkdir(exist_ok=True)
    for path in folder.glob("*.md"):
        if path.name not in pages:
            path.unlink()
    for name, text in pages.items():
        path = folder / name
        if not path.exists() or path.read_text(encoding="utf-8") != text:
            path.write_text(text, encoding="utf-8")


def main():
    tags, authors = tags_and_authors()

    write_pages(
        TAGS,
        {
            f"{tag_slug(tag)}.md": TAG_PAGE.format(
                title=quoted(f"Posts with #{tag}"), filter=f"tags={tag}"
            )
            for tag in tags
        },
    )

    about = bios()
    unknown = sorted(set(about) - authors)
    if unknown:
        raise SystemExit(f"No post has an author named {unknown[0]}, as in {BIOS}")
    pages = {}
    for name in authors:
        # slugify writes é as e, and other scripts in Latin letters
        file, bio = about[name] if name in about else (slugify(name), "")
        pages[f"{file}.md"] = AUTHOR_PAGE.format(
            title=quoted(name),
            name=name,
            file=file,
            bio=f"\n{bio}\n" if bio else "",
            filter=f"authors={name}",
        )
    write_pages(AUTHORS, pages)


if __name__ == "__main__":
    main()
    # MyST reads the plugin spec from stdout
    print(json.dumps({"name": "Tag and author pages"}))
