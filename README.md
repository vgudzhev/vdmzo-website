# vdmzo-website

Company website for [vdmzo.com](https://vdmzo.com): private AI for business. vdmzo trains a small model and agents for a company, the visitor requests a DGX Spark to rent, or asks about the AI security engineer, which is in development.

Static HTML, CSS and JavaScript with no build step and no dependencies.

## Structure

```
index.html                 start page: choose between the two services
train-own-llm/index.html   small models and agents for a business
rent-dgx/index.html        DGX Spark rental, by request
ai-security/index.html     private AI security engineer, in development
privacy.html               privacy page
bg/                        the same five pages in Bulgarian
404.html                   not-found page, both languages
styles.css          all styling, shared; brand tokens are at the top in :root
film.js             one scroll is one step, English security page only
story.js            the picture that follows the scroll, Bulgarian security page only
security.js         the simulation in the terminal, English security page only
script.js           nav, scroll reveal, form and its messages in both languages, shared
sitemap.xml         all pages with their language alternates
robots.txt
assets/             favicon, pictures and social share images (one per language)
assets/film/        the film for film.js, a narrower cut for phones and a still for each step
assets/story/       frames for story.js: l full picture, s narrower crop for phones
assets/fonts/       self-hosted Montserrat and Inter, Latin and Cyrillic, with licences
```

## Languages

Each page exists twice, once per language, with the same structure and the same section ids. When you change one, change the other. The switch is a plain link in the menu; nothing redirects automatically. Form messages live in `MESSAGES` in `script.js` and are picked by `<html lang>`.

All links between files are relative, so the site works at both `vdmzo.com/` and `vgudzhev.github.io/vdmzo-website/`. Only the canonical, `hreflang`, Open Graph and sitemap addresses are absolute, and they point to `https://vdmzo.com`.

## Changing styles.css or script.js

Pages load them as `styles.css?v=18` and `script.js?v=18` (and `film.js?v=18`, `story.js?v=18`, `security.js?v=18` on the security pages). When you change either file, raise the number in every HTML file, including `404.html`. Otherwise returning visitors can get the new page with an old, cached stylesheet, and the layout breaks.

## Run locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy (GitHub Pages)

1. The repository must be public, unless the account has GitHub Pro.
2. Settings → Pages → Build and deployment → Source: **Deploy from a branch** → `main` / `(root)` → Save.
3. After a minute or so the site is live at `https://vgudzhev.github.io/vdmzo-website/`.

### Custom domain (vdmzo.com)

1. Settings → Pages → Custom domain: `vdmzo.com` → Save. GitHub adds a `CNAME` file to the branch.
2. At your DNS provider, add `A` records for `vdmzo.com` pointing to `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`, and a `CNAME` record for `www` pointing to `vgudzhev.github.io`.
3. Once DNS has propagated, tick **Enforce HTTPS**.

`.nojekyll` tells Pages to serve the files as-is, without running Jekyll.

## Contact form

Required: name, business email, company, process to improve. Optional or preset to "Unsure": what the company does, type of information (several choices), sensitivity, where it should run, workload, details.

The rental and security pages have shorter versions of the same form. `data-kind` on the form picks the email subject. The security form also asks what the visitor needs help with, and optionally how many devices they have and whether they use security tools.

By default the form opens the visitor's email client with all the answers, addressed to `hello@vdmzo.com`. The page never says the message was sent, because only the visitor can send it. Some Windows programs refuse links over roughly 2,000 characters, and Cyrillic text gets there quickly, so a "Copy the message" button appears as a way out.

To store submissions instead, create a form endpoint (for example with Formspree) and set `FORM_ENDPOINT` in `script.js`. The same fields are sent under these names: `name`, `email`, `company`, `business`, `process`, `information` (once per ticked box), `sensitivity`, `environment`, `workload`, `details`; the rental page adds `use`, `period`, `units`, `start` and the security page adds `needs`, `devices`, `tools`. If you do this, rewrite "The form" in `privacy.html` and `bg/privacy.html`, which say that nothing goes to a server.

Validation rules live in the HTML (`required`, `type="email"`, `pattern`), length limits in `MAX_LENGTH` in `script.js`.

Spam checks: a hidden field that only bots fill in, and a refusal of anything sent within 3 seconds of loading the page. They stop simple bots only and are not real protection. An endpoint needs its own checks on the server.

## Brand

| Token | Value |
|-------|-------|
| Background, ink on paper | `#0b0c0b` |
| Accent (lime) | `#a6e35b` |
| Accent, hover | `#b9f06f` |
| Text, paper sections | `#e9ece8` |
| Muted text | `#9aa09a` |
| Dim (separators and field borders, never text) | `#6b716b` |
| Display font | Montserrat |
| Body font | Inter |

Pictures follow one rule: the client’s own data is light paper (`.paper`), what the system does with it is dark, and lime marks the result or the point to check. All data in the examples is invented and labelled so on the page.

The brand sign is the lime marker: one marked word in a heading (`<mark>`), and the marked data in a document. Lime is never used as text on a light background. Sections about the client's own documents and task (`.section-light`: examples and the form) are light; the rest is dark. The only glow is the soft light inside the hero pictures. The security page also has blue light, inside its two server pictures only.

## Content rules

- One story: your data trains a small model, agents use the model, and it can run on your infrastructure. If a new text does not support that, leave it out.
- Keep it short. Technical depth goes into the questions.
- No invented customers, projects, partnerships, benchmarks, prices or years of experience. Examples are labelled as examples.
- No claims of absolute security, full privacy, GDPR compliance or perfect accuracy, and no claim that local AI is always better than a cloud model.
- Keep these apart: training, fine-tuning, retrieval (RAG), inference. RAG does not train a model. Calculations are done by ordinary code, not by the model.
- Where fine-tuning on client data runs is agreed in writing for each project. Name specific hardware on the site only once it is in use.

## Rental page

`/rent-dgx/` only takes requests. It says that availability, price, dates and location are confirmed in writing before payment. Do not write "in stock", a price or a location there until it is true. The figures come from NVIDIA's documentation; check them if NVIDIA changes the product. The picture is our own illustration of a generic machine and is labelled as one. Do not use NVIDIA photos or logos, or suggest a partnership.

## Security page

`/ai-security/` describes a product in development and says so in the hero. Keep that until it changes. Do not claim guaranteed detection, complete protection, automatic compliance, certifications or customer results. Fixes always need a person's approval, and the product works with existing security tools instead of replacing them. "Private by design" means it runs on the customer's hardware and keeps infrastructure information there by default, not that nothing can ever leave. The two server pictures (`server-room`, `local-ai`) are our own 3D renders and are labelled as illustrations.

"Connect the dots" on the Bulgarian page is a demonstration with an invented company, and the page says so. It moves only when the visitor clicks, and nothing is "fixed" until they approve. The names and options are in the HTML, the step messages in `MESSAGES` in `script.js`. Without JavaScript the page shows four short capability blocks instead.

The two languages have two versions of the film. Without JavaScript both pages look like the rest of the site. They do so with reduced motion (an iPhone setting: Accessibility, Motion) or data saving too, but there the English page shows a button, `data-play`, that starts the moving version. On a phone held sideways the film starts when it is turned upright.

**Bulgarian page** (`story.js`): the first version. One picture follows the scroll, drawn on a canvas from the 117 frames in `assets/story`. `data-frames` on each section says which frames it runs through, evenly spaced. Only decoded frames are drawn, and the last one stays until the next is ready. Its five steps have one stop each, so the lights turn green on the approval.

**English page** (`film.js`): one scroll is one step. A swipe, a turn of the wheel or a key starts the next piece of one film, `assets/film/film.mp4` (`film-phone.mp4` is a narrower cut for phones; 30 pictures a second, our own 3D render, no sound). The old text leaves, the new one comes, and the film stops by itself. The order: the product (`#product`), then the use case: the problem, the data, eight steps from finding to fixed, the simulation (`#demo`) and the form. Nothing else: the picture is the point of the page.

- `data-stops` on `#story` says where the film stands at each step, in seconds. `data-steps` says how many steps a section has. `data-stop` marks the parts below the film that are a step too. After the last one the page scrolls as usual.
- A new gesture while a piece is playing goes to the next step; the film runs quickly to the end of the old piece and on, without a jump. The call has three steps of its own: it rings, it asks, it is approved. Each waits for a scroll or a button, nothing goes on by itself. Steps back show the still of that step (`step-1.webp` and so on). The stills also stand in when the video is slow or not allowed, for example on an iPhone with low power mode.
- The windows over the picture (`.film` in the HTML) are a terminal, a call, the question for approval and a label on the server. `data-in="7 2"` means 2 seconds after step 7 began; `data-steps="3"` on a caption means that it stays for three steps. `data-lamp`, `data-server` and `data-cut` say where things are in the film; if it is rendered again, these change too. The server moves only after the approval. Approve goes on to the repair, Reject says that nothing changes. The captions say the same as the windows, so nothing is lost without them.
- The server must answer range requests for the video (GitHub Pages does; `python3 -m http.server` does not, so jumps between steps are rough there).

- **Simulation** (`#demo`, `security.js`): one invented finding from report to record. Every line is text in the HTML; the script only shows it step by step. It stops at the approval and cannot be moved past it without an answer. Each step says who does it: the platform, the AI or you. Keep what is confirmed apart from what is only possible, and do not call a finding fixed without a check.

Everything in the film and the simulation is invented and marked as a simulation. Do not add real vulnerabilities, addresses, companies or commands that look ready to copy. The numbers match: 40 reports, 23 findings, 3 need attention now, 20 can wait. The call is an example of how approval could be asked for; change it if the product asks in another way.

Earlier sections of the English page (nine stages, "connect the dots", workspace, integrations, "what stays inside", the two-layer architecture, where it can run) are in the git history, in commit `a3337eb`. A Bulgarian translation of most of them is in `108904d`.
