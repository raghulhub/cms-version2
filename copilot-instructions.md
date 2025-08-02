
## Major Features

Contract Upload & Management:
Users can securely upload new provider-payor contracts (PDF, DOCX, etc.), track document versions, and manage metadata (expiration dates, renewal terms, signatures).

Tagging & Organization:
Contracts can be tagged with relevant attributes (e.g., payor, service line, region, status) for easy retrieval and audit readiness.

Search Payor Policies:
Rapid full-text and semantic search enables users to find payor policies and clauses across contracts, reducing compliance risks and time spent on manual review.

Scan & Search Contract Details:
Extraction and display of key contract details using automated document processing facilitate understanding of negotiated terms.

Embedding Generation:
Upon contract upload, document contents are processed and embeddings are automatically generated and stored (via pgvector) to enable advanced semantic search.

Security & Compliance:
Data privacy, user access controls, audit trails, and compliance with regulations (e.g., HIPAA) are prioritized throughout the application.

## Project Overview

This repository contains a full-stack web application with a modern and scalable architecture:
- **Frontend:** React JS with Tailwind CSS for component styling.
- **Middleware/API Layer:** FastAPI (Python) for robust asynchronous APIs.
- **Backend Databases:**
  - **MongoDB:** For transactional and operational data.
  - **PostgreSQL + pgvector:** For storage and querying of vector embeddings.

## General Coding Guidelines

- Strictly follow the started coding style found in initial project files.
- After each code execution and in the final version, add thorough and clear comments throughout your code to ensure it’s understandable for collaborators and future maintainers.
- Consistently use industry standard coding guidelines for each technology stack.
- Write clean, readable, and maintainable code.
- All commits and merges should be accompanied by informative messages summarizing the key changes or enhancements.

## Frontend: React JS + Tailwind CSS

- **Component Design:**
  - Use functional components and React hooks as default.
  - Break down larger components into small, single-responsibility units.
  - Use meaningful and descriptive names for components, props, and state.
  - Destructure props for cleaner code.
  - Enforce prop-types/type-checking for all components.
- **Project Structure:**
  - Organize files by feature or domain.
  - Keep UI logic, business logic, and API access code separated.
- **Styling:**
  - Use Tailwind CSS utility classes rather than inline or custom CSS.
  - Extend and maintain custom themes and design tokens in `tailwind.config.js` for project-wide consistency.
  - Keep markup clean; avoid chaining excessive utility classes in a single element.
  - Use responsive and accessibility (a11y) classes from Tailwind.
- **Formatting & Linting:**
  - Enforce Prettier and ESLint (with React-specific and Tailwind plugins enabled).
  - Use single quotes and semicolons where applicable.
- **Testing:**
  - Write unit tests for all significant components using Jest and React Testing Library or equivalent.
- **Performance:**
  - Avoid unnecessary re-renders and prop-drilling; use context where needed.
- **Best Practice References**[1][2][3][4].

## Middleware: Python FastAPI

- **Project Structure:**
  - Organize code with clear separation for routers, services, models, dependencies, and schemas.
  - Stick to modular design and single-responsibility principle in all functions and classes.
- **Asynchronous Programming:**
  - Use `async def` for endpoints wherever possible; await IO operations.
- **Type Hints & Validation:**
  - Leverage Python type hints rigorously to improve self-documentation and enable FastAPI’s automatic docs.
  - Rely on Pydantic models for data validation and serialization.
- **Dependency Injection:**
  - Always use FastAPI’s dependency injection system (`Depends`).
- **Error Handling:**
  - Use structured exception handling (with FastAPI’s HTTPException) and provide meaningful, secure error messages.
  - Avoid leaking sensitive error details in production.
- **Security:**
  - Implement authentication and authorization mechanisms for all sensitive endpoints.
- **Testing:**
  - Write tests using pytest and FastAPI’s TestClient.
- **Documentation:**
  - Document all endpoints with meaningful OpenAPI docstrings.
- **Best Practice References**[5].

## Databases

### MongoDB (Transactional DB)

- Use transactions only when needed; keep transaction logic short and narrowly scoped.
- Index fields used frequently in transactional queries.
- Enable and use retryable writes for resilience.
- Use optimistic concurrency controls for concurrent transactions.
- Use batch/bulk operations for efficiency.
- Test transaction flows for error and rollback scenarios.
- Monitor transaction performance and avoid long-running operations[6].

### PostgreSQL + pgvector (Embeddings)

