# Project Documentation

This document provides an overview of the FanNews project structure and key components.

## Table of Contents

1.  [Project Overview](#project-overview)
2.  [Directory Structure](#directory-structure)
    *   [`app/`](#app)
    *   [`components/`](#components)
    *   [`lib/`](#lib)
    *   [`public/`](#public)
    *   [`scripts/`](#scripts)
    *   [`supabase/`](#supabase)
3.  [Database Schema](#database-schema)
4.  [Key Files](#key-files)
5.  [AI-Driven Ingestion Workflow](#ai-driven-ingestion-workflow)

## Project Overview

FanNews is a Next.js application designed to aggregate and display news for sports fans. It features an **AI-driven, team-centric ingestion workflow** that automatically scrapes news articles from configured sources, validates their content, groups them by relevant themes using AI, generates consolidated summaries in Spanish, and stores them in a structured database.

## Directory Structure

### `app/`
This directory contains the main application routes and UI. It follows the Next.js App Router convention.
*   `favicon.ico`: The favicon for the application.
*   `globals.css`: Global CSS styles.
*   `layout.tsx`: The root layout for the application, defining the overall structure (e.g., header, footer).
*   `page.tsx`: The main landing page of the application.
*   `api/`: Contains API routes.
    *   `feed/route.ts`: API endpoint for fetching news feeds.
    *   `test-gemini/route.ts`: An API endpoint likely used for testing Gemini-related functionalities.
*   `news/[id]/page.tsx`: Dynamic route for displaying individual news articles.
*   **Removed**: `api/ingest-url/route.ts` (replaced by new ingestion workflow), `api/ephemeris-generation/route.ts` (obsolete), `ephemeris/[id]/page.tsx` (obsolete).

### `components/`
This directory houses reusable UI components, categorized for better organization.
*   `cards/`: Contains various card components.
    *   `NewsCard.tsx`: Card component for news articles.
    *   `PhotoOfDayCard.tsx`: Card component for a photo of the day feature.
*   `layout/`: Contains layout-specific components.
    *   `Header.tsx`: The application's header component.
*   `ui/`: Contains UI primitives and components, likely built using a UI library like Shadcn UI.
*   **Removed**: `cards/EphemerisCard.tsx` (obsolete).

### `lib/`
This directory contains utility functions, services, and configurations.
*   `aiService.ts`: Service for interacting with AI models (e.g., Gemini). **Updated** with `clusterArticlesByTheme` and `summarizeThemedArticles` functions, and `ArticleData` interface. Uses `gemini-2.5-flash` model.
*   `config.ts`: Application configuration settings.
*   `sanitize.ts`: Utility for sanitizing content.
*   `scrapingService.ts`: **New service** for fetching and parsing HTML content from URLs. Includes `getLinksFromSource` (now accepts `teamKey` and `keywords` for relevance filtering) and `getContentFromUrl`.
*   `sources.ts`: Defines news sources.
*   `supabaseService.ts`: Service for interacting with the Supabase database. **Updated** with `saveThemedArticle` and simplified `getOrCreateTeamId`.
*   `types.ts`: TypeScript type definitions.
*   `utils.ts`: General utility functions.
*   **Removed**: `htmlProcessor.ts` (functionality moved to `scrapingService.ts`), `mockFeed.ts` (obsolete).

### `public/`
This directory serves static assets.
*   `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`: SVG icons/logos.
*   `MVP doc.txt`: A document outlining the Minimum Viable Product.
*   `ejemplos.txt`: **New file** for user-provided error logs and examples.

### `scripts/`
Contains various scripts for development, testing, or data processing.
*   `cluster-and-ingest.ts`: **New main orchestrator script** for the AI-driven ingestion workflow. Fetches sources, scrapes, validates content, clusters by theme, summarizes, and saves to DB. Includes robust error handling and sequential processing.
*   `list_models.js`: Script to list available models.
*   `process_html.mjs`: Script for processing HTML content.
*   `setup-env.js`: Script for setting up environment variables.
*   `temp_ingest.mjs`, `temp_ingest.py`: Temporary scripts for data ingestion.
*   `test_genai.mjs`, `test-gemini.js`: Scripts for testing AI functionalities.
*   **Removed**: `ingest-sources.mjs` (replaced by `cluster-and-ingest.ts`).

### `supabase/`
Contains files related to Supabase integration.
*   `migrations/`: Contains database migration files.
    *   **Removed**: Migrations for `sports` and `ephemerides` tables.
    *   **Added**: Migrations for `themed_articles`, `original_article_links`, and `keywords` column in `sources` table.

## Database Schema

The database schema has been significantly updated to support the AI-driven ingestion workflow.

*   **`teams` table**: Stores information about sports teams.
    *   `id` (UUID, PK)
    *   `key` (TEXT, UNIQUE)
    *   `created_at` (TIMESTAMPTZ)
    *   `updated_at` (TIMESTAMPTZ)
    *   **Removed**: `sport_id` column.

*   **`sources` table**: Stores news sources for teams.
    *   `id` (UUID, PK)
    *   `name` (TEXT)
    *   `url` (TEXT, UNIQUE)
    *   `team_id` (UUID, FK to `teams`)
    *   `created_at` (TIMESTAMPTZ)
    *   `updated_at` (TIMESTAMPTZ)
    *   **Added**: `keywords` (TEXT[], stores an array of keywords for relevance filtering).

*   **`themed_articles` table**: Stores AI-generated summaries grouped by theme.
    *   `id` (UUID, PK)
    *   `title` (TEXT, the AI-identified theme)
    *   `summary` (TEXT, the consolidated AI summary in Spanish)
    *   `team_id` (UUID, FK to `teams`)
    *   `published_at` (TIMESTAMPTZ)
    *   `created_at` (TIMESTAMPTZ)
    *   `updated_at` (TIMESTAMPTZ)
    *   **Replaces**: The old `articles` table.

*   **`original_article_links` table**: Stores links to original articles that contributed to a `themed_article`.
    *   `id` (UUID, PK)
    *   `themed_article_id` (UUID, FK to `themed_articles`)
    *   `url` (TEXT)
    *   `source_name` (TEXT)
    *   `title` (TEXT, original article title)
    *   `created_at` (TIMESTAMPTZ)

*   **Removed**: `sports` table, `ephemerides` table, and the old `articles` table.

## Key Files

*   `.gitignore`: Specifies intentionally untracked files to ignore.
*   `components.json`: Configuration for UI components (e.g., Shadcn UI).
*   `env.example`, `env.local`: Environment variable examples and local overrides.
*   `eslint.config.mjs`: ESLint configuration for code linting.
*   `next.config.ts`: Next.js configuration file.
*   `package.json`: Project metadata and dependencies. **Updated** with `build:ingest` script and `ingest:sources` now runs the compiled script.
*   `package-lock.json`: Records the exact dependency tree.
*   `postcss.config.mjs`: PostCSS configuration.
*   `README.md`: Project README file.
*   `tsconfig.json`: TypeScript configuration file (main app).
*   `tsconfig.scripts.json`: **New TypeScript configuration** specifically for compiling standalone scripts (like `cluster-and-ingest.ts`) to JavaScript, outputting to `dist/`.

## AI-Driven Ingestion Workflow

The new ingestion process is orchestrated by `scripts/cluster-and-ingest.ts` and follows these steps:

1.  **Fetch Sources**: Retrieves all configured news sources from the `sources` table, including their associated `team.key` and `keywords`.
2.  **Team-Centric Processing**: Iterates through each unique team found in the sources. All subsequent steps are performed for articles relevant to that specific team.
3.  **Scrape Potential Links**: For each source URL, `lib/scrapingService.ts`'s `getLinksFromSource` function fetches up to `MAX_LINKS_PER_SOURCE` (currently 100) potential article links. This function now uses the `teamKey` and `keywords` to filter for relevance at the URL/link text level.
4.  **Content Validation**: Each potential link is visited, and its content is extracted using `lib/scrapingService.ts`'s `getContentFromUrl`. Links are considered valid articles only if their content length exceeds `MIN_CONTENT_LENGTH` (currently 500 characters). Up to `VALID_ARTICLES_PER_SOURCE` (currently 10) valid articles are collected per source. This process is sequential for stability.
5.  **AI Clustering**: All validated articles for the current team are passed to `lib/aiService.ts`'s `clusterArticlesByTheme` function. The AI identifies common themes across these articles and groups them.
6.  **AI Summarization**: For each identified theme, `lib/aiService.ts`'s `summarizeThemedArticles` function generates a single, consolidated summary in Spanish, synthesizing information from all articles within that theme.
7.  **Save to Database**: The AI-generated themed article (title, summary, team_id) is saved to the `themed_articles` table. All original links that contributed to this theme are saved to the `original_article_links` table, linked to the `themed_article`.
8.  **Robust Error Handling**: The entire process includes extensive `try/catch` blocks at team, source, link, and theme group levels to ensure the script continues processing even if individual operations fail. Global `unhandledRejection` and `uncaughtException` handlers are also in place for deep debugging.

This updated documentation reflects the current state and functionality of the FanNews project.
