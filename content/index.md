---
title: Scientific Python Blog
site:
  hide_title_block: true
---

::::{grid} 1 2 2 2
:class: home-cards

:::{card} Submit a post
:link: about/submit.md
We welcome contributions from all community members.
:::

:::{card} Volunteer to review
:link: about/review.md
Learn how you can help the community grow and become a member of the team.
:::

::::

% The latest posts. This directive uses a code fence so that prettier does not
% escape the `*` characters in the glob, which would make it match nothing.

```{listing}
:path: posts/**/index.md
:display: posts
:limit: 8
```

[Browse all posts](posts.md)
