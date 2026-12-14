import { Core, type ClientOptions } from './core.js';
import { PagePromise } from './pagination.js';
import type { BatchEpisodesParams, BatchEpisodesResponse, BatchPodcastsParams, BatchPodcastsResponse, Category, Episode, EpisodeSummary, GetTranscriptParams, ListLatestEpisodesParams, ListPodcastEpisodesParams, LookupEpisodeParams, LookupEpisodeResponse, LookupPodcastParams, LookupPodcastResponse, PageMeta, Podcast, SearchMeta, SearchParams, SearchResult, Transcript } from './types.js';

export class Podcasts {
  private readonly core: Core;

  constructor(core: Core) {
    this.core = core;
  }

  /**
   * Find a podcast by feed URL, podcast GUID, Apple Podcasts id or feed id. Pass exactly one
   * identifier. Returns the same podcast object as podcast detail, always the canonical podcast,
   * with meta describing how it matched. Costs one request.
   */
  lookup(params: LookupPodcastParams = {}): Promise<LookupPodcastResponse> {
    return this.core.request<LookupPodcastResponse>({ method: 'GET', path: `/v1/podcasts/lookup`, query: { feed_url: params.feed_url, podcast_guid: params.podcast_guid, itunes_id: params.itunes_id, feed_id: params.feed_id } });
  }

  /**
   * Get up to 25 podcasts. Send exactly one of ids, feed_urls, podcast_guids or itunes_ids, up to 25
   * items. Each item comes back in request order with a status and the same podcast object as
   * podcast detail. Costs one request per call. Starter and above.
   */
  batch(params: BatchPodcastsParams = {}): Promise<BatchPodcastsResponse> {
    return this.core.request<BatchPodcastsResponse>({ method: 'POST', path: `/v1/podcasts/batch`, body: { ids: params.ids, feed_urls: params.feed_urls, podcast_guids: params.podcast_guids, itunes_ids: params.itunes_ids } });
  }

  /**
   * Get a podcast. Publisher metadata, every feed with its health, and episode statistics for one
   * podcast. Costs one request.
   */
  async get(podcastId: string): Promise<Podcast> {
    const body = await this.core.request<{ data: Podcast }>({ method: 'GET', path: `/v1/podcasts/${encodeURIComponent(podcastId)}` });
    return body.data;
  }

  /**
   * List the episodes of a podcast. Episodes of one podcast, newest or oldest first, with cursor
   * pagination and no depth limit. Merged duplicate episodes are excluded. Costs one request per
   * page.
   */
  listEpisodes(podcastId: string, params: ListPodcastEpisodesParams = {}): PagePromise<EpisodeSummary, PageMeta> {
    return new PagePromise<EpisodeSummary, PageMeta>((cursor) =>
      this.core.request<{ data: EpisodeSummary[]; meta: PageMeta }>({ method: 'GET', path: `/v1/podcasts/${encodeURIComponent(podcastId)}/episodes`, query: { limit: params.limit, sort: params.sort, cursor: cursor ?? params.cursor, published_after: params.published_after, published_before: params.published_before } }), params.cursor);
  }
}

export class Episodes {
  private readonly core: Core;

  constructor(core: Core) {
    this.core = core;
  }

  /**
   * Find an episode by its GUID. Pass the episode guid and exactly one of podcast_id, feed_id or
   * feed_url (GUIDs repeat across podcasts). Returns the same episode object as episode detail.
   * Costs one request.
   */
  lookup(params: LookupEpisodeParams): Promise<LookupEpisodeResponse> {
    return this.core.request<LookupEpisodeResponse>({ method: 'GET', path: `/v1/episodes/lookup`, query: { guid: params.guid, podcast_id: params.podcast_id, feed_id: params.feed_id, feed_url: params.feed_url } });
  }

