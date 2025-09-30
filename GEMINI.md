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
3.  [Key Files](#key-files)

## Project Overview

FanNews is a Next.js application designed to aggregate and display news for sports fans. It allows users to define news sources and automatically ingests articles, summarizes them using AI, and stores them in a database.

## Directory Structure

### `app/`
This directory contains the main application routes and UI. It follows the Next.js App Router convention.
*   `favicon.ico`: The favicon for the application.
*   `globals.css`: Global CSS styles.
*   `layout.tsx`: The root layout for the application, defining the overall structure (e.g., header, footer).
*   `page.tsx`: The main landing page of the application.
*   `api/`: Contains API routes.
    *   `feed/route.ts`: API endpoint for fetching news feeds.
    *   `ingest-url/route.ts`: API endpoint for ingesting a single news article from a URL.
    *   `test-gemini/route.ts`: An API endpoint likely used for testing Gemini-related functionalities.
*   `news/[id]/page.tsx`: Dynamic route for displaying individual news articles.

### `components/`
This directory houses reusable UI components, categorized for better organization.
*   `cards/`: Contains various card components.
    *   `NewsCard.tsx`: Card component for news articles.
    *   `PhotoOfDayCard.tsx`: Card component for a photo of the day feature.
*   `layout/`: Contains layout-specific components.
    *   `Header.tsx`: The application's header component.
*   `ui/`: Contains UI primitives and components, likely built using a UI library like Shadcn UI.

### `lib/`
This directory contains utility functions, services, and configurations.
*   `aiService.ts`: Service for interacting with AI models (e.g., Gemini).
*   `config.ts`: Application configuration settings.
*   `htmlProcessor.ts`: Utility for processing HTML content.
*   `sanitize.ts`: Utility for sanitizing content.
*   `sources.ts`: Defines news sources.
*   `supabaseService.ts`: Service for interacting with the Supabase database.
*   `types.ts`: TypeScript type definitions.
*   `utils.ts`: General utility functions.

### `public/`
This directory serves static assets.
*   `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`: SVG icons/logos.
*   `MVP doc.txt`: A document outlining the Minimum Viable Product.

### `scripts/`
Contains various scripts for development, testing, or data processing.
*   `ingest-sources.mjs`: A script to fetch all news from the configured sources in the database and ingest them.
*   `list_models.js`: Script to list available models.
*   `process_html.mjs`: Script for processing HTML content.
*   `setup-env.js`: Script for setting up environment variables.
*   `temp_ingest.mjs`, `temp_ingest.py`: Temporary scripts for data ingestion.
*   `test_genai.mjs`, `test-gemini.js`: Scripts for testing AI functionalities.

### `supabase/`
Contains files related to Supabase integration.
*   `migrations/`: Contains database migration files that define the schema for tables like `teams`, `articles`, and `sources`.

## Key Files

*   `.gitignore`: Specifies intentionally untracked files to ignore.
*   `components.json`: Configuration for UI components (e.g., Shadcn UI).
*   `env.example`, `env.local`: Environment variable examples and local overrides.
*   `eslint.config.mjs`: ESLint configuration for code linting.
*   `next.config.ts`: Next.js configuration file.
*   `package.json`: Project metadata and dependencies. Includes the `ingest:sources` script for running the source ingestion process.
*   `package-lock.json`: Records the exact dependency tree.
*   `postcss.config.mjs`: PostCSS configuration.
*   `README.md`: Project README file.
*   `tsconfig.json`: TypeScript configuration file.