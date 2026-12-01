# Adity Kumari | Portfolio

My personal portfolio website with its own admin panel. All content (profile, projects, skills, achievements, journey and contact details) is managed from the browser, with no code changes.

**Live site:** https://aditykumari1702.github.io

![HTML5](https://img.shields.io/badge/HTML5-15130f?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS-2148b0?logo=css&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-15130f?logo=javascript&logoColor=F7DF1E)
![Supabase](https://img.shields.io/badge/Supabase-202a22?logo=supabase&logoColor=3ECF8E)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-2148b0?logo=github&logoColor=white)

## Features

### Website

- Two themes: **light** (beige, cream, blue and black) and **dark** (sage green and cream)
- Hero section with an arched photo frame, typing animation for roles and a resume button
- Sections for About, Skills, Projects, Achievements, Journey and Contact
- Skill logos added automatically for common tools
- Project cards with screenshots, tech tags, live and code links, and a video popup for YouTube or Vimeo demos
- Timeline that fills with colour while scrolling
- Contact form that saves messages to the database
- Responsive layout for phone, tablet and desktop
- Animations switch off for visitors who prefer reduced motion

### Admin panel

- Email and password login, with automatic logout after 30 minutes without activity
- Add, edit, delete, hide and reorder entries
- Upload photos, project screenshots, logos and a PDF resume
- Show, hide or rename any section
- Read and manage messages from the contact form
- Choose the default theme, tab title and search description
- Download a backup and change the password

## Tech stack

| Part | Tool |
|---|---|
| Front end | HTML, CSS and plain JavaScript (no framework, no build step) |
| Database | Supabase (PostgreSQL) |
| Login | Supabase Auth |
| File storage | Supabase Storage |
| Hosting | GitHub Pages |
| Fonts and logos | Google Fonts, Devicon |

## Project structure

```
.
├── index.html              # Public website
├── admin.html              # Admin panel
├── css/
│   ├── theme.css           # Colours and shared styles
│   ├── site.css            # Website styles
│   └── admin.css           # Admin panel styles
├── js/
│   ├── config.js           # Supabase URL and public key
│   ├── common.js           # Shared helpers
│   ├── store.js            # Data layer (Supabase or preview mode)
│   ├── site.js             # Website logic
│   └── admin.js            # Admin panel logic
├── supabase/
│   └── setup.sql           # Tables, security rules and storage
└── .github/workflows/
    └── keepalive.yml       # Daily request to keep the database active
```

## Run it locally

```bash
git clone https://github.com/aditykumari1702/aditykumari1702.github.io.git
cd aditykumari1702.github.io
```

Open `index.html` in Chrome or Edge. There is nothing to install.

**Preview mode:** if both values in `js/config.js` are empty, the site stores everything in your browser and the admin panel opens without a login. Use it to try changes without touching the live data.

> With the keys filled in, a local copy connects to the **live database**.

## Set up your own copy

1. Create a project on [Supabase](https://supabase.com).
2. Open the **SQL Editor**, paste the contents of `supabase/setup.sql` and run it.
3. Go to **Authentication → Users → Add user**, create your user and keep **Auto Confirm User** on.
4. Make that user an admin by running this in the SQL Editor:

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'YOUR_EMAIL_HERE'
   on conflict do nothing;
   ```

5. In the Authentication settings, turn off **Allow new users to sign up**.
6. Add your project URL and **publishable** key to `js/config.js`:

   ```js
   window.PORTFOLIO_CONFIG = {
     SUPABASE_URL: "https://YOUR_PROJECT_ID.supabase.co",
     SUPABASE_KEY: "sb_publishable_...",
   };
   ```

7. Push the files to a public GitHub repository.
8. Go to **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`.

> **Never** put a secret key (`sb_secret_...`) or `service_role` key in this repository.

## Using the admin panel

Open `/admin.html` on your site and log in. Press **Save** after every change, including uploads.

| Tab | What it manages |
|---|---|
| Profile | Name, greeting, roles, introduction, photo, resume and photo labels |
| About | About text and counters |
| Sections | Visibility and headings of each section |
| Projects | Project details, images and links |
| Skills | Skills, groups and custom logos |
| Achievements | Awards and certificates |
| Journey | Education and experience timeline |
| Contact and links | Contact details, social links and the message form |
| Messages | Messages sent by visitors |
| Settings | Default theme, background dots, tab title, footer, backup and password |

Content changes appear on the website after a refresh. Only code changes need a push.

## Database

| Table | Stores |
|---|---|
| `settings` | A single row with profile, contact and display settings |
| `items` | Projects, skills, achievements and journey entries |
| `messages` | Contact form messages |
| `admins` | Users allowed to edit content |

Uploaded files go to the `media` storage bucket (maximum 5 MB per file).

## Security

- Row Level Security is enabled on all four tables
- Visitors can read published content and send messages, but cannot read messages or edit anything
- Only users listed in `admins` can change content or upload files
- Contact messages are length limited, with a limit of 30 per hour in total
- Uploaded files are public to anyone who has the link
- The publishable key is meant to be public; access is controlled by the database rules

## Customise

All colours for both themes are at the top of `css/theme.css`.

## Troubleshooting

| Problem | Fix |
|---|---|
| "Preview mode" label on the live site | Check both values in `js/config.js` |
| "This account is not an admin" | Run step 4 of the setup again with the same email |
| "Content could not be loaded" | Check `js/config.js`, and resume the Supabase project if it is paused |
| Change not visible | Press **Save**, then hard refresh with `Ctrl + Shift + R` |
| Skill logo missing | Upload a logo for that skill |
| Forgot password | Reset it from the Supabase dashboard |

Free Supabase projects can pause after about a week of low activity. The daily workflow tries to prevent this but cannot guarantee it. GitHub disables scheduled workflows in public repositories after 60 days without repository activity; enable it again from the **Actions** tab.

## Author

**Adity Kumari** · [GitHub](https://github.com/aditykumari1702)
