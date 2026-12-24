# Shahnaz Co. — Daily Facebook Page Auto-Post Setup Guide

Yeh system **GitHub Actions** ke zariye roz subah **11:00 AM PKT (Karachi time)** aap ke **Facebook Page** par automatically aik post (aur poster image) publish karta hai — **bilkul FREE**, bina kisi server ke!

> **Zaroori Security Note:** Apna Facebook password, Page ID, ya Access Token **kabhi kisi chat, file, ya code mein paste na karein.** Sirf GitHub ke encrypted **Secrets** mein daalein.

---

## Step 1: Facebook **Page** check karein
Meta (Facebook) API **personal profile** par auto-posting allow nahi karta — sirf **Facebook Page** par chalta hai.
- Agar aap ka Business Page already hai (e.g., *Shahnaz Co. Contractors*), uska **Page ID** note kar lein (*Page → About → Page Transparency → Page ID*).
- Agar Page nahi hai, to pehle 2 minute mein aik **Facebook Business Page** banayein.

---

## Step 2: Meta Developer App se Page Access Token banayein
1. Jayein: https://developers.facebook.com/apps/ → **Create App**
   - App type / use case: **Business** (ya *Manage everything on your Page*)
   - App name: `Shahnaz Co Auto Poster`
2. App create hone ke baad open karein **Graph API Explorer**: https://developers.facebook.com/tools/explorer/
3. Right side par:
   - **Meta App:** apni nayi app select karein
   - **User or Page:** **Get Page Access Token** click karein
   - Permissions add karein:
     - `pages_show_list`
     - `pages_read_engagement`
     - `pages_manage_posts`
   - **Generate Access Token** click karein aur apna Shahnaz Co. Page select karein.
4. **Long-Lived / Never-Expiring Token banayein (1 dafa setup):**
   - Access Token Debugger open karein: https://developers.facebook.com/tools/debug/accesstoken/
   - Apna token paste karke **Debug** → neeche **Extend Access Token** click karein (is se ~60 din ka long-lived user token milega).
   - Phir Graph API Explorer mein us extended token se `GET /me/accounts` call karein → result mein aap ke Page ke neeche jo `access_token` milega woh **non-expiring Page Access Token** hota hai!
   - *(Agar aapko professional System User token chahiye ho to Business Manager → System Users se bhi ban sakta hai.)*

---

## Step 3: GitHub Repository Secrets mein 2 keys add karein
1. Apne GitHub repo mein jayein:
   `https://github.com/anas20223/shahnazcontractors/settings/secrets/actions`
2. **New repository secret** click karein aur yeh **2 secrets** add karein:
   - Name: `FB_PAGE_ID` → Value: *(aap ka numeric Facebook Page ID)*
   - Name: `FB_PAGE_ACCESS_TOKEN` → Value: *(aap ka long-lived Page Access Token)*

---

## Step 4: Test & Activate karein
1. GitHub repo ke **Actions** tab mein jayein → left side se **Facebook Daily Auto-Post** select karein.
2. **Run workflow** click karein:
   - Pehle **`dry_run = true`** ke saath run karein → logs mein aap ko preview dikh jayega (Facebook par kuch post nahi hoga).
   - Phir **`dry_run = false`** ke saath run karein → **pehli real post** aap ke Facebook Page par publish ho jayegi aur `automation/state.json` automatically update ho jayega!
3. Uske baad **har roz 11:00 AM PKT** par agli post (Day 2, Day 3 … Day 30) **khud publish hoti rahegi**!

---

## Files in This Folder
| File | Kaam |
|---|---|
| `automation/posts.json` | 30 din ki ready English + Roman Urdu posts (Services + Hiring + Tips) |
| `automation/state.json` | Yaad rakhta hai ke agli kaun si post jaani hai (auto-updated) |
| `automation/post_to_facebook.py` | Python script jo Meta Graph API ke zariye post publish karta hai |
| `automation/media/promo-services.jpg` | Branded client-getting poster image |
| `automation/media/promo-hiring.jpg` | Branded "WE ARE HIRING" poster image |
| `automation/media/shahnaz_promo_reel.mp4` | 9:16 vertical promotional Reel (Urdu voiceover, Day 1 auto-post) |
| `.github/workflows/facebook-daily-post.yml` | Daily schedule (11:00 AM PKT) aur manual test runner |

---

## Daily Schedule / Text Edit Karna Ho To?
- **Timing change karne ke liye:** `.github/workflows/facebook-daily-post.yml` mein `'0 6 * * *'` edit karein (`PKT = UTC + 5`, maslan 7:00 PM PKT = `'0 14 * * *'`).
- **Address / Phone / Rate edit karne ke liye:** `automation/posts.json` edit karein.
- **Privacy Note:** Is folder mein koi CNIC, personal home address, ya bank account number shamil nahi hai — sirf public business contact (`+92 330-2738197`, `anas.engineering16@gmail.com`, DHA Phase-VII office) hai.
- **30 din ke baad:** `LOOP_QUEUE` default `true` hai, isliye Day 30 ke baad system khud Day 1 se dobara cycle shuru kar deta hai (aap jab chahein naye 30 posts daal sakte hain).
