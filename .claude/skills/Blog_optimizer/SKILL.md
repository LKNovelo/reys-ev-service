---
name: Blog_optimizer
description: Use when writing or improving a blog post for the shop's website, before it is published.
---

# Write a blog post for Ray's EV Service

1. **Never invent facts about the shop.** That covers job counts, customer stories, prices and quotes. If a fact would help, write `[RAY: question]` in its place.
2. Write for one kind of reader with one problem. Say who it is in your reply, not in the post.
3. In the first paragraph, name the problem, why it matters now, and what the reader will be able to do.
4. Include one thing that other posts on the topic don't have, such as how Ray diagnoses the fault.
5. Link only to pages that you have opened.
6. Run `npm run check:post -- draft.md` and fix what it reports. The draft format is at the top of `scripts/check-blog-post.ts`. Pass each "ask Ray" line on to Ray. Don't delete a true claim to silence it.
