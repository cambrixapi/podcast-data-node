export type PodcastType = 'episodic' | 'serial';

/**
 * Whether this is the publisher's own podcast. `real`: the publisher's podcast, or no evidence
 * otherwise. `copy`: the same title and episodes as an earlier, better established podcast, such
 * as a re-upload by someone else or a feed the publisher replaced; `duplicate_of` names that
 * podcast. `junk`: no playable audio, or placeholder episode titles. Copies and junk are left out
 * of search and /v1/episodes; this object and its episode list still work.
 */
export type PodcastProvenance = 'real' | 'copy' | 'junk';

/**
 * Whether we can retrieve the feed: active (fetching normally), failing (fetches are being
 * retried) or inactive (blocked or disabled). It does not describe how often the podcast
 * publishes.
 */
export type FeedStatus = 'active' | 'failing' | 'inactive';

/**
 * How the identifier matched: feed_url (exact), final_url (the feed's redirect target),
 * normalized_feed_url (http/https, www, trailing-slash or letter-case variant), podcast_guid,
 * itunes_id, feed_id or podcast_id.
 */
export type LookupMatch = 'feed_url' | 'final_url' | 'normalized_feed_url' | 'podcast_guid' | 'itunes_id' | 'feed_id' | 'podcast_id';

/**
 * itunes:episodeType; `full` when the feed omits it, null for values outside the spec.
 */
export type EpisodeType = 'full' | 'trailer' | 'bonus';

export type TranscriptSummaryKind = 'transcript' | 'captions';

/**
 * available: parsed text can be fetched from the transcript endpoint. pending: not fetched or
 * parsed yet, or being retried. unavailable: unsupported format or blocked.
 */
export type TranscriptSummaryStatus = 'available' | 'pending' | 'unavailable';

export type SearchType = 'episode' | 'podcast';

export type SearchSort = 'relevance' | 'newest';

/**
 * all_words: every word matched. most_words: nothing matched every word, so about 60% of them had
 * to match. corrected: podcast names after spelling correction.
 */
export type SearchMetaMatched = 'all_words' | 'most_words' | 'corrected';

/**
 * found: `podcast` is set (the canonical podcast if the id was merged). ambiguous: several
 * podcasts share the GUID; `candidates` lists them.
 */
export type PodcastBatchItemStatus = 'found' | 'not_found' | 'ambiguous';

/**
 * found: `episode` is set (the canonical episode if the id was merged).
 */
export type EpisodeBatchItemStatus = 'found' | 'not_found';

export type ListPodcastEpisodesSort = 'newest' | 'oldest';

/** Discriminated by `object`. */
export type SearchResult = EpisodeSearchResult | PodcastSearchResult;

export interface LookupPodcastResponse {
  data: Podcast;
  meta: LookupPodcastResponseMeta;
}

export interface Podcast {
  id: string;
  object: 'podcast';
  title: string | null;
  subtitle: string | null;
  /**
   * Plain text; publisher HTML is removed.
   */
  description: string | null;
  /**
   * Primary BCP-47 language subtag.
   */
  language: string | null;
  explicit: boolean | null;
  type: PodcastType | null;
  /**
   * True when the feed declares that no more episodes will be published.
   */
  is_complete: boolean;
  website_url: string | null;
  author_name: string | null;
  owner_name: string | null;
  /**
   * Contact email the publisher declares in the feed (itunes:owner). Paid plans only; null on Free.
   * Shared hosting placeholder addresses are null on every plan.
   */
  owner_email: string | null;
  copyright: string | null;
  artwork: PodcastArtwork | null;
  identifiers: PodcastIdentifiers;
  /**
   * Whether this is the publisher's own podcast. `real`: the publisher's podcast, or no evidence
   * otherwise. `copy`: the same title and episodes as an earlier, better established podcast, such
   * as a re-upload by someone else or a feed the publisher replaced; `duplicate_of` names that
   * podcast. `junk`: no playable audio, or placeholder episode titles. Copies and junk are left out
   * of search and /v1/episodes; this object and its episode list still work.
   */
  provenance: PodcastProvenance;
  /**
   * Set when `provenance` is `copy`: the id of the podcast this one copies.
   */
  duplicate_of: string | null;
  categories: CategorySummary[];
  /**
   * People the publisher declares with Podcasting 2.0 <podcast:person> tags. Empty when the feed
   * declares none, which is common for large commercial shows; hosts are not inferred from
   * descriptions.
   */
  people: PodcastPerson[];
  funding: PodcastFundingItem[];
  /**
   * Every RSS feed resolved to this podcast, primary first, including feeds of podcasts merged into
   * it.
   */
  feeds: Feed[];
  /**
   * Counted the same way as the episode list. Podcast responses are cached for up to 5 minutes, so
   * right after an episode becomes visible the list can be ahead.
   */
  episode_stats: PodcastEpisodeStats;
}

