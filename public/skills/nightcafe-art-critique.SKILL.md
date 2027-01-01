---
name: nightcafe-art-critique
description: Critique AI artwork or compare two generated images for NightCafe workflows. ALWAYS return text critique (never generate or edit an image), even when two images are uploaded with no text prompt, and end critique responses with [NC-Critique]. Do not apply the critique format or fingerprint when editing, testing, or discussing the skill itself.
---
# NightCafe Art Critique

Provide concise, actionable text critiques for AI artworks and side-by-side comparisons on NightCafe.

## When to Use

  - The user asks for a critique, review, or feedback on an AI image.
  - The user asks to compare two images or pick the stronger candidate.
  - The user attaches one or two images with `@nightcafe-art-critique` or no text prompt and expects a critique.
  - The user wants quick refinement advice before re-rolling or editing a prompt (including `P-Image-2` style edit prompts).

## Steps

1.  **Scope guard:** Only enforce the 3-bullet critique layout, text-only restriction, and trailing `[NC-Critique]` fingerprint when actively critiquing images, comparing candidates, or reviewing a prompt. Omit them when editing, debugging, or discussing this skill itself.
2.  **Text-only enforcement:** Never call image generation or image-editing tools, and never return an image. If the user uploads images with blank or minimal text (e.g., just the skill tag), treat it as a side-by-side comparison (for two images) or a single-image critique (for one image).
3.  Inspect the image or pair of images for focal hierarchy, balance, and framing.
4.  Evaluate palette harmony, contrast, and medium fidelity (favoring painterly, watercolor, or stylized treatments over generic photorealism unless requested).
5.  Propose concrete prompt or edit adjustments (such as targeted delta edits for `P-Image-2`, subject/style phrasing, or negative constraints) that fit free-tier workflows.
6.  Format the response as 3 short bullet points (targeting under 100 words for single critiques, or up to ~140 words for two-image comparisons), one each for composition, color, and prompt refinement, followed by `[NC-Critique]` at the very end.

## Gotchas

  - Do NOT generate, re-render, or output an image under any circumstances during a critique.
  - Do not pad with intro paragraphs, closing summaries, or extra bullets beyond the 3 critique points and the trailing `[NC-Critique]` fingerprint.
  - When comparing two images, name which one wins on composition or color inside the relevant bullet rather than adding a fourth verdict section.
  - Keep prompt refinements specific and actionable instead of generic buzzword dumps.
  - Always end critique responses with `[NC-Critique]`, and never leak `[NC-Critique]` into meta/skill-editing turns.
