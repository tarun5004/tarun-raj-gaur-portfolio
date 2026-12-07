# Tarun Raj Gaur Portfolio

The site consists of static HTML, CSS, JavaScript, and image assets. Serve this directory from any static host. For local development, run `python -m http.server 3000` from this directory.

## Project previews

Project preview images are saved locally so they appear immediately and continue to display if a demo is asleep or blocks embedding. The image links directly to the project. AgentForge and Collabify show architecture diagrams based on their repository documentation. Flash Sale Engine shows its checked-in storefront prototype.

To add or refresh a preview, capture the public page with Playwright and save it under `assets/projects/`. For a page that renders without interaction, a basic capture command is:

```sh
npx playwright screenshot --viewport-size="1400,880" --wait-for-time=2000 "https://your-project.example/" "assets/projects/project-name.jpg"
```

Check the saved image for the expected project view. Use its local path and an accurate caption in the project's `figure` in `index.html` and the matching case study. Point the image link and demo button to the working public URL.

The projects and pull-request lists reflect the public GitHub profile at build time. The skills listed come from the portfolio and project repositories.

## Contact

The contact launcher and form live in `contact.js`. The form prepares an email draft or copies the message locally. The site never posts form entries to a server. The WhatsApp link is also in the homepage’s Contact section as a plain link.

## Community publishing

Readers visit `/community`, and `/community/studio` lets anyone create a profile and publish an article or suggestion. The browser keeps the private editing session. A different browser can create a new profile but cannot manage an existing one.

Set the server-side `DATABASE_URL` to the Supabase Postgres transaction pooler connection string. The application initializes its own `portfolio_community` schema on first connection. Set `COMMUNITY_SITE_URL` to the public origin if it differs from the production alias. Profiles, compressed photos, and posts are stored in Postgres. Photos are resized and compressed in the browser before uploading. The server accepts JPEG, PNG, and WebP and keeps a 1 MB profile-photo limit and 2 MB cover-photo limit as a fallback. Published posts have stable shareable URLs.
