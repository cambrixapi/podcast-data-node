import PodcastDataAPI, { APIError } from '@cambrixapi/podcast-data';

const query = process.argv[2] ?? 'history';
const client = new PodcastDataAPI();

const clock = (seconds: number | null): string => {
  if (seconds === null) return '--:--';
  const whole = Math.floor(seconds);
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
};

const main = async (): Promise<void> => {
  const results = await client.search({ q: query, type: 'episode', has_transcript: true, limit: 10 });
  for (const result of results.data) {
    const episode = await client.episodes.get(result.id);
    const available = episode.transcripts.find((transcript) => transcript.status === 'available');
    if (!available) continue;

    const podcast = await client.podcasts.get(episode.podcast_id);
    console.log(`Podcast: ${podcast.title ?? '(untitled)'} (${podcast.id})`);
    const latest = await client.podcasts.listEpisodes(podcast.id, { limit: 5 });
    console.log('Latest episodes:');
    for (const item of latest.data) {
      console.log(`  ${item.published_at?.slice(0, 10) ?? 'undated'}  ${item.title ?? '(untitled)'}`);
    }

    const transcript = await client.transcripts.get(available.id, { include: 'segments' });
    console.log(`Transcript of "${episode.title ?? '(untitled)'}":`);
    for (const segment of (transcript.segments ?? []).slice(0, 5)) {
      console.log(`  [${clock(segment.start_seconds)}] ${segment.text}`);
    }
    return;
  }
  console.log(`No episode with transcript text found for "${query}".`);
};

try {
  await main();
} catch (error) {
  if (!(error instanceof APIError)) throw error;
  console.error(`API error ${error.status} ${error.code ?? ''}: ${error.message}`);
  process.exitCode = 1;
}
