# Linea documentation

The public documentation site for [Linea](https://github.com/linea-org/linea),
built with Next.js and Fumadocs and deployed on Vercel.

It has no workspace dependencies and installs on its own.

## Develop

```bash
pnpm install
pnpm dev          # http://localhost:3002
```

Copy `.env.example` to `.env` to enable the docs assistant and hosted search.
Without these settings the site still builds and serves content, and Ask Linea
says it is unavailable.

## Checks

CI runs exactly these on every push and pull request:

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Content

Pages live in `content/docs` as MDX. Add new pages to the nearest `meta.json`
so navigation order stays explicit. See the
[contributing guide](content/docs/guides/contributing.mdx) for conventions.

Pages follow the Diátaxis sections in `content/docs`: a getting-started
tutorial, how-to guides, reference, and explanation. The reference links to
the OpenAPI document and route reference in `linea-org/linea` by GitHub URL.

## Ask Linea

The assistant needs three things. Production reads them from the Vercel project,
not from `.env`.

- **Usage limit:** `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` of an
  Upstash Redis database. Use the standard token, not the read-only one.
- **Model:** one provider key. `DOCS_AI_MODEL` picks the model:

  | Key                 | `DOCS_AI_MODEL`                                                                   |
  | ------------------- | --------------------------------------------------------------------------------- |
  | `GROQ_API_KEY`      | `openai/gpt-oss-120b`, `openai/gpt-oss-20b`                                       |
  | `OPENAI_API_KEY`    | `gpt-5`, `gpt-5-mini`, `gpt-4.1`, `gpt-4o`                                        |
  | `ANTHROPIC_API_KEY` | `claude-opus-5`, `claude-sonnet-5`, `claude-fable-5`, `claude-haiku-4-5-20251001` |
  | `XAI_API_KEY`       | `grok-4.5`                                                                        |

  If it is empty, the first key that is set decides, in this order:
  `gpt-5-mini`, `claude-haiku-4-5-20251001`, `openai/gpt-oss-20b`, `grok-4.5`.
  To add a model, add it to `lib/ai-registry.ts`.

- **Search:** the index below. Without it, or when it is empty or unreachable,
  the assistant searches the pages by word.

Each question makes one search and one model call. When the model fails, the
log has a line that starts with `Ask Linea:` with the provider's status and
code.

## Search index

Ask Linea searches the docs by meaning with Upstash Vector. Create the index
with one of Upstash's embedding models, not with custom dimensions, because the
docs are sent as text.

Put `UPSTASH_VECTOR_REST_URL` and `UPSTASH_VECTOR_REST_TOKEN` in `.env`, then
run:

```bash
pnpm ingest
```

It sends every page and API operation to a new namespace and prints the
`DOCS_VECTOR_NAMESPACE` value to deploy. Run it again when the docs change.
Settings that are already in the environment are used instead of `.env`.

## API reference

The API pages are built from `openapi/openapi.json`, a copy of
`docs/openapi.json` in `linea-org/linea`. To update it, replace the file and set
`openapiCommit` in `lib/openapi.ts` to the commit it came from.

## License

[Apache License 2.0](LICENSE).
