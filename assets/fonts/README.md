# Local webfonts

## Mona Sans

[GitHub's v2.0.27 variable webfonts](https://github.com/github/mona-sans/tree/v2.0.27/fonts/webfonts/variable) cover Latin and extended Latin. Both files use [SIL OFL 1.1](mona-sans/OFL.txt) with the reserved name Mona. The table names the local files in `mona-sans/`. Each source link is the original WOFF2.

| File | Source | Version | Axes | Bytes | SHA-256 |
| --- | --- | --- | --- | ---: | --- |
| `MonaSans-2.027-Roman.woff2` | [Roman](https://raw.githubusercontent.com/github/mona-sans/v2.0.27/fonts/webfonts/variable/MonaSansVF%5Bopsz%2Cwght%5D.woff2) | 2.027 | opsz 0–100, wght 200–900 | 137252 | `62e40f6e14e5bbb97132b4513a4d97319ab6aaa46996cf46c7a9f357edadb662` |
| `MonaSans-2.027-Italic.woff2` | [Italic](https://raw.githubusercontent.com/github/mona-sans/v2.0.27/fonts/webfonts/variable/MonaSansVF-Italic%5Bwdth%2Copsz%2Cwght%5D.woff2) | 2.027 | wdth 75–125, opsz 0–100, wght 200–900 | 281436 | `ec496d04d5eb562acae2a5d60c3168719bb08d7d42b8228d56a28c2f486e3ee8` |

Air declares normal width for both faces. The narrower Roman build retains optical sizing. The upstream Italic without `wdth` pins optical size at zero and sets text wider. Keep the full Italic until an upstream width-free build preserves optical sizes and matches the current advances. Run `npm run fonts:sync` to verify both hashes.
