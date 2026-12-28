# CRED CRM frontend working agreement

## Scope

- Work only on the requested frontend change. Leave backend files, API implementations, unrelated screens, environments and user changes untouched.
- Read README.md and inspect the relevant route, layout, feature and tests before editing. Implement one supplied screen at a time. Never infer business rules, endpoints, roles or extra pages from a screenshot.
- Keep mock mode enabled until API integration is explicitly requested. Never commit secrets, user records, tokens, build output or dependencies.

## Rules for every upcoming screen

Apply these rules automatically unless the user explicitly instructs otherwise.

- Prioritize high-quality UI, accurate design implementation and smooth interactions. Use reference images to guide layout, alignment, spacing, typography and visual styling. Preserve usability across screen sizes.
- Do not copy large numerical values or record counts from reference images. Use 10–15 realistic mock records per module, with only one or two pages of sample records. Calculate related KPIs, chart values and totals from the same mock data.
- Implement all relevant frontend interactions within the requested screen, including buttons, search, filters, dropdowns, modals and pagination.
- Keep the universal sidebar, header and content layout consistent across admin screens. Reuse existing components, styles and mock data.
- Preserve the current architecture and readiness for future backend integration. Avoid unnecessary API simulations, console logs, dependencies, excessive mock data and overengineering.
- Modify only task-related frontend files. Leave the backend untouched.
- Keep implementation updates and completion summaries concise.

## Architecture

- Use strict TypeScript and functional React components. Use PascalCase for components and types, camelCase for functions and variables, use-prefixed hooks, and feature-name.service.ts for services.
- Keep each feature under src/features. Keep feature-specific types, schemas, helpers and components local. Move reusable code into focused shared modules when needed. Prefer small, single-purpose functions and composition. Explain important decisions above the relevant logic.
- Register lazy child routes in src/app/routes.tsx and share paths from paths.ts. Reuse AdminLayout, feedback components and design tokens. Preserve existing navigation, behaviour and screen layouts. Scope feature CSS to avoid affecting siblings.
- Keep API calls in services using dataSource and the shared Axios client. Never import Axios into pages or call fetch from UI. Return the same typed shape from fixtures and remote adapters. Validate external data and map DTOs in the service.
- Own query keys, cancellation, cache invalidation and mutations in feature hooks. Use React Hook Form and Zod for forms. Handle pending, empty, failure and successful states where relevant.
- Use semantic elements, accessible names, keyboard focus and responsive layouts. Avoid fixed viewport assumptions and hiding overflow to mask defects.

## Before handoff

- Add focused tests for changed behaviour. Keep tests independent of live services. Check navigation, deep links, refresh and previously implemented screens affected by shared changes.
- Check the requested screen at laptop and desktop widths and a narrow viewport. Check for horizontal scrolling, clipped actions and overlap.
- Format affected files and run npm run check. Report changes, checks performed, limitations and any remaining integration assumptions. Update README.md when setup, structure or workflow changes.