- Store vector data using pgvector extension.
- Use proper indexes (HNSW, IVFFlat) for ANN search where datasets are large.
- Optimize index parameters (e.g., `lists`, `probes`) based on dataset size and search requirements.
- For queries, ensure that the correct index paths and conditions are used; always examine query plans.
- Normalize vectors where possible, and prefer inner product for similarity when possible for speed.
- Integrate vector search with SQL queries for richer results[7][8][9][10].

## Tailwind CSS

- Use and extend the project `tailwind.config.js` for theme consistency and design tokens.
- Prefer semantic class names and avoid duplications.
- Remove unused styles with PurgeCSS or Tailwind’s built-in tree-shaking.
- Group utility classes meaningfully in markup.
- Always ensure cross-device responsiveness by using Tailwind’s built-in responsive utilities.
- Keep style customizations in config rather than inline or scattered custom CSS[3][4].

## General/Collaboration

- Write clear, detailed comments explaining “why” and “how,” not just “what.”
- All public APIs/routes and non-trivial modules should include at least one block docstring explaining purpose, inputs, and outputs.
- Include example env/sample files for configuration and .env safety.
- Follow consistent commit message conventions (`feat:`, `fix:`, `docs:`, etc.).
- Document set-up and deployment steps in the main README.
- Ensure that all code is peer-reviewed before merging to main.

**For Copilot:** When generating or reviewing code, always prefer code clarity, maintainability, and security. Stick to these guidelines by default, and when in doubt, align outputs with the started project code style and these best practices.

This instructions file can be adjusted and expanded as your project evolves.

[1][2][5][6][7][8][3][9][10][4]

[1] https://www.tatvasoft.com/blog/reactjs-best-practices/
[2] https://www.turing.com/kb/writing-clean-react-code
[3] https://dev.to/hexa-home/best-practices-for-writing-code-in-tailwind-css-19lg
[4] https://tailgrids.com/blog/tailwind-css-best-practices-and-performance-optimization
[5] https://technostacks.com/blog/mastering-fastapi-a-comprehensive-guide-and-best-practices/
[6] https://moldstud.com/articles/p-mastering-mongodb-transactions-best-practices-for-complex-transactions
[7] https://dev.to/shiviyer/performance-tips-for-developers-using-postgres-and-pgvector-l7g
[8] https://www.crunchydata.com/blog/pgvector-performance-for-developers
[9] https://learn.microsoft.com/en-us/azure/postgresql/flexible-server/how-to-optimize-performance-pgvector
[10] https://severalnines.com/blog/vector-similarity-search-with-postgresqls-pgvector-a-deep-dive/
[11] https://www.freecodecamp.org/news/best-practices-for-react/
[12] https://react.dev/reference/rules
[13] https://fireart.studio/blog/9-react-best-practices-to-improve-your-react-code/
[14] https://docs.github.com/en/enterprise-cloud@latest/copilot/how-tos/custom-instructions/adding-repository-custom-instructions-for-github-copilot?tool=webui
[15] https://legacy.reactjs.org/docs/design-principles.html
[16] https://www.codecademy.com/article/build-a-fast-api-powered-api-with-python-in-minutes
[17] https://www.mongodb.com/resources/products/capabilities/performance-best-practices-transactions-and-read-write-concerns
[18] https://www.yugabyte.com/blog/postgresql-pgvector-getting-started/
[19] https://docs.github.com/copilot/customizing-copilot/adding-custom-instructions-for-github-copilot
[20] https://github.com/xfiveco/react-coding-standards
[21] https://github.com/zhanymkanov/fastapi-best-practices
[22] https://www.mongodb.com/docs/manual/core/transactions/
[23] https://www.tigerdata.com/blog/postgresql-as-a-vector-database-using-pgvector
[24] https://code.visualstudio.com/docs/copilot/copilot-customization
[25] https://www.mindbowser.com/react-codebase-review-checklist/
[26] https://postgresql.us/events/pgconfnyc2024/sessions/session/1862/slides/172/pgvector_best_practices_pgconfnyc2024.pdf
[27] https://github.com/pgvector/pgvector
[28] https://daily.dev/blog/tailwind-css-basics-for-beginners
[29] https://www.enterprisedb.com/blog/what-is-pgvector
[30] https://tailwindcss.com/docs/theme
[31] https://tailwindcss.com/docs/utility-first
[32] https://tailwindcss.com
[33] https://tailwindcss.com/docs/responsive-design
[34] https://tailwindcss.com/docs/adding-custom-styles
[35] https://www.uxpin.com/studio/blog/tailwind-best-practices/
[36] https://evilmartians.com/chronicles/5-best-practices-for-preventing-chaos-in-tailwind-css