# Example

`quickstart.ts` searches for episodes with transcript text, takes the first one whose transcript is available, then prints its podcast, that podcast's five latest episodes and the first lines of the transcript. It takes a search query as its only argument (default `history`).

## Run it

You need Node.js 22.18 or newer (it runs TypeScript files directly) and an API key from [podcastdataapi.com](https://podcastdataapi.com).

```sh
mkdir podcast-example && cd podcast-example
npm init -y && npm pkg set type=module
npm install @cambrixapi/podcast-data
cp /path/to/quickstart.ts .
export PODCASTDATA_API_KEY=your_key
node quickstart.ts "gardening"
```

On Node.js 20, run it with `npx tsx quickstart.ts "gardening"`.

The output looks like this (the episode and text depend on the query and today's catalog):

```text
Podcast: <podcast title> (pod_…)
Latest episodes:
  2026-12-11  <episode title>
  …
Transcript of "<episode title>":
  [00:00] <first line of the transcript>
  …
```

When no episode matching the query has transcript text yet, it prints `No episode with transcript text found for "<query>".`

An error from the API prints `API error <status> <code>: <message>` and exits with status 1, for example with status 401 when the key is wrong.
