"use client";

import { FormEvent, useState } from "react";

type Content = {
  id: string;
  title: string;
  description: string | null;
  published: boolean;
  sortOrder: number;
  content?: string;
  youtubeVideoId?: string | null;
};

export function SharedContentAdminPanel({
  kind,
  initialItems,
}: {
  kind: "strategies" | "videos";
  initialItems: Content[];
}) {
  const [items, setItems] = useState(initialItems);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    if (kind === "strategies") payload.content = String(payload.content ?? "");
    const response = await fetch(`/api/${kind}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error || "Unable to save content");
      return;
    }
    setItems((current) => [...current, data]);
    event.currentTarget.reset();
    setMessage("Content saved");
  }

  async function remove(id: string) {
    const response = await fetch(`/api/${kind}/${id}`, { method: "DELETE" });
    if (!response.ok) {
      setMessage("Unable to delete content");
      return;
    }
    setItems((current) => current.filter((item) => item.id !== id));
  }

  async function update(item: Content, changes: Record<string, unknown>) {
    const response = await fetch(`/api/${kind}/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.error || "Unable to update content");
      return;
    }
    setItems((current) => current.map((entry) => (entry.id === item.id ? data : entry)));
  }

  async function editTitle(item: Content) {
    const title = window.prompt("Title", item.title)?.trim();
    if (title && title !== item.title) {
      await update(item, { title });
    }
  }

  return (
    <section>
      <form onSubmit={submit}>
        <input name="title" placeholder="Title" required maxLength={200} />
        <textarea name="description" placeholder="Description" maxLength={1000} />
        {kind === "strategies" && <textarea name="content" placeholder="Strategy content" required maxLength={50000} />}
        <input name="youtubeUrl" placeholder="YouTube URL or video ID" required={kind === "videos"} />
        <input name="sortOrder" type="number" min="0" max="100000" defaultValue="0" />
        <label><input name="published" type="checkbox" value="true" /> Published</label>
        <button type="submit">Create</button>
      </form>
      {message && <p role="status">{message}</p>}
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.title} ({item.published ? "published" : "draft"})
            <button type="button" onClick={() => editTitle(item)}>Edit title</button>
            <button type="button" onClick={() => update(item, { published: !item.published })}>
              {item.published ? "Unpublish" : "Publish"}
            </button>
            <button type="button" onClick={() => remove(item.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