export interface PodcastArtwork {
  url: string;
  source: 'publisher';
}

export interface PodcastIdentifiers {
  podcast_guid: string | null;
  /**
   * Apple Podcasts id of one of the podcast's feeds (primary first), from public podcast
   * directories.
   */
  itunes_id: number | null;
}

export interface CategorySummary {
  slug: string;
  name: string;
  parent_slug: string | null;
}

export interface PodcastPerson {
  id: string;
  name: string;
  /**
   * Podcasting 2.0 role, for example host or guest.
   */
  role: string;
  /**
   * Podcasting 2.0 group, for example cast or writing.
   */
  group: string;
}

export interface PodcastFundingItem {
  url: string;
  message: string | null;
}

export interface Feed {
  id: string;
  object: 'feed';
  podcast_id: string;
  url: string;
  primary: boolean;
  status: FeedStatus;
  last_checked_at: string | null;
  consecutive_failures: number;
}

/**
 * Counted the same way as the episode list. Podcast responses are cached for up to 5 minutes, so
 * right after an episode becomes visible the list can be ahead.
 */
export interface PodcastEpisodeStats {
  /**
   * Every undated episode plus every dated one up to an hour ahead, as the episode list returns
   * them.
   */
  total: number;
  first_published_at: string | null;
  /**
   * Newest dated episode, ignoring episodes dated more than an hour ahead.
   */
  latest_published_at: string | null;
  /**
   * The episode at latest_published_at.
   */
  latest_episode_id: string | null;
}

export interface LookupPodcastResponseMeta {
  matched_by: LookupMatch;
  /**
   * The feed that matched; null for podcast_guid matches on the podcast itself.
   */
  matched_feed_id: string | null;
}

export interface LookupEpisodeResponse {
  data: Episode;
  meta: LookupEpisodeResponseMeta;
}

export interface Episode {
  id: string;
  object: 'episode';
  podcast_id: string;
  podcast: PodcastSummary;
  /**
   * The publisher's RSS GUID for the episode. When the feed gives the episode none, its audio URL,
   * as Apple Podcasts uses.
   */
  guid: string;
  title: string | null;
  subtitle: string | null;
  /**
   * Full description as plain text; publisher HTML is removed.
   */
  description: string | null;
  published_at: string | null;
  duration_seconds: number | null;
  explicit: boolean | null;
  /**
   * itunes:episodeType; `full` when the feed omits it, null for values outside the spec.
   */
  type: EpisodeType | null;
  season_number: number | null;
  episode_number: number | null;
  website_url: string | null;
  /**
   * Episode artwork; null when the episode has none of its own.
   */
  artwork_url: string | null;
  media: EpisodeMedia | null;
  /**
   * The feed whose values this episode currently reflects.
   */
  feed_id: string;
  author_name: string | null;
  /**
   * People the publisher declares on this episode with <podcast:person> tags.
   */
  people: PodcastPerson[];
  funding: PodcastFundingItem[];
  alternate_media: EpisodeAlternateMediaItem[];
  /**
   * The publisher's chapters file (Podcasting 2.0 JSON chapters).
   */
  chapters: EpisodeChapters | null;
  /**
   * Publisher transcripts. Metadata only; the text is served by the transcript endpoint.
   */
  transcripts: TranscriptSummary[];
}

/**
 * Enough of the podcast to display an episode without another call.
 */
export interface PodcastSummary {
  id: string;
  title: string | null;
  author_name: string | null;
  artwork_url: string | null;
}

export interface EpisodeMedia {
  url: string;
  type: string | null;
  length_bytes: number | null;
}

