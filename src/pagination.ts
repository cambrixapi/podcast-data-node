export interface CursorMeta {
  has_more: boolean;
  next_cursor: string | null;
}

export type FetchPage<Item, Meta extends CursorMeta> = (cursor: string | undefined) => Promise<{ data: Item[]; meta: Meta }>;

export class Page<Item, Meta extends CursorMeta> {
  readonly data: Item[];
  readonly meta: Meta;
  readonly #fetchPage: FetchPage<Item, Meta>;
  readonly #cursor: string | undefined;

  constructor(body: { data: Item[]; meta: Meta }, fetchPage: FetchPage<Item, Meta>, cursor?: string) {
    this.data = body.data;
    this.meta = body.meta;
    this.#fetchPage = fetchPage;
    this.#cursor = cursor;
  }

  hasNextPage(): boolean {
    return this.meta.has_more && this.meta.next_cursor !== null && this.meta.next_cursor !== this.#cursor;
  }

  async getNextPage(): Promise<Page<Item, Meta>> {
    if (!this.hasNextPage() || this.meta.next_cursor === null) throw new Error('No more pages.');
    const cursor = this.meta.next_cursor;
    return new Page(await this.#fetchPage(cursor), this.#fetchPage, cursor);
  }

  /** Every page, starting with this one. */
  async *iterPages(): AsyncGenerator<Page<Item, Meta>> {
    let page: Page<Item, Meta> = this;
    yield page;
    while (page.hasNextPage()) {
      page = await page.getNextPage();
      yield page;
    }
  }

  /** Every item across this page and the ones after it. */
  async *[Symbol.asyncIterator](): AsyncGenerator<Item> {
    for await (const page of this.iterPages()) yield* page.data;
  }

  toJSON(): { data: Item[]; meta: Meta } {
    return { data: this.data, meta: this.meta };
  }
}

/** Await it for the first page, or iterate it with `for await` for every item across pages. */
export class PagePromise<Item, Meta extends CursorMeta> implements PromiseLike<Page<Item, Meta>>, AsyncIterable<Item> {
  readonly #first: Promise<Page<Item, Meta>>;

  constructor(fetchPage: FetchPage<Item, Meta>, cursor?: string) {
    this.#first = fetchPage(undefined).then((body) => new Page(body, fetchPage, cursor));
  }

  then<Result = Page<Item, Meta>, Failure = never>(
    onFulfilled?: ((page: Page<Item, Meta>) => Result | PromiseLike<Result>) | null,
    onRejected?: ((reason: Error) => Failure | PromiseLike<Failure>) | null,
  ): Promise<Result | Failure> {
    return this.#first.then(onFulfilled, onRejected);
  }

  catch<Failure = never>(onRejected?: ((reason: Error) => Failure | PromiseLike<Failure>) | null): Promise<Page<Item, Meta> | Failure> {
    return this.#first.catch(onRejected);
  }

  finally(onFinally?: (() => void) | null): Promise<Page<Item, Meta>> {
    return this.#first.finally(onFinally);
  }

  async *[Symbol.asyncIterator](): AsyncGenerator<Item> {
    const page = await this.#first;
    yield* page;
  }
}
