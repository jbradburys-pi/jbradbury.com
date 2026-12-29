# jbradbury.com

Indie arcade and AI lab homepage for **jbradbury.com**, deployed via GitHub Pages under **https://github.com/jbradburys-pi**.

## Add or Update Apps

All apps live in **`src/data/apps.js`**:

```js
export const apps = [
  {
    name: 'Orbital Tow — Vector Thrust',
    category: 'Arcade & Physics',
    status: 'Published',
    tags: ['Physics', 'Vector', 'Space'],
    description: 'Retro vector-thrust arcade game about piloting a tug ship.',
    link: '',
  },
];
```

You can also click **Manage Apps** on the live page to add/edit entries locally and click **Export apps.js** to save the updated file.

## GitHub Pages & Custom Domain (`jbradbury.com`)

`.github/workflows/deploy.yml` builds and publishes `dist/` automatically on pushes to `main`. `public/CNAME` is set to `jbradbury.com`, and DNS records are inside the collapsible **Hosting & DNS** drawer at the bottom of the site.
