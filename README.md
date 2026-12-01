# Meri portfolio website

- `index.html` : website
- `admin.html` : admin panel (saara content yahin se)

Koi build step nahi hai. Sirf HTML, CSS aur JavaScript.

---

## Part A: Abhi dekhna ho (preview mode)

1. Zip ko extract (unzip) karo.
2. `index.html` par double click karo.
3. Neeche "Open admin panel" par click karo aur content bhar ke dekho.

Chrome ya Edge use karo. Admin mein save kiya hua turant na dikhe to website refresh karo.

Preview mode mein sab kuch **sirf tumhare isi browser** mein save hota hai. Kisi aur ko nahi dikhega,
aur ye content Supabase mein apne aap transfer **nahi** hota. Isliye asli content Part B ke baad bharna.

---

## Part B: Supabase connect karna (ek baar)

1. https://supabase.com par free account banao, phir **New project**.
2. Project mein **SQL Editor** kholo. `supabase/setup.sql` ka poora text paste karo aur **Run** dabao.
3. **Authentication -> Users -> Add user -> Create new user**. Apni email aur strong password daalo
   ("Auto Confirm User" on rakho).
4. Wapas **SQL Editor** mein ye chalao (apni email daal kar):

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'YOUR_EMAIL_HERE' on conflict do nothing;
   ```

5. **Authentication** ki sign-in settings mein **"Allow new users to sign up" band** kar do.
6. Do cheezein copy karo:
   - **Project URL** (jaise `https://abcdxyz.supabase.co`), project ke **Connect** button ya Data API settings mein
   - **Publishable key** (`sb_publishable_...`), **Project Settings -> API Keys** mein
7. `js/config.js` kholo (Notepad chalega) aur dono values paste karo:

   ```js
   window.PORTFOLIO_CONFIG = {
     SUPABASE_URL: "https://abcdxyz.supabase.co",
     SUPABASE_KEY: "sb_publishable_xxxxx",
   };
   ```

**Important:** `sb_secret_...` ya `service_role` key kabhi mat daalna. Wo poore database ka master password hai.

---

## Part C: Online daalna (GitHub Pages, free)

1. GitHub par nayi **public** repository banao. Naam `tumharausername.github.io` rakhogi to link wahi ban jayega.
2. Is folder ki saari files upload karo (**Add file -> Upload files**). `index.html` sabse upar wale level par honi chahiye.
3. Repo **Settings -> Pages** -> Source: **Deploy from a branch** -> Branch: `main`, folder `/ (root)` -> Save.
4. Kuch minute baad:
   - Website: `https://tumharausername.github.io`
   - Admin: `https://tumharausername.github.io/admin.html`

`.github` folder hidden hota hai, upload mein reh sakta hai. Agar reh jaye to GitHub par **Add file -> Create new file**,
naam `.github/workflows/keepalive.yml` likho aur content paste kar do.

---

## Admin panel mein kya kahan hai

| Tab | Kya badalta hai |
|---|---|
| Profile | Naam, roles, intro, photo, resume, photo ke labels |
| About | Apne baare mein, counters on/off |
| Sections | Kisi section ko chhupana ya heading badalna |
| Projects / Skills / Achievements / Journey | Add, edit, delete, hide, upar-neeche karna |
| Contact and links | Email, phone, location, social links, message form |
| Messages | Website se aaye messages (email notification nahi aati, yahan check karna) |
| Settings | Default theme, background dots, tab title, backup, password |

Har form mein **Save** dabana zaroori hai, photo upload ke baad bhi.

---

## Colours badalne ho

`css/theme.css` ke upar wale hisse mein saare colours hain (light aur dark dono).

## Dikkat aaye to

- **"This account is not an admin"**: Part B ka step 4 dobara chalao, email bilkul same honi chahiye.
- **"Content could not be loaded"**: `config.js` ki values check karo. Supabase dashboard mein dekho project paused to nahi.
- **Project paused**: free Supabase kam activity wale project ko lagbhag 7 din mein pause kar deta hai. Dashboard se **Resume** karo.
  `keepalive.yml` roz ek request bhej kar isse rokne ki koshish karta hai (guarantee nahi). GitHub 60 din tak repo mein
  koi change na hone par ye schedule band kar sakta hai; **Actions** tab se dobara enable kar dena.
- **Password bhool gayi**: Supabase dashboard -> Authentication -> Users se reset karo.
- **Skill ka logo nahi dikha**: us skill mein apna logo upload kar do.

Website jo cheezein internet se leti hai: fonts (Google Fonts) aur skill logos (Devicon, jsDelivr).
