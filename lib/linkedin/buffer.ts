// Posts to the Level6 LinkedIn Page through Buffer's official API (developers.buffer.com), as a free stand-in until
// LinkedIn approves our own Community Management app. Buffer holds the Page connection, so no LinkedIn token is used.
// One GraphQL endpoint, one bearer key. `fetch` is passed in so the tests never touch the network.
import type { Fetch } from "@/lib/linkedin/api";

const ENDPOINT = "https://api.buffer.com";
/** The channel's name must contain this, so a personal profile connected to the same Buffer account is never used. */
export const PAGE_NAME_PATTERN = /level\s*6/i;

export class BufferError extends Error {}

async function gql<T>(key: string, query: string, fetchFn: Fetch | undefined): Promise<T> {
  const res = await (fetchFn ?? fetch)(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ query }),
  });
  const body = await res.text().catch(() => "");
  if (!res.ok) throw new BufferError(`Buffer returned ${res.status}: ${body.slice(0, 300)}`);
  let json: { data?: T; errors?: { message?: string }[] };
  try {
    json = JSON.parse(body);
  } catch {
    throw new BufferError(`Buffer returned something unreadable: ${body.slice(0, 120)}`);
  }
  if (json.errors?.length) throw new BufferError(`Buffer error: ${json.errors.map((e) => e.message).join("; ")}`);
  if (!json.data) throw new BufferError("Buffer returned no data");
  return json.data;
}

type Channel = { id: string; name?: string | null; displayName?: string | null; service?: string | null };

/**
 * Finds the channel and checks it is the Level6 LinkedIn Page: right id, a LinkedIn channel, and a name that says
 * Level6. Anything else throws, so the run stops before posting rather than posting somewhere it should not.
 */
export async function checkPageChannel(o: { key: string; channelId: string; fetch?: Fetch }): Promise<Channel> {
  const orgs = await gql<{ account: { organizations: { id: string }[] } }>(o.key, "query { account { organizations { id } } }", o.fetch);
  for (const org of orgs.account.organizations) {
    const data = await gql<{ channels: Channel[] }>(
      o.key,
      `query { channels(input: { organizationId: ${JSON.stringify(org.id)} }) { id name displayName service } }`,
      o.fetch,
    );
    const hit = data.channels.find((c) => c.id === o.channelId);
    if (!hit) continue;
    if (!/linkedin/i.test(hit.service ?? "")) throw new BufferError(`Buffer channel ${o.channelId} is not a LinkedIn channel`);
    const label = `${hit.displayName ?? ""} ${hit.name ?? ""}`;
    if (!PAGE_NAME_PATTERN.test(label)) throw new BufferError(`Buffer channel ${o.channelId} is not named Level6 (${label.trim() || "no name"}), so it is not posted to`);
    return hit;
  }
  throw new BufferError(`Buffer channel ${o.channelId} was not found in this account`);
}

/** Schedules the text to go out a couple of minutes from now (an exact time needs no queue set up in Buffer). */
export async function createBufferPost(o: { key: string; channelId: string; text: string; now: Date; fetch?: Fetch }): Promise<string> {
  const dueAt = new Date(o.now.getTime() + 2 * 60_000).toISOString();
  const query = `mutation { createPost(input: { text: ${JSON.stringify(o.text)}, channelId: ${JSON.stringify(o.channelId)}, schedulingType: automatic, mode: customScheduled, dueAt: ${JSON.stringify(dueAt)} }) { ... on PostActionSuccess { post { id } } ... on MutationError { message } } }`;
  const data = await gql<{ createPost: { post?: { id: string }; message?: string } }>(o.key, query, o.fetch);
  const id = data.createPost?.post?.id;
  if (!id) throw new BufferError(`Buffer did not accept the post: ${data.createPost?.message ?? "no id returned"}`);
  return `buffer:${id}`;
}