export interface EpisodeAlternateMediaItem {
  url: string;
  type: string;
  length_bytes: number | null;
  bitrate: number | null;
  height: number | null;
  language: string | null;
  default: boolean | null;
}

/**
 * The publisher's chapters file (Podcasting 2.0 JSON chapters).
 */
export interface EpisodeChapters {
  url: string;
  type: string;
}

export interface TranscriptSummary {
  id: string;
  language: string;
  kind: TranscriptSummaryKind;
  /**
   * available: parsed text can be fetched from the transcript endpoint. pending: not fetched or
   * parsed yet, or being retried. unavailable: unsupported format or blocked.
   */
  status: TranscriptSummaryStatus;
  /**
   * Every transcript URL the publisher declared for this transcript, across its feeds, without
   * duplicates and sorted by URL. Declared links are not re-validated and may no longer resolve.
   */
  sources: TranscriptSummarySourcesItem[];
}

export interface TranscriptSummarySourcesItem {
  url: string;
  /**
   * MIME type exactly as the publisher declared it, e.g. text/vtt.
   */
  type: string | null;
}

export interface LookupEpisodeResponseMeta {
  matched_by: 'guid';
  podcast_matched_by: LookupMatch;
}

export interface SearchResponse {
  /**
   * One type per response, chosen by `type`; each item says which with `object`.
   */
  data: SearchResult[];
  meta: SearchMeta;
}

export interface EpisodeSearchResult {
  id: string;
  object: 'episode';
  podcast_id: string;
  podcast: PodcastSummary;
  /**
   * The publisher's RSS GUID for the episode. When the feed gives the episode none, its audio URL,
   * as Apple Podcasts uses.
   */
  guid: string;
  title: string | null;
  subtitle: string | null;
  /**
   * Full description as plain text; publisher HTML is removed.
   */
  description: string | null;
  published_at: string | null;
  duration_seconds: number | null;
  explicit: boolean | null;
  /**
   * itunes:episodeType; `full` when the feed omits it, null for values outside the spec.
   */
  type: EpisodeType | null;
  season_number: number | null;
  episode_number: number | null;
  website_url: string | null;
  /**
   * Episode artwork; null when the episode has none of its own.
   */
  artwork_url: string | null;
  media: EpisodeMedia | null;
  highlight: EpisodeSearchResultHighlight;
}

export interface EpisodeSearchResultHighlight {
  /**
   * HTML-escaped text with matched words wrapped in <em>; safe to insert as HTML. Null when this
   * field did not match.
   */
  title: string | null;
  /**
   * An excerpt of about 240 characters around the first match, HTML-escaped with <em> marks; falls
   * back to the start of the description.
   */
  description: string | null;
}

export interface PodcastSearchResult {
  id: string;
  object: 'podcast';
  title: string | null;
  subtitle: string | null;
  /**
   * Plain text; publisher HTML is removed.
   */
  description: string | null;
  /**
   * Primary BCP-47 language subtag.
   */
  language: string | null;
  explicit: boolean | null;
  type: PodcastType | null;
  /**
   * True when the feed declares that no more episodes will be published.
   */
  is_complete: boolean;
  website_url: string | null;
  author_name: string | null;
  owner_name: string | null;
  /**
   * Contact email the publisher declares in the feed (itunes:owner). Paid plans only; null on Free.
   * Shared hosting placeholder addresses are null on every plan.
   */
  owner_email: string | null;
  copyright: string | null;
  artwork: PodcastArtwork | null;
  identifiers: PodcastIdentifiers;
  /**
   * Whether this is the publisher's own podcast. `real`: the publisher's podcast, or no evidence
   * otherwise. `copy`: the same title and episodes as an earlier, better established podcast, such
   * as a re-upload by someone else or a feed the publisher replaced; `duplicate_of` names that
   * podcast. `junk`: no playable audio, or placeholder episode titles. Copies and junk are left out
   * of search and /v1/episodes; this object and its episode list still work.
   */
  provenance: PodcastProvenance;
  /**
   * Set when `provenance` is `copy`: the id of the podcast this one copies.
   */
  duplicate_of: string | null;
  categories: CategorySummary[];
  /**
   * People the publisher declares with Podcasting 2.0 <podcast:person> tags. Empty when the feed
   * declares none, which is common for large commercial shows; hosts are not inferred from
   * descriptions.
   */
  people: PodcastPerson[];
  funding: PodcastFundingItem[];
  /**
   * Every RSS feed resolved to this podcast, primary first, including feeds of podcasts merged into
   * it.
   */
  feeds: Feed[];
  /**
   * Counted the same way as the episode list. Podcast responses are cached for up to 5 minutes, so
   * right after an episode becomes visible the list can be ahead.
   */
  episode_stats: PodcastEpisodeStats;
  highlight: PodcastSearchResultHighlight;
}

