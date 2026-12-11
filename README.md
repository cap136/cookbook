# 📖 Home Hub Cookbooks

A read-only reader for cookbooks shared from Home Hub (Kitchen → 📚 Cookbooks → 🔗 Share).

- `index.html?b=BOOK_ID&t=SHARE_KEY` opens one shared book: swipe through the cover, welcome page, contents, sections and recipe pages. 🖨️ Print / Save as PDF prints one page per sheet.
- The book data comes from the Home Hub Apps Script web app (`config.js`), only for books with a share link turned on.
- The reader itself (styles + `BookReader`) is the same as Home Hub's `BookReader.html`.

- 🖼️ **Image library** (owner): the shelf's 🖼️ Image library button (`?lib=1`) and ✏️ Decorate → 🖼️ Library. Pictures come from Home Hub's `Cookbook Images` tab: the 📷 Cookbook Images Drive folder (sub-folders = tags), uploads, and recipe link pictures. Use one as a page photo, a recipe photo or a book cover. Needs `CookbookImages.gs` + `Cookbooks.gs` v1.3 in Home Hub.
- ✂️ **Crop & zoom** (owner): in ✏️ Decorate, tap the cover photo or a recipe photo → ✂️ Crop & zoom, or ✎ a photo you added. Drag to move, pinch / slider / scroll wheel to zoom, pick a frame shape, fill the frame or show the whole photo. Saved with the book's decorations in Home Hub (no new Apps Script needed); the shelf uses the cover crop too.
- **Text effects** (owner, v4.6): in Edit, tap any text on a page (titles, recipe details, ingredients, steps, notes, headings, welcome words, contents) or words you added → **Effects**. Shadow, lift, 3D pop, glow, neon, highlight, gradient, outline only, plus an outline (thin / medium / thick, any color) that goes with any effect, and text color. **Use this look on every page** applies it to that kind of text across the whole book. Saved with the book's decorations in Home Hub (no new Apps Script needed).
- **Curved and wavy text** (owner, v4.7): in Effects, the **Curve** slider bends words into a smile or a rainbow arch, and **Wave** makes them wavy. Works on words you add and one-line page text (titles, headings, recipe details, recipe count, label), together with any other effect.
- **Pages scale as one** (v4.8): text, headings, photos, spacing and decorations all size from the page width, and every page keeps the same shape, so stickers stay in place on a phone, a computer or in print.
- **Photos save to GitHub, not Drive** (v4.9): photos added from a phone or computer (Photo tool and Image library upload) are made smaller and saved in this repository's `photos/` folder, like Visuals Studio. Connect GitHub once per device (Photo → GitHub settings); it reuses the Teacher Dash key when that key can write here. The key stays on the device.
- **Clipart** (Dec 10, 2026): `clipart/` holds 1,067 cute 3D clipart pictures (Microsoft Fluent Emoji 3D, MIT license, see `clipart/LICENSE.txt`), one PNG per picture named like `Sponge.png`. Home Hub's chore icon picker (Clipart tab) loads them from https://cap136.github.io/cookbook/clipart/. A backup zip is in Dropbox → 15 Home Hub.
