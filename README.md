# Anor Track

Développe pour le pool informatique de l’Agence des normes et de la qualité (Anor), antenne du littoral, une plate-forme de suivi des interventions par service, par type , par personnel et par équipement

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://anor-track-buddy.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5fa3e2d1-ca85-4ab6-aad2-caa9db66316a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Application desktop Windows (.exe) via Tauri

Ce projet peut être compilé en application de bureau Windows autonome grâce à [Tauri](https://tauri.app).

### Option A — build automatique (recommandé, aucune installation requise)

1. Poussez ce dépôt sur GitHub.
2. Dans **Settings → Secrets and variables → Actions**, ajoutez deux secrets :
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
3. Onglet **Actions** → workflow **"Build desktop app (Tauri)"** → **Run workflow**.
4. Une fois terminé, téléchargez l'artefact `anor-suivi-interventions-windows` : il contient l'installeur `.exe` (NSIS) et `.msi`.

### Option B — build local sur une machine Windows

Prérequis :
- [Node.js](https://nodejs.org) 20+
- [Rust](https://www.rust-lang.org/tools/install) (via `rustup`)
- [Microsoft Visual Studio C++ Build Tools](https://tauri.app/start/prerequisites/) (Desktop development with C++)
- [WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) (préinstallé sur Windows 10/11 à jour)

```sh
npm i
cp .env.example .env   # puis renseignez vos identifiants Supabase
npm run tauri:build
```

L'exécutable et l'installeur se trouvent ensuite dans :
`src-tauri/target/release/bundle/nsis/*.exe` (installeur) et
`src-tauri/target/release/` (binaire brut `.exe`).

### Développement / test de la version desktop

```sh
npm run tauri:dev
```