export interface PodcastSearchResultHighlight {
  /**
   * HTML-escaped text with matched words wrapped in <em>; safe to insert as HTML. Null when this
   * field did not match.
   */
  title: string | null;
  /**
   * HTML-escaped text with matched words wrapped in <em>; safe to insert as HTML. Null when this
   * field did not match.
   */
  author: string | null;
}

export interface SearchMeta {
  /**
   * all_words: every word matched. most_words: nothing matched every word, so about 60% of them had
   * to match. corrected: podcast names after spelling correction.
   */
  matched: SearchMetaMatched;
  /**
   * Matching results, capped at 1,000 (the maximum depth).
   */
  total_estimate: number;
  has_more: boolean;
  next_cursor: string | null;
}

export interface ListLatestEpisodesResponse {
  data: EpisodeSummary[];
  meta: PageMeta;
}

export interface EpisodeSummary {
  id: string;
  object: 'episode';
  podcast_id: string;
  podcast: PodcastSummary;
  /**
   * The publisher's RSS GUID for the episode. When the feed gives the episode none, its audio URL,
   * as Apple Podcasts uses.
   */
  guid: string;
  title: string | null;
  subtitle: string | null;
  /**
   * Full description as plain text; publisher HTML is removed.
   */
  description: string | null;
  published_at: string | null;
  duration_seconds: number | null;
  explicit: boolean | null;
  /**
   * itunes:episodeType; `full` when the feed omits it, null for values outside the spec.
   */
  type: EpisodeType | null;
  season_number: number | null;
  episode_number: number | null;
  website_url: string | null;
  /**
   * Episode artwork; null when the episode has none of its own.
   */
  artwork_url: string | null;
  media: EpisodeMedia | null;
}

export interface PageMeta {
  has_more: boolean;
  /**
   * Pass as `cursor` to fetch the next page; null on the last page.
   */
  next_cursor: string | null;
}

export interface Category {
  slug: string;
  name: string;
  parent_slug: string | null;
  object: 'category';
}

export interface BatchPodcastsResponse {
  /**
   * One item per requested identifier, in request order.
   */
  data: PodcastBatchItem[];
  meta: BatchPodcastsResponseMeta;
}

export interface PodcastBatchItem {
  /**
   * The identifier as sent.
   */
  requested: string;
  /**
   * found: `podcast` is set (the canonical podcast if the id was merged). ambiguous: several
   * podcasts share the GUID; `candidates` lists them.
   */
  status: PodcastBatchItemStatus;
  podcast: Podcast | null;
  /**
   * Podcasts sharing an ambiguous GUID (at most 20); empty otherwise.
   */
  candidates: PodcastCandidate[];
}

/**
 * One of several podcasts sharing a GUID, with enough to choose between them.
 */
export interface PodcastCandidate {
  id: string;
  title: string | null;
  /**
   * The podcast's primary feed URL.
   */
  feed_url: string | null;
  episode_count: number;
  latest_published_at: string | null;
}

export interface BatchPodcastsResponseMeta {
  found: number;
  not_found: number;
  ambiguous: number;
}

export interface BatchEpisodesResponse {
  /**
   * One item per requested id, in request order.
   */
  data: EpisodeBatchItem[];
  meta: BatchEpisodesResponseMeta;
}

export interface EpisodeBatchItem {
  /**
   * The id as sent.
   */
  requested: string;
  /**
   * found: `episode` is set (the canonical episode if the id was merged).
   */
  status: EpisodeBatchItemStatus;
  episode: Episode | null;
}

export interface BatchEpisodesResponseMeta {
  found: number;
  not_found: number;
}

export interface ListPodcastEpisodesResponse {
  data: EpisodeSummary[];
  meta: PageMeta;
}

