"use client";
import { useState } from "react";
import { bearer } from "@/lib/auth";

type Card = { question: string; model_answer: string };

export default function Flashcards() {
  const [topic, setTopic] = useState("");
  const [subject, setSubject] = useState("");
  const [cards, setCards] = useState<Card[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [message, setMessage] = useState("");

  async function make() {
    setMessage("Making cards...");
    setCards([]);
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/quiz`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: await bearer() },
      body: JSON.stringify({ topic, subject }),
    }).catch(() => null);
    if (!res?.ok) return setMessage(`Error: ${res?.status ?? "no connection"}`);
    const data = await res.json();
    setCards(data.questions);
    setIndex(0);
    setFlipped(false);
    setMessage(data.questions.length ? "" : "Not found in your material.");
  }

  function next() {
    setIndex((index + 1) % cards.length);
    setFlipped(false);
  }

  const box = "border-2 border-black rounded-lg p-3";
  const card = cards[index];
  return (
    <main className="mx-auto max-w-2xl p-6 flex flex-col gap-4">
      <h1 className="text-3xl font-serif font-bold">Flashcards</h1>
      <select className={box} aria-label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">All subjects</option><option>Physics</option><option>Chemistry</option><option>Maths</option><option>Biology</option><option>General</option></select>
      <input className={box} placeholder="Topic, for example Lenz law"
        value={topic} onChange={(e) => setTopic(e.target.value)} />
      <button className={`${box} bg-yellow-300 font-bold`} onClick={make}>Make cards</button>
      <p>{message}</p>
      {card && (
        <>
          <button className={`${box} min-h-48 text-xl`} onClick={() => setFlipped(!flipped)}>
            {flipped ? card.model_answer : card.question}
          </button>
          <button className={box} onClick={next}>Next ({index + 1} of {cards.length})</button>
        </>
      )}
    </main>
  );
}
