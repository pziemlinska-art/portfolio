# Polina Ziemlinska — portfolio website

Plain HTML/CSS/JS, no build step. Hosted for free on GitHub Pages; works are edited in Pages CMS.

## Adding or editing works (the easy way)

1. Go to https://app.pagescms.org and sign in with GitHub.
2. Open this website's repository, then **Works** in the left menu.
3. Click **Add an entry** (at the bottom of the list), fill in title, year, medium, size, availability,
   upload photos and write the description. Leave an empty line between paragraphs.
4. Drag works up or down to change their order. Click **Save**.
5. About a minute later the website updates by itself.

Notes:
- The first photo of a work is the one shown in the grid; all photos appear when it's opened.
- You don't need to enter the photo's shape: the site measures it and applies the layout rule
  (a row of two never holds two vertical works) automatically.
- Section: "Paintings" (main grid) or "Drawing" (its own titled section below).
- Availability "Don't show (year only)" hides all sales info for that work.

## Where things live

- Works: `content/works.json` (edited by Pages CMS; editor settings in `.pages.yml`)
- Photos: `images/works/`
- Grid layout and sections (rows of 2 and 3, Drawing section): top of `js/works.js`
- Intro sentence on the Works page: `index.html`
- Bio, artist statement and CV: `about.html`
- Contact details: `contact.html`
- Page titles and descriptions for Google: the `<head>` of each HTML file
- Colours for light and dark mode: top of `css/style.css`

## Preview on your computer

Run `python3 serve.py` in this folder, then open http://localhost:8411.
(Opening `index.html` directly from Finder won't show the works, because they're loaded from a file.)
