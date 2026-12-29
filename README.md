# jbradbury.com

Clean static portfolio homepage for **jbradbury.com**, showcasing apps created in Google AI Studio and hosted with GitHub Pages under **https://github.com/jbradburys-pi**.

## Add or Update Apps

All apps live in a single simple array in **`src/data/apps.js`**:

```js
export const apps = [
  {
    name: '[App Name]',
    description: '[Short 1-sentence description]',
    link: '[Your AI Studio link or GitHub repo URL]',
  },
];
```

You can edit `src/data/apps.js` directly, or click **Manage Apps** on the live site to add entries in your browser and click **Export apps.js** to download the updated file.

## Instant GitHub Pages Deployment

1. Push this repository to `https://github.com/jbradburys-pi/<repo-name>` on the `main` branch.
2. Open **Settings → Pages** in GitHub and set **Source** to **GitHub Actions**.
3. `.github/workflows/deploy.yml` builds `dist/` and deploys automatically on every push to `main`.

## Custom Domain (`jbradbury.com`)

`public/CNAME` is already set to `jbradbury.com`. Add these DNS records at your registrar:

| Type  | Name  | Value                     |
| ----- | ----- | ------------------------- |
| A     | `@`   | `185.199.108.153`         |
| A     | `@`   | `185.199.109.153`         |
| A     | `@`   | `185.199.110.153`         |
| A     | `@`   | `185.199.111.153`         |
| CNAME | `www` | `jbradburys-pi.github.io` |

Enable **Enforce HTTPS** in GitHub **Settings → Pages** after DNS propagates.
