# Arun K Divakaran — Photography

A static photography portfolio designed for GitHub Pages. No Supabase or paid backend is required.

## Publish with GitHub Pages
1. Upload the contents of this folder (not the outer folder) to the root of your public GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select **main** and **/(root)**, then Save.

## Add photographs
1. Open the repository and open the `photos` folder.
2. Choose **Add file → Upload files**, upload optimized JPG/WebP images, and commit the changes.
3. Open `photos.json`, choose Edit, and add an entry for each uploaded image. Example:

```json
[
  { "title": "Misty morning", "src": "photos/misty-morning.webp" },
  { "title": "Kingfisher", "src": "photos/kingfisher.jpg" }
]
```

Keep valid JSON: use double quotes, commas between entries, and no comma after the final entry. The image path must match the exact filename, including capitalization. Commit changes. GitHub Pages will update the gallery automatically.

## Important notes
- This is a GitHub-only static site. The repository is the owner/admin upload area; there is no public website login or upload form.
- Anyone can view and download images in a public repository. Do not upload private photographs.
- GitHub is not unlimited photo storage. Keep images optimized, avoid large originals, and check current GitHub repository/file limits and acceptable-use policies before uploading many images.
- Never place a GitHub personal access token or password in HTML or JavaScript.