  /**
   * List the latest episodes across podcasts. Newest first, across every podcast or up to 100 you
   * name, with the same filters as search. Episodes dated more than an hour ahead are left out.
   * Costs one request per page.
   */
  listLatest(params: ListLatestEpisodesParams = {}): PagePromise<EpisodeSummary, PageMeta> {
    return new PagePromise<EpisodeSummary, PageMeta>((cursor) =>
      this.core.request<{ data: EpisodeSummary[]; meta: PageMeta }>({ method: 'GET', path: `/v1/episodes`, query: { podcast_id: params.podcast_id, limit: params.limit, cursor: cursor ?? params.cursor, language: params.language, explicit: params.explicit, category: params.category, published_after: params.published_after, published_before: params.published_before, duration_min: params.duration_min, duration_max: params.duration_max, episode_type: params.episode_type, has_transcript: params.has_transcript } }), params.cursor);
  }

  /**
   * Get up to 25 episodes. Up to 25 episode ids. Each comes back in request order with a status and
   * the same episode object as episode detail. Costs one request per call. Starter and above.
   */
  batch(params: BatchEpisodesParams): Promise<BatchEpisodesResponse> {
    return this.core.request<BatchEpisodesResponse>({ method: 'POST', path: `/v1/episodes/batch`, body: { ids: params.ids } });
  }

  /**
   * Get an episode. One episode with its podcast summary, people, funding, alternate media, chapters
   * link and transcript metadata. Costs one request.
   */
  async get(episodeId: string): Promise<Episode> {
    const body = await this.core.request<{ data: Episode }>({ method: 'GET', path: `/v1/episodes/${encodeURIComponent(episodeId)}` });
    return body.data;
  }
}

export class Categories {
  private readonly core: Core;

  constructor(core: Core) {
    this.core = core;
  }

  /**
   * List categories. Every category slug that podcasts carry and the category filters accept. Needs
   * an API key; not billed.
   */
  async list(): Promise<Category[]> {
    const body = await this.core.request<{ data: Category[] }>({ method: 'GET', path: `/v1/categories` });
    return body.data;
  }
}

export class Transcripts {
  private readonly core: Core;

  constructor(core: Core) {
    this.core = core;
  }

  /**
   * Get a transcript. Transcript metadata, and with include=segments its parsed text with timings
   * and speakers. Costs one request.
   */
  async get(transcriptId: string, params: GetTranscriptParams = {}): Promise<Transcript> {
    const body = await this.core.request<{ data: Transcript }>({ method: 'GET', path: `/v1/transcripts/${encodeURIComponent(transcriptId)}`, query: { include: params.include } });
    return body.data;
  }
}

/**
 * PodcastDataAPI client. Create one and reuse it.
 */
export class PodcastDataAPI extends Core {
  readonly podcasts: Podcasts;
  readonly episodes: Episodes;
  readonly categories: Categories;
  readonly transcripts: Transcripts;

  constructor(options: ClientOptions = {}) {
    super(options);
    this.podcasts = new Podcasts(this);
    this.episodes = new Episodes(this);
    this.categories = new Categories(this);
    this.transcripts = new Transcripts(this);
  }

  /**
   * Search podcasts or episodes. Full-text search with filters. Results are the same objects as
   * detail plus `highlight`; podcast names are spelling-corrected. Costs one request, including zero
   * results. Search has its own rate limit, shared by all your keys, on top of the per-key limit.
   */
  search(params: SearchParams): PagePromise<SearchResult, SearchMeta> {
    return new PagePromise<SearchResult, SearchMeta>((cursor) =>
      this.request<{ data: SearchResult[]; meta: SearchMeta }>({ method: 'GET', path: `/v1/search`, query: { q: params.q, type: params.type, only_in: params.only_in, sort: params.sort, limit: params.limit, cursor: cursor ?? params.cursor, language: params.language, explicit: params.explicit, category: params.category, published_after: params.published_after, published_before: params.published_before, duration_min: params.duration_min, duration_max: params.duration_max, episode_type: params.episode_type, has_transcript: params.has_transcript, podcast_id: params.podcast_id, exclude_podcast_id: params.exclude_podcast_id, unique_podcasts: params.unique_podcasts, episode_count_min: params.episode_count_min, episode_count_max: params.episode_count_max, active: params.active } }), params.cursor);
  }
}
