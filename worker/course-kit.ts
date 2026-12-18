import type { Env } from "./types";

const lessons = [
  ["an extra pair of hands", "a pen, some paper and five minutes"],
  ["where should we look", "what does a good result look like"],
  ["just talk it through", "start with the result you want"],
];

export type Contact = { id: number; state: string; email_address: string; fields?: { source?: string } };
type Subscriber = { subscriber: Contact };
type List = { subscribers: Contact[]; pagination: { has_next_page: boolean } };
type Draft = {
  id: number; subject: string; content: string; preview_text: string; email_template: { id: number } | null;
  public: boolean; send_at: string | null; status?: string;
  subscriber_filter?: { all: { type: string; ids: number[] }[]; any?: unknown; none?: unknown }[];
};
function emptyGroup(value: unknown) { return value == null || (Array.isArray(value) && value.length === 0); }

type Broadcast = { broadcast: Draft };

export function validId(id: number) { return Number.isSafeInteger(id) && id > 0; }

export class CourseKit {
  constructor(private env: Env) {}

  private async request<T>(path: string, method = "GET", data?: object): Promise<T> {
    const response = await fetch("https://api.kit.com/v4/" + path, {
      method, redirect: "manual", signal: AbortSignal.timeout(10000),
      headers: { "X-Kit-Api-Key": this.env.KIT_API_KEY, "Content-Type": "application/json" },
      body: data && JSON.stringify(data),
    });
    if (!response.ok) throw new Error("Course provider unavailable");
    return await response.json() as T;
  }

  async contact(email: string, id?: number) {
    let person: Contact;
    if (id) {
      person = (await this.request<Subscriber>("subscribers/" + id)).subscriber;
    } else {
      const results = await this.request<List>("subscribers?status=all&email_address=" + encodeURIComponent(email));
      if (!Array.isArray(results.subscribers) || results.subscribers.length > 1 || results.pagination.has_next_page !== false)
        throw new Error("Ambiguous subscriber");
      // The inbox owner has confirmed the course. Never reactivate an existing opt-out.
      person = results.subscribers[0] ?? (await this.request<Subscriber>("subscribers", "POST", {
        email_address: email, state: "active", fields: { source: "resources-course" },
      })).subscriber;
    }
    if (!validId(person.id) || (id && id !== person.id) || person.email_address.toLowerCase() !== email)
      throw new Error("Course recipient changed");
    return person;
  }

  async tag(person: Contact, name: string) {
    const { tag } = await this.request<{ tag: { name: string; id: number } }>("tags", "POST", { name });
    if (tag.name !== name || !validId(tag.id)) throw new Error("Unexpected tag");
    const { subscriber } = await this.request<Subscriber>(`tags/${tag.id}/subscribers/${person.id}`, "POST", {});
    if (subscriber.id !== person.id) throw new Error("Unexpected subscriber");
    return tag.id;
  }

  async prepare(day: number, draftId: number, tagId: number, person: Contact) {
    if (!validId(tagId) || !validId(draftId)) throw new Error("Missing course configuration");
    const { broadcast: draft } = await this.request<Broadcast>("broadcasts/" + draftId);
    const templateId = draft.email_template?.id;
    const draftStatus = draft.status ?? (await this.stats(draftId)).status;
    if (draft.id !== draftId || draftStatus !== "draft" || draft.send_at !== null || draft.public !== false
        || !draft.content?.trim() || !templateId || !validId(templateId) || draft.subject !== lessons[day][0]
        || draft.preview_text !== lessons[day][1]) throw new Error("Unapproved course draft");

    const { subscribers, pagination } = await this.request<List>(`tags/${tagId}/subscribers?status=all`);
    if (pagination.has_next_page !== false || subscribers.length !== 1 || subscribers[0].id !== person.id
        || subscribers[0].email_address.toLowerCase() !== person.email_address.toLowerCase()
        || subscribers[0].state !== "active") throw new Error("Course audience mismatch");

    // A broadcast without a filter goes to the whole account. Never inherit targeting from a draft.
    return async (marker: string, sendAt: number) => {
      const { broadcast } = await this.request<Broadcast>("broadcasts", "POST", {
        subject: draft.subject, content: draft.content, preview_text: draft.preview_text,
        email_template_id: templateId, description: marker,
        public: false, published_at: null, send_at: new Date(sendAt).toISOString(),
        subscriber_filter: [{ all: [{ type: "tag", ids: [tagId] }] }],
      });
      const groups = broadcast.subscriber_filter;
      const filter = groups?.[0]?.all?.[0];
      if (!validId(broadcast.id) || broadcast.public !== false || (broadcast.status !== undefined && !["scheduled", "queued"].includes(broadcast.status))
          || !broadcast.send_at || groups?.length !== 1 || !emptyGroup(groups[0].any) || !emptyGroup(groups[0].none)
          || groups[0].all.length !== 1 || filter?.type !== "tag" || filter.ids.length !== 1 || filter.ids[0] !== tagId)
        throw new Error("Review scheduled broadcast");
      return broadcast.id;
    };
  }

  private async stats(id: number) {
    const { broadcast } = await this.request<{
      broadcast: { id: number; stats: { status: string; recipients: number } };
    }>(`broadcasts/${id}/stats`);
    if (broadcast.id !== id) throw new Error("Wrong broadcast");
    return broadcast.stats;
  }

  async sent(id: number) {
    const { status, recipients } = await this.stats(id);
    if (["scheduled", "queued", "sending"].includes(status)) return false;
    if (status !== "completed" || recipients !== 1) throw new Error("Review course send");
    return true;
  }

  async finish(person: Contact) {
    if (person.fields?.source === "resources-course") {
      const { subscriber } = await this.request<Subscriber>("subscribers/" + person.id, "PUT", {
        email_address: person.email_address, fields: { source: "onlinesourdough" },
      });
      if (subscriber.id !== person.id || subscriber.fields?.source !== "onlinesourdough")
        throw new Error("Review newsletter membership");
    } else if (person.fields?.source !== "onlinesourdough") {
      // Preserve opt-ins for other brands. Include this tag in the Monday recipient segment.
      await this.tag(person, "OSM course complete");
    }
  }
}
