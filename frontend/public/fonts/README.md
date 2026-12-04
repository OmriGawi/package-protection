# Fonts

Self-hosted for the entry page (`/welcome`) only; the work screens keep Heebo.
Each family is split into a Hebrew and a Latin subset by `unicode-range`
(`src/pages/welcome.css`), so a page fetches only the subsets it renders.

| Files | Family | Licence |
|---|---|---|
| `FrankRuhlLibre-300-900-*.woff2` | Frank Ruhl Libre (variable, 300–900) | SIL Open Font License 1.1 |
| `IBMPlexSansHebrew-{400,500,600}-*.woff2` | IBM Plex Sans Hebrew | SIL Open Font License 1.1 |

Both are distributed through Google Fonts, where these subsets came from:
https://fonts.google.com/specimen/Frank+Ruhl+Libre and
https://fonts.google.com/specimen/IBM+Plex+Sans+Hebrew. The licence text is at
https://openfontlicense.org. The OFL allows bundling and serving the fonts with
this app; it does not allow selling the font files on their own.
