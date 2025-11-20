## Module Resolution Issue

There is a recurring issue in this project regarding module resolution. The Next.js application and the TypeScript scripts (in the `scripts/` directory) have conflicting requirements for module imports.

- The Next.js application expects extension-less imports (e.g., `import { myFunction } from './myFile'`).
- The TypeScript compiler (`tsc`), when configured with modern module systems like `NodeNext`, requires file extensions in relative imports (e.g., `import { myFunction } from './myFile.js'`).

To resolve this, the project has been configured to use CommonJS modules, which allows for extension-less imports in both the Next.js app and the scripts. This is achieved by:

1.  Removing `"type": "module"` from `package.json`.
2.  Setting `"module": "CommonJS"` and `"moduleResolution": "node"` in the `tsconfig.scripts.json` file.
3.  Ensuring all relative imports in the `lib/` and `scripts/` directories are extension-less.

This is the Gemini CLI. We are setting up the context for our chat.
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
6.  [Vercel Cron Jobs](#vercel-cron-jobs)
7.  [Data Maintenance](#data-maintenance)

## Project Overview

FanNews is a Next.js application designed to aggregate and display news for sports fans. It features an **AI-driven, team-centric ingestion workflow** that automatically scrapes news articles from configured sources, validates their content, groups them by relevant themes using AI, generates consolidated summaries in Spanish (in both short and long formats), and stores them in a structured database.

## Directory Structure

### `app/`
This directory contains the main application routes and UI. It follows the Next.js App Router convention.
*   `favicon.ico`: The favicon for the application.
*   `globals.css`: Global CSS styles.
*   `layout.tsx`: The root layout for the application. **Updated** to use a wider `max-w-7xl` container and includes the `ThemeProvider` for light/dark mode.
*   `page.tsx`: The main landing page of the application. **Updated** to feature a new layout with a main featured article and a grid for other news.
*   `api/`: Contains API routes.
    *   `feed/route.ts`: API endpoint for fetching news feeds. **Updated** with new logic to select the featured article: from the most recent day, it selects the article with the most sources.
    *   `ingest/route.ts`: A secure API endpoint that triggers the main AI-driven ingestion and processing workflow. Intended to be called by a trusted process or CRON job.
    *   `check-quarantined/route.ts`: A secure API endpoint for a CRON job. It checks the health of quarantined news sources and automatically reactivates them if they are back online.
    *   `cleanup/route.ts`: A secure API endpoint to purge old data from the database.
*   `news/[id]/page.tsx`: Dynamic route for displaying individual news articles. **Updated** to fetch data directly from `lib/supabaseService.ts` and correctly handles asynchronous `params` as per Next.js 15+ standards.
*   **Removed**: `api/ingest-url/route.ts`, `api/ephemeris-generation/route.ts`, `ephemeris/[id]/page.tsx`, `api/test-gemini/route.ts`.

### `components/`
This directory houses reusable UI components.
*   `cards/`: Contains various card components.
    *   `NewsCard.tsx`: Card component for news articles. **Updated** with a cleaner, more modern design, removing shadows and improving content organization.
*   `layout/`: Contains layout-specific components.
    *   `Header.tsx`: The application's header component. **Updated** to include the `ThemeSwitcher` button.
    *   `ThemeProvider.tsx`: A client component that wraps the `next-themes` provider to enable light/dark mode.
*   `ui/`: Contains UI primitives and components.
*   `ThemeSwitcher.tsx`: A client component that renders a button to toggle between light and dark themes.
*   **Removed**: `cards/EphemerisCard.tsx`.

### `lib/`
This directory contains utility functions, services, and configurations.
*   `aiService.ts`: Service for interacting with AI models. **Updated**: `clusterArticlesByTheme` prompt is now stricter to avoid generic articles and includes logic to filter out logo images. `summarizeThemedArticles` now generates a JSON object with a `fullSummary` (a single, objective paragraph) and a `shortSummary` (a single, concise sentence). The `generateContentWithGemini` function includes a retry mechanism for API stability. The `filterRelevantArticles` prompt now includes article content for more accurate filtering. The `extractRelevantLinksFromHtml` function's HTML content limit has been increased from 15,000 to 50,000 characters to improve link discovery. The `teamKeywords` parameter was removed as it was unused. The `clusterArticlesByTheme` function now includes fallback logic for image selection: it prioritizes valid, non-generic images, but will use any available image as a fallback if no valid ones are found.
*   `config.ts`: Application configuration settings.
*   `sanitize.ts`: Utility for sanitizing content.
*   `scrapingService.ts`: Service for fetching and parsing HTML content. **Updated**: Import paths for local modules (`aiService`) have been corrected. Type annotations for Cheerio elements (`cheerio.Cheerio<any>` replaced with `cheerio.Cheerio<Element>` and `import { Element } from 'domhandler';`) have been updated for better type safety.
*   `sources.ts`: Defines news sources.
*   `supabaseService.ts`: Service for interacting with Supabase. **Updated**: `saveThemedArticle` now saves both short and full summaries. Added `getThemedArticleWithOriginals` for the detail page. The `saveThemedArticle` function has been significantly refactored. It now checks for existing themed articles (by title and team ID) before insertion. If an article already exists, it updates its details (summary, image, embedding, updated timestamp) and adds any new original links to it. If no existing article is found, a new one is created. This prevents duplicate themed articles and ensures new links are associated with existing themes. The unused `fetchError` variable was removed. The `OriginalArticleLink` interface has been updated to include `rawContent`, and the `saveThemedArticle` and `addArticlesToTheme` functions now store this `rawContent` in the database.
*   `types.ts`: TypeScript type definitions. **Updated** to include `shortSummary` in the `GroupedNewsItem` type.
*   `utils.ts`: General utility functions.
*   **Removed**: `htmlProcessor.ts`, `mockFeed.ts`.

### `public/`
This directory serves static assets.
*   `_ejemplos.txt`: This file is now used for storing commented-out code examples. Its content was cleared and restored with updated examples where `JSON.stringify` was removed from AI prompts, a log from a failed migration was added and then cleared.

### `scripts/`
Contains various scripts for development and data processing.
*   `cluster-and-ingest.ts`: Main orchestrator script for the ingestion workflow. **Updated** to handle the new two-summary structure from the AI service. It now also passes the `rawContent` of original articles to `supabaseService.ts` for storage.
*   **Removed**: `recover-sources.ts` and other temporary test scripts.

### `supabase/`
Contains files related to Supabase integration.
*   `migrations/`: Contains database migration files.
    *   **Added**: `20250929100007_add_short_summary_to_articles.sql`.
    *   **Added**: `20250929100014_add_unique_constraint_to_themed_articles.sql` (Adds a unique constraint on `(title, team_id)` to the `themed_articles` table to prevent duplicate themed articles.)
    *   **Added**: `20250929100015_add_raw_content_to_original_article_links.sql` (Adds a `raw_content` TEXT column to the `original_article_links` table to store the full text of each original article.)
    *   **Added**: `20251107100000_alter_find_similar_theme_function.sql` (Drops and recreates the `find_similar_theme` function to include `published_at` in its return signature, preventing errors when changing function return types).

## Database Schema

The database schema has been significantly updated.

*   **`themed_articles` table**: Stores AI-generated summaries.
    *   `id` (UUID, PK)
    *   `title` (TEXT)
    *   `summary` (TEXT, the full, detailed AI summary)
    *   **`short_summary` (TEXT, new column for a brief preview summary)**
    *   `team_id` (UUID, FK to `teams`)
    *   `published_at` (TIMESTAMPTZ)

*   **`original_article_links` table**: Stores links to original articles.
    *   `id` (UUID, PK)
    *   `themed_article_id` (UUID, FK to `themed_articles`)
    *   `url` (TEXT)
    *   `source_name` (TEXT)
    *   `title` (TEXT)

## AI-Driven Ingestion Workflow

The ingestion process is orchestrated by `scripts/cluster-and-ingest.ts`.

1.  **Fetch Sources**: Retrieves all configured news sources.
2.  **Team-Centric Processing**: Iterates through each team.
3.  **Scrape & Validate**: Scrapes all potential article links from each source. After fetching the content of each link, it uses an improved AI prompt (which now includes the article's content) to filter for articles that are truly relevant to the team.
4.  **AI Clustering**: Groups validated articles using a strict thematic prompt.
5.  **AI Summarization**: **Updated** - For each theme, the AI now generates a JSON object with both a `shortSummary` (for previews) and a `fullSummary` (for detail pages).
6.  **Save to Database**: **Updated** - The script saves the themed article, including both the short and full summaries, to the `themed_articles` table.
7.  **Robust Error Handling**: The process includes `try/catch` blocks and an automatic retry mechanism for the AI service calls.

## Vercel Cron Jobs

This project uses Vercel Cron Jobs for automated tasks. The configuration is stored in `vercel.json`. Due to the limitations of the Vercel Hobby plan, each job can only run once per day.

*   **News Ingestion (`/api/ingest`)**:
    *   **Schedule**: Runs once daily at 1 PM (13:00).
    *   **Purpose**: Triggers the complete AI-driven workflow to scrape, validate, cluster, summarize, and save new articles.

*   **Quarantine Check (`/api/check-quarantined`)**:
    *   **Schedule**: Runs once daily at 2 AM (02:00).
    *   **Purpose**: Checks if any news sources previously marked as "quarantined" (offline) are back online. If a source is healthy, it gets reactivated automatically.

## Data Maintenance

### Article Purging

To keep the database size manageable and optimize costs, a data purge mechanism has been implemented.

*   **Endpoint**: `POST /api/cleanup`
*   **Authentication**: Requires the `CRON_SECRET` as a Bearer token for authorization.
*   **Action**: Deletes all themed articles (and their associated original links) that are older than 30 days from their publication date.
*   **Usage**: This endpoint can be called manually or configured as a periodic cron job to ensure regular database cleanup.

This updated documentation reflects the current state and functionality of the FanNews project.

### Deduplication Strategy (Semantic Search)

To address the issue of duplicate themed articles being created for the same underlying news event, a semantic deduplication strategy has been implemented:

1.  **Semantic Similarity Search:** Before a new themed article is created, its generated embedding (derived from the theme title and short summary) is used to query the database for existing themed articles that are semantically similar. This is achieved using a PostgreSQL RPC function `find_similar_theme`.
2.  **Dynamic Similarity Threshold:** The `SIMILARITY_THRESHOLD` in `lib/supabaseService.ts` has been set to `0.8` to allow for more aggressive merging of similar themes.
3.  **Merging Logic:**
    *   If a sufficiently similar existing theme is found, the new original articles are added to that existing theme.
    *   The existing theme's `summary`, `short_summary`, `image_url`, and `updated_at` timestamp are updated with the information from the newly ingested articles. This ensures the theme remains current and incorporates the latest available details.
4.  **New Theme Creation:** If no sufficiently similar theme is found, a new themed article is created in the database.

**Files Modified:**

*   `lib/supabaseService.ts`:
    *   Refactored `saveThemedArticle` to implement the semantic similarity search and merging logic.
## Module Resolution Issue

There is a recurring issue in this project regarding module resolution. The Next.js application and the TypeScript scripts (in the `scripts/` directory) have conflicting requirements for module imports.

- The Next.js application expects extension-less imports (e.g., `import { myFunction } from './myFile'`).
- The TypeScript compiler (`tsc`), when configured with modern module systems like `NodeNext`, requires file extensions in relative imports (e.g., `import { myFunction } from './myFile.js'`).

To resolve this, the project has been configured to use CommonJS modules, which allows for extension-less imports in both the Next.js app and the scripts. This is achieved by:

1.  Removing `"type": "module"` from `package.json`.
2.  Setting `"module": "CommonJS"` and `"moduleResolution": "node"` in the `tsconfig.scripts.json` file.
3.  Ensuring all relative imports in the `lib/` and `scripts/` directories are extension-less.

This is the Gemini CLI. We are setting up the context for our chat.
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
6.  [Vercel Cron Jobs](#vercel-cron-jobs)
7.  [Data Maintenance](#data-maintenance)

## Project Overview

FanNews is a Next.js application designed to aggregate and display news for sports fans. It features an **AI-driven, team-centric ingestion workflow** that automatically scrapes news articles from configured sources, validates their content, groups them by relevant themes using AI, generates consolidated summaries in Spanish (in both short and long formats), and stores them in a structured database.

## Directory Structure

### `app/`
This directory contains the main application routes and UI. It follows the Next.js App Router convention.
*   `favicon.ico`: The favicon for the application.
*   `globals.css`: Global CSS styles.
*   `layout.tsx`: The root layout for the application. **Updated** to use a wider `max-w-7xl` container and includes the `ThemeProvider` for light/dark mode.
*   `page.tsx`: The main landing page of the application. **Updated** to feature a new layout with a main featured article and a grid for other news.
*   `api/`: Contains API routes.
    *   `feed/route.ts`: API endpoint for fetching news feeds. **Updated** with new logic to select the featured article: from the most recent day, it selects the article with the most sources.
    *   `ingest/route.ts`: A secure API endpoint that triggers the main AI-driven ingestion and processing workflow. Intended to be called by a trusted process or CRON job.
    *   `check-quarantined/route.ts`: A secure API endpoint for a CRON job. It checks the health of quarantined news sources and automatically reactivates them if they are back online.
    *   `cleanup/route.ts`: A secure API endpoint to purge old data from the database.
*   `news/[id]/page.tsx`: Dynamic route for displaying individual news articles. **Updated** to fetch data directly from `lib/supabaseService.ts` and correctly handles asynchronous `params` as per Next.js 15+ standards.
*   **Removed**: `api/ingest-url/route.ts`, `api/ephemeris-generation/route.ts`, `ephemeris/[id]/page.tsx`, `api/test-gemini/route.ts`.

### `components/`
This directory houses reusable UI components.
*   `cards/`: Contains various card components.
    *   `NewsCard.tsx`: Card component for news articles. **Updated** with a cleaner, more modern design, removing shadows and improving content organization.
*   `layout/`: Contains layout-specific components.
    *   `Header.tsx`: The application's header component. **Updated** to include the `ThemeSwitcher` button.
    *   `ThemeProvider.tsx`: A client component that wraps the `next-themes` provider to enable light/dark mode.
*   `ui/`: Contains UI primitives and components.
*   `ThemeSwitcher.tsx`: A client component that renders a button to toggle between light and dark themes.
*   **Removed**: `cards/EphemerisCard.tsx`.

### `lib/`
This directory contains utility functions, services, and configurations.
*   `aiService.ts`: Service for interacting with AI models. **Updated**: `clusterArticlesByTheme` prompt is now stricter to avoid generic articles and includes logic to filter out logo images. `summarizeThemedArticles` now generates a JSON object with a `fullSummary` (a single, objective paragraph) and a `shortSummary` (a single, concise sentence). The `generateContentWithGemini` function includes a retry mechanism for API stability. The `filterRelevantArticles` prompt now includes article content for more accurate filtering. The `extractRelevantLinksFromHtml` function's HTML content limit has been increased from 15,000 to 50,000 characters to improve link discovery. The `teamKeywords` parameter was removed as it was unused. The `clusterArticlesByTheme` function now includes fallback logic for image selection: it prioritizes valid, non-generic images, but will use any available image as a fallback if no valid ones are found.
*   `config.ts`: Application configuration settings.
*   `sanitize.ts`: Utility for sanitizing content.
*   `scrapingService.ts`: Service for fetching and parsing HTML content. **Updated**: Import paths for local modules (`aiService`) have been corrected. Type annotations for Cheerio elements (`cheerio.Cheerio<any>` replaced with `cheerio.Cheerio<Element>` and `import { Element } from 'domhandler';`) have been updated for better type safety.
*   `sources.ts`: Defines news sources.
*   `supabaseService.ts`: Service for interacting with Supabase. **Updated**: `saveThemedArticle` now saves both short and full summaries. Added `getThemedArticleWithOriginals` for the detail page. The `saveThemedArticle` function has been significantly refactored. It now checks for existing themed articles (by title and team ID) before insertion. If an article already exists, it updates its details (summary, image, embedding, updated timestamp) and adds any new original links to it. If no existing article is found, a new one is created. This prevents duplicate themed articles and ensures new links are associated with existing themes. The unused `fetchError` variable was removed. The `OriginalArticleLink` interface has been updated to include `rawContent`, and the `saveThemedArticle` and `addArticlesToTheme` functions now store this `rawContent` in the database.
*   `types.ts`: TypeScript type definitions. **Updated** to include `shortSummary` in the `GroupedNewsItem` type.
*   `utils.ts`: General utility functions.
*   **Removed**: `htmlProcessor.ts`, `mockFeed.ts`.

### `public/`
This directory serves static assets.
*   `_ejemplos.txt`: This file is now used for storing commented-out code examples. Its content was cleared and restored with updated examples where `JSON.stringify` was removed from AI prompts, a log from a failed migration was added and then cleared.

### `scripts/`
Contains various scripts for development and data processing.
*   `cluster-and-ingest.ts`: Main orchestrator script for the ingestion workflow. **Updated** to handle the new two-summary structure from the AI service. It now also passes the `rawContent` of original articles to `supabaseService.ts` for storage.
*   **Removed**: `recover-sources.ts` and other temporary test scripts.

### `supabase/`
Contains files related to Supabase integration.
*   `migrations/`: Contains database migration files.
    *   **Added**: `20250929100007_add_short_summary_to_articles.sql`.
    *   **Added**: `20250929100014_add_unique_constraint_to_themed_articles.sql` (Adds a unique constraint on `(title, team_id)` to the `themed_articles` table to prevent duplicate themed articles.)
    *   **Added**: `20250929100015_add_raw_content_to_original_article_links.sql` (Adds a `raw_content` TEXT column to the `original_article_links` table to store the full text of each original article.)
    *   **Added**: `20251107100000_alter_find_similar_theme_function.sql` (Drops and recreates the `find_similar_theme` function to include `published_at` in its return signature, preventing errors when changing function return types).

## Database Schema

The database schema has been significantly updated.

*   **`themed_articles` table**: Stores AI-generated summaries.
    *   `id` (UUID, PK)
    *   `title` (TEXT)
    *   `summary` (TEXT, the full, detailed AI summary)
    *   **`short_summary` (TEXT, new column for a brief preview summary)**
    *   `team_id` (UUID, FK to `teams`)
    *   `published_at` (TIMESTAMPTZ)

*   **`original_article_links` table**: Stores links to original articles.
    *   `id` (UUID, PK)
    *   `themed_article_id` (UUID, FK to `themed_articles`)
    *   `url` (TEXT)
    *   `source_name` (TEXT)
    *   `title` (TEXT)

## AI-Driven Ingestion Workflow

The ingestion process is orchestrated by `scripts/cluster-and-ingest.ts`.

1.  **Fetch Sources**: Retrieves all configured news sources.
2.  **Team-Centric Processing**: Iterates through each team.
3.  **Scrape & Validate**: Scrapes all potential article links from each source. After fetching the content of each link, it uses an improved AI prompt (which now includes the article's content) to filter for articles that are truly relevant to the team.
4.  **AI Clustering**: Groups validated articles using a strict thematic prompt.
5.  **AI Summarization**: **Updated** - For each theme, the AI now generates a JSON object with both a `shortSummary` (for previews) and a `fullSummary` (for detail pages).
6.  **Save to Database**: **Updated** - The script saves the themed article, including both the short and full summaries, to the `themed_articles` table.
7.  **Robust Error Handling**: The process includes `try/catch` blocks and an automatic retry mechanism for the AI service calls.

## Vercel Cron Jobs

This project uses Vercel Cron Jobs for automated tasks. The configuration is stored in `vercel.json`. Due to the limitations of the Vercel Hobby plan, each job can only run once per day.

*   **News Ingestion (`/api/ingest`)**:
    *   **Schedule**: Runs once daily at 1 PM (13:00).
    *   **Purpose**: Triggers the complete AI-driven workflow to scrape, validate, cluster, summarize, and save new articles.

*   **Quarantine Check (`/api/check-quarantined`)**:
    *   **Schedule**: Runs once daily at 2 AM (02:00).
    *   **Purpose**: Checks if any news sources previously marked as "quarantined" (offline) are back online. If a source is healthy, it gets reactivated automatically.

## Data Maintenance

### Article Purging

To keep the database size manageable and optimize costs, a data purge mechanism has been implemented.

*   **Endpoint**: `POST /api/cleanup`
*   **Authentication**: Requires the `CRON_SECRET` as a Bearer token for authorization.
*   **Action**: Deletes all themed articles (and their associated original links) that are older than 30 days from their publication date.
*   **Usage**: This endpoint can be called manually or configured as a periodic cron job to ensure regular database cleanup.

This updated documentation reflects the current state and functionality of the FanNews project.

### Deduplication Strategy (Semantic Search)

To address the issue of duplicate themed articles being created for the same underlying news event, a semantic deduplication strategy has been implemented:

1.  **Semantic Similarity Search:** Before a new themed article is created, its generated embedding (derived from the theme title and short summary) is used to query the database for existing themed articles that are semantically similar. This is achieved using a PostgreSQL RPC function `find_similar_theme`.
2.  **Dynamic Similarity Threshold:** The `SIMILARITY_THRESHOLD` in `lib/supabaseService.ts` has been set to `0.8` to allow for more aggressive merging of similar themes.
3.  **Merging Logic:**
    *   If a sufficiently similar existing theme is found, the new original articles are added to that existing theme.
    *   The existing theme's `summary`, `short_summary`, `image_url`, and `updated_at` timestamp are updated with the information from the newly ingested articles. This ensures the theme remains current and incorporates the latest available details.
4.  **New Theme Creation:** If no sufficiently similar theme is found, a new themed article is created in the database.

**Files Modified:**

*   `lib/supabaseService.ts`:
    *   Refactored `saveThemedArticle` to implement the semantic similarity search and merging logic.
    *   Corrected the RPC function call from `find_similar_themed_articles` to `find_similar_theme`.
    *   Adjusted the `SIMILARITY_THRESHOLD` to `0.8`.
    *   Ensured that when merging, the existing theme's `summary`, `short_summary`, `image_url`, and `updated_at` are updated.
*   `scripts/cluster-and-ingest.ts`: Updated to align with the refactored `saveThemedArticle` function, removing previous logic for handling unclustered articles and simplifying the call to `saveThemedArticle`.
*   `app/api/ingest/route.ts`: Updated to reflect the changes in `lib/supabaseService.ts` and `scripts/cluster-and-ingest.ts`, ensuring correct imports and ingestion flow for the API endpoint.

### Time-based Clustering and User Preferences

To prevent articles from being grouped into very old themes, a time-based constraint was added to the deduplication logic.

1.  **3-Day Limit:** When performing a semantic search for a similar theme, the system now also checks the `published_at` date of the found theme. An incoming article will only be merged if the existing theme is less than 3 days old.
2.  **New Theme Creation:** If the most similar theme is older than 3 days, the system will ignore the match and create a new themed article to ensure content remains fresh and relevant.

**Files Modified:**

*   `lib/supabaseService.ts`:
    *   The `saveThemedArticle` function was updated to include the 3-day date check before merging articles into an existing theme.
*   `supabase/migrations/20251107100000_alter_find_similar_theme_function.sql`:
    *   A new migration was created to update the `find_similar_theme` PostgreSQL function.
    *   The function was modified to `DROP` and `CREATE` itself, which is necessary to alter its return signature to include the `published_at` column.

### Efemerides Feature & App Restructuring

A new "Efemerides" (historical events) feature has been implemented, along with a restructuring of the application's navigation and page layout.

**New Features:**

1.  **Efemerides**: A system to display historical River Plate events (matches, births, titles) for every day of the year.
    *   **Data Source**: A JSON file (`public/efemerides.json`) containing 366 mock events.
    *   **API**: A new endpoint `GET /api/efemerides` to fetch events, supporting date filtering.
    *   **UI**: A dedicated `EfemeridesCard` component with type-based styling (gradients and icons).

2.  **Page Restructuring**:
    *   **Home (`/`)**: Redesigned to show a "Featured Article", a preview of 2 recent news items, and the "Efemeride of the Day". Includes a "View More" button linking to the full feed.
    *   **Feed (`/feed`)**: A new dedicated page for the full list of news articles.
    *   **Efemerides (`/efemerides`)**: A new page allowing users to browse historical events by date with a calendar-like navigation.

3.  **Navigation**:
    *   The `Header` component now includes navigation links for **Home**, **Feed**, and **Efemérides**.

**Files Created/Modified:**

*   `app/api/efemerides/route.ts`: [NEW] API endpoint for fetching efemerides.
*   `components/cards/EfemeridesCard.tsx`: [NEW] Component for displaying historical events.
*   `app/feed/page.tsx`: [NEW] Full news feed page.
*   `app/efemerides/page.tsx`: [NEW] Efemerides browsing page.
*   `app/page.tsx`: [MODIFIED] Transformed into the new Home page layout.
*   `components/layout/Header.tsx`: [MODIFIED] Added navigation links.

**User Preferences:**

*   A new operational constraint has been noted: The agent should not use `npm`, `npx`, or `git` commands. The user will handle all package management, database migrations, and version control operations manually.