export interface Transcript {
  id: string;
  language: string;
  kind: TranscriptSummaryKind;
  /**
   * available: parsed text can be fetched from the transcript endpoint. pending: not fetched or
   * parsed yet, or being retried. unavailable: unsupported format or blocked.
   */
  status: TranscriptSummaryStatus;
  /**
   * Every transcript URL the publisher declared for this transcript, across its feeds, without
   * duplicates and sorted by URL. Declared links are not re-validated and may no longer resolve.
   */
  sources: TranscriptSummarySourcesItem[];
  object: 'transcript';
  episode_id: string;
  source: 'publisher';
  /**
   * Parsed text. Returned only with `include=segments`, when status is available; null otherwise.
   */
  segments: TranscriptSegment[] | null;
}

export interface TranscriptSegment {
  start_seconds: number | null;
  end_seconds: number | null;
  speaker: string | null;
  text: string;
}

export interface LookupPodcastParams {
  /**
   * An http(s) RSS feed URL. Matched exactly, then against the feed's redirect target, then
   * http/https, www and trailing-slash variants, then ignoring letter case when that leaves one
   * podcast.
   */
  feed_url?: string | undefined;
  /**
   * The Podcasting 2.0 <podcast:guid>.
   */
  podcast_guid?: string | undefined;
  /**
   * An Apple Podcasts id, the number in an Apple Podcasts link (…/id152249110).
   */
  itunes_id?: number | undefined;
  /**
   * One of our feed ids (`feed_…`), from podcast.feeds.
   */
  feed_id?: string | undefined;
}

export interface LookupEpisodeParams {
  /**
   * The episode's RSS <guid>.
   */
  guid: string;
  /**
   * Our podcast id (`pod_…`).
   */
  podcast_id?: string | undefined;
  /**
   * Our feed id (`feed_…`).
   */
  feed_id?: string | undefined;
  /**
   * An http(s) RSS feed URL. Matched exactly, then against the feed's redirect target, then
   * http/https, www and trailing-slash variants, then ignoring letter case when that leaves one
   * podcast.
   */
  feed_url?: string | undefined;
}

export interface SearchParams {
  /**
   * Search text. Every word must match; if nothing does, about 60% of the words must (meta.matched
   * says which). Quote "a phrase" to require it.
   */
  q: string;
  /**
   * Default episode. One type per call. To find episodes with a person, search episodes for their
   * name, e.g. q="jane doe".
   */
  type?: SearchType | undefined;
  /**
   * List of fields to search. Episodes: title, description, people. Podcasts: title, author, people.
   * Default: all. Applies to type=episode,podcast; any other type returns 400 unsupported_parameter.
   */
  only_in?: string[] | undefined;
  /**
   * Default relevance. Applies to type=episode,podcast; any other type returns 400
   * unsupported_parameter.
   */
  sort?: SearchSort | undefined;
  /**
   * Results per page, 1–100. Default 20. Results end at 1,000 deep.
   */
  limit?: number | undefined;
  /**
   * `meta.next_cursor` from the previous page; only valid for the same search.
   */
  cursor?: string | undefined;
  /**
   * List of language codes, e.g. ['en', 'es']. Applies to type=episode,podcast; any other type
   * returns 400 unsupported_parameter.
   */
  language?: string[] | undefined;
  /**
   * true: only explicit; false: only not explicit. Applies to type=episode,podcast; any other type
   * returns 400 unsupported_parameter.
   */
  explicit?: boolean | undefined;
  /**
   * List of category slugs from /v1/categories. Applies to type=episode,podcast; any other type
   * returns 400 unsupported_parameter.
   */
  category?: string[] | undefined;
  /**
   * Episodes: published at or after. Podcasts: latest episode at or after. Applies to
   * type=episode,podcast; any other type returns 400 unsupported_parameter.
   */
  published_after?: string | undefined;
  /**
   * Exclusive. Applies to type=episode,podcast; any other type returns 400 unsupported_parameter.
   */
  published_before?: string | undefined;
  /**
   * Seconds. Applies to type=episode; any other type returns 400 unsupported_parameter.
   */
  duration_min?: number | undefined;
  /**
   * Seconds. Applies to type=episode; any other type returns 400 unsupported_parameter.
   */
  duration_max?: number | undefined;
  /**
   * Only episodes of this itunes:episodeType. Applies to type=episode; any other type returns 400
   * unsupported_parameter.
   */
  episode_type?: EpisodeType | undefined;
  /**
   * Only episodes with a publisher transcript. Applies to type=episode; any other type returns 400
   * unsupported_parameter.
   */
  has_transcript?: boolean | undefined;
  /**
   * Only these podcasts, up to 5 pod_ ids. Applies to type=episode; any other type returns 400
   * unsupported_parameter.
   */
  podcast_id?: string[] | undefined;
  /**
   * Not these podcasts, up to 5 pod_ ids. Applies to type=episode; any other type returns 400
   * unsupported_parameter.
   */
  exclude_podcast_id?: string[] | undefined;
  /**
   * At most one episode per podcast. Applies to type=episode; any other type returns 400
   * unsupported_parameter.
   */
  unique_podcasts?: boolean | undefined;
  /**
   * Podcasts with at least this many episodes. Applies to type=podcast; any other type returns 400
   * unsupported_parameter.
   */
  episode_count_min?: number | undefined;
  /**
   * Podcasts with at most this many episodes. Applies to type=podcast; any other type returns 400
   * unsupported_parameter.
   */
  episode_count_max?: number | undefined;
  /**
   * Only podcasts whose feed currently works. Applies to type=podcast; any other type returns 400
   * unsupported_parameter.
   */
  active?: boolean | undefined;
}

