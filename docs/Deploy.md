---
layout: default
title: "Deployment"
---

# Deployment

You can use react-admin with Vite.js, Next.js, Remix, or any other React platform. Each of these platforms has its own way to deploy your application:

- [Vite deployment guide](https://vite.dev/guide/static-deploy.html)
- [Next.js deployment guide](https://nextjs.org/docs/pages/getting-started/deploying)
- [Remix deployment guide](https://remix.run/docs/en/main/guides/deployment)

The general principles are the same. This tutorial explains how to deploy your React-admin application with [`create-react-admin`](./CreateReactAdmin.md) (powered by Vite.js).

## Building The Single Page Application

React-admin uses the [Single Page Applications](./Architecture.md#single-page-application) architecture. It means that your app can be bundled as a single JavaScript file and served by a simple static web server.

In an application initialized with `create-react-admin`, you can run the `build` command to compile your application:

```sh
npm run build
# or
yarn build
```

This creates a few files in the `dist` directory. Let's have a look to what's in there:

```tree
dist/
  ├ assets/
  │  └ index-F74jyUxd.js
  ├ favicon.ico
  ├ index.html
  └ manifest.json
```

The entry point is `index.html`. It contains a `<script>` tag that loads the app from the `assets` directory. 

To deploy your application, you just need to serve this `dist` directory with all URLs handled by `index.html`.

There are multiple ways to do so, let's see a few of them.

## Deploying To GitHub Pages

[GitHub Pages](https://pages.github.com) can serve static assets from a GitHub repository. You can automate the build step by setting up a [GitHub Actions](https://github.com/features/actions) workflow.

First, [configure the source of your GitHub Pages to GitHub Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-with-a-custom-github-actions-workflow).

Then, initialize a new workflow in `.github/workflows/deploy.yml` with the following content:

```yaml
name: Build and deploy

on:
  push:
    branches:
      - main

jobs:
  build:
    name: Build the single-page application
    runs-on: ubuntu-latest
    environment: github-pages
    steps:
      # Pull the latest version of the application.
      - uses: actions/checkout@v4

      # Setup NodeJS tools.
      - uses: actions/setup-node@v4
        with:
          node-version: lts/*
      - name: Enable corepack to use latest stable yarn
        run: corepack enable

      # Build the React-admin application.
      - name: Build
        run: yarn build
        
      # Upload the built application as a GitHub Pages artifact.
      - name: Upload static files as artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: dist/

  deploy:
    name: Deploy to GitHub Pages
    runs-on: ubuntu-latest
    needs: build
      
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}

    # Grant GITHUB_TOKEN the permissions required to make a Pages deployment
    permissions:
      pages: write      # to deploy to Pages
      id-token: write   # to verify the deployment originates from an appropriate source

    steps:
      # Deploy the GitHub Pages artifact.
      - name: Deploy artifact to GitHub Pages
        uses: actions/deploy-pages@v4
```

This workflow will run every time you push or merge something in the main branch of your repository. You can find the URL of the deployed website in `Settings > Pages` in your GitHub repository.

## Deploying to Cloudflare

You can host a react-admin application on [Cloudflare Workers](https://developers.cloudflare.com/workers/static-assets/get-started/), which serves [static assets](https://developers.cloudflare.com/workers/static-assets/) directly from Cloudflare's network and supports automatic Vite setup and Git-connected builds. If you already run a Cloudflare Pages project, see [Cloudflare Pages](#cloudflare-pages) below or the [Pages to Workers migration guide](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/).

### Cloudflare Workers

The fastest way to configure and deploy a `create-react-admin` (Vite) app to Cloudflare Workers is with the [`cf` CLI](https://developers.cloudflare.com/cf/) (use the latest patch of a supported Node.js LTS release).

#### Quick Start with the `cf` CLI

Install `cf` and run automatic project setup in your application directory:

```sh
npm install --global cf@latest
cf init .
```

For a Vite 7+ project (such as apps created with `create-react-admin`), `cf init .` detects Vite, installs `cf` and `@cloudflare/vite-plugin`, updates `vite.config.ts`, adds a `"deploy": "cf deploy"` script to `package.json`, and generates [`cloudflare.config.ts`](https://developers.cloudflare.com/cf/projects/cloudflare-config/) with single-page application routing enabled.

Check that `.cloudflare/` is in `.gitignore` so generated builds and types are not committed.

Test your app locally in the Workers runtime. Then stop the development server, sign in to Cloudflare, and deploy:

```sh
cf dev
cf auth login
cf deploy
```

**Tip**: If your project uses Vite 6 or earlier, or you prefer to deploy the prebuilt `dist` directory without the Vite plugin, skip `cf init .` and run `npm run build` followed by `cf deploy ./dist`.

#### Customizing `cloudflare.config.ts`

`cf init .` generates a typed [`cloudflare.config.ts`](https://developers.cloudflare.com/cf/projects/cloudflare-config/) file for you. If you customize your Worker settings or use client-side history routing (such as `createBrowserRouter`), verify that `assets.notFoundHandling` is set to `"single-page-application"` so unmatched routes fall back to `index.html`:

```ts
import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "my-react-admin-app",
    compatibilityDate: "2026-12-06",
    assets: {
      notFoundHandling: "single-page-application",
    },
  },
});
```

**Tip**: `create-react-admin` configures `base: "./"` in `vite.config.ts` by default, which works with react-admin's default `HashRouter`. If you switch to `createBrowserRouter` (see [Routing](./Routing.md#using-another-routing-strategy)), set `base: "/"` in `vite.config.ts` so nested URLs such as `/posts/1` resolve bundled assets from `/assets/`.

#### Continuous Deployment

You have two options to deploy automatically on every push:

- **Git-connected Workers Builds**: In the Cloudflare dashboard, go to **Workers & Pages > Create application**, connect your GitHub or GitLab repository, and set the deploy command to `npx cf deploy` for a project initialized with `cf init .`. To enable previews for non-production branches, use `npx cf previews deploy` as the preview command. Both commands build the app. See the [Workers Builds documentation](https://developers.cloudflare.com/workers/ci-cd/builds/).
- **GitHub Actions**: Commit your `cloudflare.config.ts`, add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` under `Settings > Secrets and variables > Actions` in your GitHub repository (see [Use `cf` in CI](https://developers.cloudflare.com/cf/ci/)), and create `.github/workflows/deploy.yml`:

```yaml
name: Build and deploy

on:
  push:
    branches:
      - main

jobs:
  deploy:
    name: Deploy to Cloudflare Workers
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: lts/*

      - name: Install dependencies
        run: npm ci

      - name: Build
        run: npx cf build

      - name: Deploy to Cloudflare Workers
        run: npx cf deploy --prebuilt
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
```

For a prebuilt `dist` directory without `@cloudflare/vite-plugin` or a local `cf` installation, use `npm run build` followed by `npx cf@latest deploy ./dist`.

### Cloudflare Pages

To deploy to [Cloudflare Pages](https://pages.cloudflare.com/), you need to have a [Cloudflare](https://www.cloudflare.com/) account. First, retrieve your account ID from Cloudflare, the documentation on how to retrieve it is available on the [Cloudflare documentation](https://developers.cloudflare.com/fundamentals/account/find-account-and-zone-ids/)

Then, create a new API token from your [Cloudflare Profile page](https://dash.cloudflare.com/profile/api-tokens):

- First click on `Create Token`
- Then on the `Edit Cloudflare Workers` template
- Select your organization inside the `Account Resources`
- Select `All Zones` for `Zone Resources`
- Then `Continue to Summary`
- Then `Create Token`.

More information on how to create an API token is available on the [Cloudflare documentation](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/).

To create a new Cloudflare Page App, go to your Cloudflare dashboard, then on `Compute (workers) > Workers & Pages > Create > Pages tab`. Create a new pages from direct upload, enter your project name and then click on `Create Project`, then go back to the `Compute page`.

![Create a New Cloudflare Pages App](./img/Deploy-Cloudflare-Pages.png)

Once you have configured your API token and retrieved your Account ID, you can setup the following secrets in your repository by going to `Settings > Secrets and variables > Actions` on your GitHub repository:

```sh
# Your Cloudflare API token
CLOUDFLARE_API_TOKEN=

# Your Cloudflare Account ID
CLOUDFLARE_ACCOUNT_ID=

# The Cloudflare Pages project name
CLOUDFLARE_PROJECT_NAME=
```

Once your project has been configured, initialize a new workflow in your repository `.github/workflows/deploy.yml` with the following content:

```yml
name: Build and deploy

on:
  push:
    branches:
      - main

jobs:
  build:
    name: Build the single-page application
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: lts/*

      - name: Install dependencies
        run: npm install

      - name: Build
        run: npm run build

      - name: Upload dist folder as an artifact
        uses: actions/upload-artifact@v4
        with:
          name: dist
          path: dist

  deploy:
    name: Deploy to Cloudflare
    runs-on: ubuntu-latest
    needs: build

    permissions:
      contents: read
      deployments: write

    steps:
      - name: Download prebuilt admin
        uses: actions/download-artifact@v4
        with:
          name: dist
          path: dist

      - name: Display structure of downloaded files
        run: ls -R

      - name: Deploy artifact to Cloudflare
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          command: pages deploy dist --project-name=${{ secrets.CLOUDFLARE_PROJECT_NAME }}
          gitHubToken: ${{ secrets.GITHUB_TOKEN }}
```

Now, each time your code is pushed to the `main` branch, GitHub will automatically deploy your app to your Cloudflare Pages.
