# PodcastDataAPI Node.js / TypeScript library

The official client for [PodcastDataAPI](https://podcastdataapi.com): podcast and episode metadata from publishers' RSS feeds, transcripts, and full-text search. Typed, no runtime dependencies.

API documentation: [podcastdataapi.com/documentation](https://podcastdataapi.com/documentation).

## Requirements

- Node.js 20 or newer, Bun or Deno.
- TypeScript users need `@types/node` or the `DOM` lib in `tsconfig.json`, for the `fetch`, `Response` and `Headers` types.

## Install

```sh
npm install @cambrixapi/podcast-data
```

## Usage

```ts
import PodcastDataAPI from '@cambrixapi/podcast-data';

const client = new PodcastDataAPI({ apiKey: process.env.PODCASTDATA_API_KEY });

const results = await client.search({ q: 'gardening', type: 'podcast', language: ['en'], limit: 5 });
for (const result of results.data) console.log(result.id, result.title);

const first = results.data[0];
if (first) {
  const podcast = await client.podcasts.get(first.id);
  for await (const episode of client.podcasts.listEpisodes(podcast.id, { limit: 100 })) {
    console.log(episode.published_at, episode.title);
  }
}
```

Get a key at [podcastdataapi.com](https://podcastdataapi.com).

## Example

[`examples/`](https://github.com/cambrixapi/podcast-data-node/tree/main/examples) has a complete program that finds an episode with transcript text, then prints its podcast, the podcast's latest episodes and the start of the transcript, with the steps to run it.

## Configuration

| Option | Default | Description |
|---|---|---|
| `apiKey` | the `PODCASTDATA_API_KEY` environment variable | Your API key. Creating a client without one throws an `Error`. |
| `baseURL` | `https://api.podcastdataapi.com` | Where requests go. |
| `timeout` | `60000` | Milliseconds per attempt, including reading the response. Must be positive. |
| `maxRetries` | `2` | See [Retries and timeouts](#retries-and-timeouts). |
| `fetch` | the global `fetch` | A `fetch` implementation the client uses for every request. |

Node's global `fetch` ignores `HTTPS_PROXY`. To send requests through a proxy, pass a `fetch` that uses one, for example [undici](https://www.npmjs.com/package/undici)'s (`npm install undici`; on Node 20, `undici@7`):

```ts
import PodcastDataAPI from '@cambrixapi/podcast-data';
import { ProxyAgent, fetch as undiciFetch } from 'undici';

const dispatcher = new ProxyAgent('http://proxy.example.com:8080');

const client = new PodcastDataAPI({
  fetch: (url, init) => undiciFetch(url, { ...init, dispatcher }),
});
```

## Methods

| Method | Endpoint | Description | Returns |
|---|---|---|---|
| `client.podcasts.lookup()` | `GET /v1/podcasts/lookup` | Find a podcast by feed URL, podcast GUID, Apple Podcasts id or feed id | the full body (`data`, `meta`) |
| `client.episodes.lookup()` | `GET /v1/episodes/lookup` | Find an episode by its GUID | the full body (`data`, `meta`) |
| `client.search()` | `GET /v1/search` | Search podcasts or episodes | a page (`data`, `meta`) |
| `client.episodes.listLatest()` | `GET /v1/episodes` | List the latest episodes across podcasts | a page (`data`, `meta`) |
| `client.categories.list()` | `GET /v1/categories` | List categories | `data` only |
| `client.podcasts.batch()` | `POST /v1/podcasts/batch` | Get up to 25 podcasts | the full body (`data`, `meta`) |
| `client.episodes.batch()` | `POST /v1/episodes/batch` | Get up to 25 episodes | the full body (`data`, `meta`) |
| `client.podcasts.get()` | `GET /v1/podcasts/{podcast_id}` | Get a podcast | `data` only |
| `client.podcasts.listEpisodes()` | `GET /v1/podcasts/{podcast_id}/episodes` | List the episodes of a podcast | a page (`data`, `meta`) |
| `client.episodes.get()` | `GET /v1/episodes/{episode_id}` | Get an episode | `data` only |
| `client.transcripts.get()` | `GET /v1/transcripts/{transcript_id}` | Get a transcript | `data` only |

`get` and `categories.list` return the response's `data`. `lookup` and `batch` return the whole `{ data, meta }` body, because `meta` says how the podcast matched or how many ids were found. `search` and the other list methods return a page (see [Pagination](#pagination)). Parameters and fields use the API's names (`published_after`, `next_cursor`). Dates are ISO 8601 strings.

## Pagination

List methods return a page you can `await`, or iterate with `for await` to walk every page:

```ts
const page = await client.episodes.listLatest({ limit: 50 });
console.log(page.data.length, page.meta.next_cursor);
if (page.hasNextPage()) {
  const next = await page.getNextPage();
  console.log(next.data.length);
}

for await (const episode of client.episodes.listLatest({ podcast_id: ['pod_1bq07deps8apcrat3yktp3p5hn'] })) {
  console.log(episode.title);
}
```

`getNextPage()` throws an `Error` when there is no next page.

## Errors

Every error from a request is a `PodcastDataAPIError`. An error response throws a subclass of `APIError` with `status`, `code` (e.g. `podcast_not_found`), `message`, `param` (the parameter at fault, on 400), `candidates` (the matching podcasts, on `ambiguous_identifier`) and `headers`; a success response that is not valid JSON throws `APIError` itself:

| Status | Error |
|---|---|
| 400 | `BadRequestError` |
| 401 | `AuthenticationError` |
| 403 | `PermissionDeniedError` |
| 404 | `NotFoundError` |
| 409 | `ConflictError` |
| 429 | `RateLimitError` |
| 5xx | `InternalServerError` |
| no response | `APIConnectionError`, `APITimeoutError` (a subclass of `APIConnectionError`) |

```ts
import { NotFoundError } from '@cambrixapi/podcast-data';

try {
  await client.podcasts.get('pod_00000000000000000000000000');
} catch (error) {
  if (error instanceof NotFoundError) console.log(error.code);
  else throw error;
}
```

## Retries and timeouts

Connection errors, timeouts, `408`, `429` (except `quota_exceeded`) and 5xx responses are retried 2 times with exponential backoff. When the API sends `Retry-After`, the client waits that long; if it asks for more than 60 seconds, the error is thrown at once instead. Each attempt times out after 60 seconds, including reading the response. A merged podcast, episode or transcript (`308`) is followed once to its canonical id on the same host.

```ts
const client = new PodcastDataAPI({ maxRetries: 5, timeout: 20_000 });
```

## Versioning

Semantic versioning: new API fields and endpoints are minor releases. See the [changelog](https://github.com/cambrixapi/podcast-data-node/blob/main/CHANGELOG.md).

## Contributing

This library is generated from the [PodcastDataAPI OpenAPI file](https://api.podcastdataapi.com/openapi.yaml), so changes are made in the generator rather than here. Report bugs and ask for features in [issues](https://github.com/cambrixapi/podcast-data-node/issues); see [CONTRIBUTING.md](https://github.com/cambrixapi/podcast-data-node/blob/main/CONTRIBUTING.md).

## Security

See [SECURITY.md](https://github.com/cambrixapi/podcast-data-node/blob/main/SECURITY.md).