export interface ListLatestEpisodesParams {
  /**
   * Only these podcasts, up to 100 pod_ ids. With podcast_id there is no age limit; without it,
   * episodes from the last 30 days.
   */
  podcast_id?: string[] | undefined;
  /**
   * Episodes per page, 1–100. Default 20.
   */
  limit?: number | undefined;
  /**
   * `meta.next_cursor` from the previous page; only valid with the same filters. Episodes published
   * while you page do not shift pages.
   */
  cursor?: string | undefined;
  /**
   * List of language codes, e.g. ['en', 'es'].
   */
  language?: string[] | undefined;
  /**
   * true: only explicit; false: only not explicit.
   */
  explicit?: boolean | undefined;
  /**
   * List of category slugs from /v1/categories; a parent includes its children.
   */
  category?: string[] | undefined;
  /**
   * At or after this time. Without podcast_id, no earlier than 30 days ago.
   */
  published_after?: string | undefined;
  /**
   * Exclusive.
   */
  published_before?: string | undefined;
  /**
   * Seconds.
   */
  duration_min?: number | undefined;
  /**
   * Seconds.
   */
  duration_max?: number | undefined;
  /**
   * Only episodes of this itunes:episodeType.
   */
  episode_type?: EpisodeType | undefined;
  /**
   * Only episodes with a publisher transcript.
   */
  has_transcript?: boolean | undefined;
}

export interface BatchPodcastsParams {
  /**
   * Our podcast ids (`pod_…`).
   */
  ids?: string[] | undefined;
  /**
   * RSS feed URLs, matched like /v1/podcasts/lookup.
   */
  feed_urls?: string[] | undefined;
  /**
   * Podcasting 2.0 <podcast:guid> values, matched like /v1/podcasts/lookup.
   */
  podcast_guids?: string[] | undefined;
  /**
   * Apple Podcasts ids, matched like /v1/podcasts/lookup.
   */
  itunes_ids?: number[] | undefined;
}

export interface BatchEpisodesParams {
  /**
   * Our episode ids (`ep_…`).
   */
  ids: string[];
}

export interface ListPodcastEpisodesParams {
  /**
   * Episodes per page, 1–100. Default 20.
   */
  limit?: number | undefined;
  /**
   * Default `newest`. Episodes without a publication date come last when sorting newest first and
   * first when sorting oldest first.
   */
  sort?: ListPodcastEpisodesSort | undefined;
  /**
   * `meta.next_cursor` from the previous page. Only valid with the same podcast, sort and date
   * filters.
   */
  cursor?: string | undefined;
  /**
   * Only episodes published at or after this RFC 3339 time. Undated episodes are excluded when any
   * date filter is set.
   */
  published_after?: string | undefined;
  /**
   * Only episodes published before this RFC 3339 time.
   */
  published_before?: string | undefined;
}

export interface GetTranscriptParams {
  /**
   * `segments` returns the parsed text.
   */
  include?: 'segments' | undefined;
}
