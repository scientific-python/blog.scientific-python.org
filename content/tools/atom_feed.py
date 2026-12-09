# Inspired by:
#  - https://github.com/choldgraf/choldgraf.github.io/blob/74702e84f8c2d45eae8a201f9eddacc579d3bedf/src/blogpost.py
#  - https://github.com/opengeos/myst-blog-template/blob/fac5b3dd8e1dc7e9c85d29f44bbc0b127140f349/generate_rss.py
#
# xref https://github.com/jupyter-book/blog-plugin/issues/3
# TODO: drop once MyST can write feeds

import json
import re
from datetime import datetime, timezone
from pathlib import Path

from bs4 import BeautifulSoup
from feedgen.feed import FeedGenerator
from listing_pages import tag_slug

SITE_URL = "https://blog.scientific-python.org"
TITLE = "Scientific Python Blog"
SUBTITLE = "Posts from the Scientific Python community"

PAGES = Path("_build/site/content")
HTML = Path("_build/html")
REDIRECTS = Path("config/redirects.yml")


def previous_addresses():
    addresses = {}
    for line in REDIRECTS.read_text(encoding="utf-8").splitlines():
        match = re.match(r"^\s*-\s+(/\S+)\s*->\s*(/\S+)\s*$", line)
        if match:
            old, new = match.groups()
            addresses[new] = old
    return addresses


def content(address):
    """The body of a built post as HTML that stands on its own in a feed."""
    page = (HTML / address.lstrip("/") / "index.html").read_text(encoding="utf-8")
    soup = BeautifulSoup(page, "html.parser")
    body = soup.new_tag("div")
    body.extend(soup.find(id="skip-to-article").find_next_siblings())

    # site chrome: author and tag rows, copy buttons, link icons, heading anchors
    for node in body.select(".post-meta, button, a svg, a[aria-label^='Link to']"):
        node.decompose()
    # the comments heading from post-comments.mjs, and its widget
    comments = body.find(id="post-comments")
    comments.find_next_sibling().decompose()
    comments.decompose()
    # KaTeX draws maths twice, keep the MathML
    for node in body.select("span.katex"):
        node.replace_with(node.find("math"))

    for node in body.find_all(True):
        for name in ("href", "src", "srcset", "poster"):
            value = node.get(name, "")
            if value.startswith("/"):
                node[name] = SITE_URL + value
            elif value.startswith("#"):
                node[name] = SITE_URL + address + value
        # MyST makes up new ids on every build
        node.attrs = {
            k: v
            for k, v in node.attrs.items()
            if k not in ("class", "id") and not k.startswith("data-")
        }
    return body.decode_contents()


def load_posts():
    posts = []
    for path in PAGES.glob("posts.*.index.json"):
        page = json.loads(path.read_text(encoding="utf-8"))
        frontmatter = page["frontmatter"]
        address = "/" + page["slug"].removesuffix(".index").replace(".", "/")
        posts.append(
            {
                "address": address,
                "content": content(address),
                "title": frontmatter["title"],
                "description": frontmatter.get("description"),
                "date": datetime.fromisoformat(frontmatter["date"][:10]).replace(
                    tzinfo=timezone.utc
                ),
                "authors": [a["name"] for a in frontmatter.get("authors", [])],
                "tags": [str(tag) for tag in frontmatter.get("tags", [])],
            }
        )
    return sorted(posts, key=lambda post: (post["date"], post["address"]), reverse=True)


def listing_pages(kind):
    """Address and title of the built project pages or author pages."""
    pages = []
    for path in sorted(PAGES.glob(f"{kind}.*.json")):
        page = json.loads(path.read_text(encoding="utf-8"))
        if not page["slug"].endswith(".index"):
            address = "/" + page["slug"].replace(".", "/")
            pages.append((address, page["frontmatter"]["title"]))
    return pages


def write_feed(posts, title, page, feed, previous):
    fg = FeedGenerator()
    fg.id(SITE_URL + feed.removesuffix("atom.xml"))
    fg.title(title)
    fg.subtitle(SUBTITLE)
    fg.language("en")
    fg.link(href=SITE_URL + page, rel="alternate", type="text/html")
    fg.link(href=SITE_URL + feed, rel="self", type="application/atom+xml")
    fg.updated(posts[0]["date"])

    for post in posts:
        fe = fg.add_entry(order="append")
        # moved posts keep their old id, so feed readers do not show them as new
        old = previous.get(post["address"])
        fe.id(f"{SITE_URL}{old}/" if old else SITE_URL + post["address"])
        fe.title(post["title"])
        fe.link(href=SITE_URL + post["address"], rel="alternate", type="text/html")
        fe.published(post["date"])
        fe.updated(post["date"])
        fe.author([{"name": name} for name in post["authors"]])
        fe.category([{"term": tag} for tag in post["tags"]])
        if post["description"]:
            fe.summary(" ".join(post["description"].split()))
        fe.content(post["content"], type="html")

    path = HTML / feed.lstrip("/")
    path.parent.mkdir(parents=True, exist_ok=True)
    fg.atom_file(str(path), pretty=True)


def main():
    posts = load_posts()
    if not posts:
        raise SystemExit(f"No posts found in {PAGES}. Run `myst build --html` first.")
    previous = previous_addresses()

    write_feed(posts, TITLE, "/", "/atom.xml", previous)

    tags = sorted({tag for post in posts for tag in post["tags"]})
    for tag in tags:
        tagged = [post for post in posts if tag in post["tags"]]
        page = f"/tags/{tag_slug(tag)}"
        # beside the tag page, and at its old address if that differs
        for feed in dict.fromkeys([f"{page}/atom.xml", f"/tags/{tag}/atom.xml"]):
            write_feed(tagged, f"{tag} on {TITLE}", page, feed, previous)

    projects = listing_pages("posts")
    for page, title in projects:
        inside = [post for post in posts if post["address"].startswith(page + "/")]
        write_feed(inside, f"{title} on {TITLE}", page, f"{page}/atom.xml", previous)

    authors = listing_pages("authors")
    for page, name in authors:
        written = [post for post in posts if name in post["authors"]]
        write_feed(written, f"{name} on {TITLE}", page, f"{page}/atom.xml", previous)

    print(
        f"Wrote {len(posts)} posts to atom.xml, and a feed for each of "
        f"{len(tags)} tags, {len(projects)} projects, and {len(authors)} authors"
    )


if __name__ == "__main__":
    main()
