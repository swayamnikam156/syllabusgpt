"use client";
import { useEffect, useState } from "react";
import { bearer } from "@/lib/auth";

const URL_FILES = `${process.env.NEXT_PUBLIC_API_URL}/files`;

export default function Files() {
  const [files, setFiles] = useState<string[]>([]);
  const [message, setMessage] = useState("Loading...");

  async function call(url: string, method = "GET") {
    const res = await fetch(url, { method, headers: { Authorization: await bearer() } })
      .catch(() => null);
    if (res?.ok) return res.json();
    setMessage(`Error: ${res?.status ?? "no connection"}`);
  }

  async function load() {
    const data = await call(URL_FILES);
    if (!data) return;
    setFiles(data.files);
    setMessage(data.files.length ? "" : "No files yet.");
  }

  async function remove(name: string) {
    if (await call(`${URL_FILES}?name=${encodeURIComponent(name)}`, "DELETE")) load();
  }

  useEffect(() => { load(); }, []);

  return (
    <main className="mx-auto max-w-2xl p-6 flex flex-col gap-4">
      <h1 className="text-3xl font-serif font-bold">My files</h1>
      <p>{message}</p>
      {files.map((f) => (
        <div key={f} className="flex justify-between gap-3 border-2 border-black rounded-lg p-3">
          <span className="break-all">{f}</span>
          <button className="font-bold underline" onClick={() => remove(f)}>Delete</button>
        </div>
      ))}
    </main>
  );
}