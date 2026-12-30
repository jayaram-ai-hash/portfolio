# Jayaram Kabirath portfolio

## 1. Supabase
1. Create a project, open SQL Editor and run `supabase/schema.sql` once.
2. Authentication > Sign In / Providers: turn off new user sign-ups.
3. Authentication > Users: add your user (email + strong password).
4. Make it admin: `insert into admins select id from auth.users where email='you@example.com';`
5. Authentication > URL Configuration: set Site URL to your domain and add `https://YOUR-DOMAIN/admin` and `http://localhost:5173/admin` as redirect URLs.

## 2. Run locally (Node 20+)
Copy `.env.example` to `.env`, fill in the Project URL and anon (publishable) key. Never use the service_role key.

    npm install
    npm run build
    npm run dev

## 3. GitHub
    git init && git add . && git commit -m "Portfolio"
    git branch -M main
    git remote add origin https://github.com/YOU/portfolio.git
    git push -u origin main

Commit the `package-lock.json` created by npm install.

## 4. Vercel
Import the repo (preset: Vite), add the two `VITE_` variables, deploy. Then replace `YOUR-DOMAIN` in `public/robots.txt` and `public/sitemap.xml`.

## Updating content
Sign in at `/admin`. New items are hidden until you tick Published. Seeded services, packages and About start hidden. Set `featured` to `yes` to feature a project. Skill levels are optional text. Put achievements and education in Timeline with a category.
