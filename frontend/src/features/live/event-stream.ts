/** One server-sent event: its type and its JSON data. */
export interface LiveEvent {
  type: string;
  data: unknown;
}

/**
 * Reads a server-sent event stream with fetch, so the access token goes in a header (EventSource
 * can only send cookies). Resolves when the stream ends: 'ended' when the server closes it (the
 * token expired), 'unauthorized' on a 401. Throws on network errors.
 */
export async function readEventStream(url: string, token: string, signal: AbortSignal, onEvent: (event: LiveEvent) => void): Promise<'ended' | 'unauthorized'> {
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' }, signal });
  if (response.status === 401) return 'unauthorized';
  if (!response.ok || !response.body) throw new Error(`Live updates answered ${response.status}`);
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return 'ended';
    buffer += value;
    let end;
    while ((end = buffer.indexOf('\n\n')) >= 0) {
      const block = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      const type = /^event: ?(.*)$/m.exec(block)?.[1] ?? 'message';
      const data = /^data: ?(.*)$/m.exec(block)?.[1];
      onEvent({ type, data: data ? (JSON.parse(data) as unknown) : null });
    }
  }
}
