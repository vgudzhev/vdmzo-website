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
story.js            the picture that follows the scroll, security page only
security.js         stages, simulation and workspace, security page only
script.js           nav, scroll reveal, form and its messages in both languages, shared
sitemap.xml         all pages with their language alternates
robots.txt
assets/             favicon, pictures and social share images (one per language)
assets/story/       frames for story.js: l full picture, s narrower crop for phones;
                    about and built are extra shots, used on the English page only
assets/fonts/       self-hosted Montserrat and Inter, Latin and Cyrillic, with licences
```

## Languages

Each page exists twice, once per language, with the same structure and the same section ids. When you change one, change the other. The switch is a plain link in the menu; nothing redirects automatically. Form messages live in `MESSAGES` in `script.js` and are picked by `<html lang>`.

All links between files are relative, so the site works at both `vdmzo.com/` and `vgudzhev.github.io/vdmzo-website/`. Only the canonical, `hreflang`, Open Graph and sitemap addresses are absolute, and they point to `https://vdmzo.com`.

## Changing styles.css or script.js

Pages load them as `styles.css?v=9` and `script.js?v=9` (and `story.js?v=9`, `security.js?v=9` on the security page). When you change either file, raise the number in every HTML file, including `404.html`. Otherwise returning visitors can get the new page with an old, cached stylesheet, and the layout breaks.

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

"Connect the dots" on this page is a demonstration with an invented company, and the page says so. It moves only when the visitor clicks, and nothing is "fixed" until they approve. The names and options are in the HTML, the step messages in `MESSAGES` in `script.js`. Without JavaScript the page shows four short capability blocks instead.

On the English page the story starts with who we are, then goes to the problem. `data-shots` on a story lists its frames in order, so a shot can be put between others without renaming files: `0 about/1-24 1-116` is the first frame, the 24 calm frames of "about us", then the rest. The Bulgarian page has no `data-shots` and runs through 0-116.

The first sections share one picture that follows the scroll: 117 frames of one camera shot, drawn on a canvas by `story.js`. `data-frames` on each section says which frames it runs through; the five captions at the end have one stop each, so the lights turn green on "You approve the fix". The order is: a calm server room, findings light up, the machine comes together and goes into its shelf, it connects to the findings, most turn out harmless, three are fixed, the room is calm again. Frame 0 is the same view as `server-room.webp`, so the start is sharp before the frames arrive. The texts are ordinary HTML. Without JavaScript, with reduced motion, with data saving on or on very low screens, the script does nothing and the sections look like the rest of the site.

After the story come the interactive parts, all run by `security.js`. They are on the English page only for now: the Bulgarian page keeps its five numbered steps and the "connect the dots" demonstration. A finished Bulgarian translation of the new parts is in the git history, in the commit before this note was added.


- **Nine stages** (`#process`): one stage open at a time, in a row on wide screens and from top to bottom on narrow ones. "Approve" is marked as the visitor's decision.
- **Simulation** (`#demo`): one invented finding from report to record. Every line is text in the HTML; the script only shows it step by step. It stops at the approval and cannot be moved past it without an answer. Do not add real vulnerabilities, addresses, companies or commands that look ready to copy.
- **Workspace** (`#workspace`): a product concept, labelled as one.
- **Integrations** (`#integrations`): all six are marked as planned. Change a label only when that integration really works, and do not suggest partnerships.
- **What stays inside** (`#private`): the intended design.

After these parts the page turns to how the product is built:

- **Second shot** (`#built`): the machine leaves its shelf and opens into two layers. The labels on the picture are the `.story-mark` elements; their `data-x` and `data-y` are places on the last frame.
- **Architecture** (`#architecture`): the platform is a solid frame that stays, the AI engine is a module plugged into it. On wide screens the diagram is built up while the text beside it scrolls. On narrow ones its parts stand between the texts, joined by one line that is the platform.
- **Where it can run** (`#deployment`): examples of sizes, not supported or certified hardware.

Keep these true: the engine recommends, a person approves, the platform executes. GPT-OSS, Qwen, Wazuh, Greenbone, logs and APIs are planned examples until they really work with the product. Do not write that every model fits, that every deployment is offline, or that all data always stays local: the wording is "designed for local-first deployment".

The invented numbers match across the page: 23 findings, of which 1 now, 4 this week and 18 can wait. Without JavaScript all stages, steps and findings are open and readable.
