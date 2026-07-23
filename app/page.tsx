"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Mood = "平静" | "开心" | "低落" | "忙碌" | "感激";

type Entry = {
  id: string;
  title: string;
  body: string;
  mood: Mood;
  date: string;
  tag: string;
};

const storageKey = "quiet-diary-entries";
const moods: Mood[] = ["平静", "开心", "低落", "忙碌", "感激"];

const starterEntries: Entry[] = [
  {
    id: "sample-1",
    title: "今天值得留下来的瞬间",
    body: "早上给自己泡了一杯热茶，终于把一直悬着的小事处理完。晚上散步时风很轻，突然觉得生活没有那么急。",
    mood: "平静",
    date: new Date().toISOString().slice(0, 10),
    tag: "日常",
  },
  {
    id: "sample-2",
    title: "一句提醒",
    body: "不要只记录发生了什么，也记录自己怎么慢慢走过来的。",
    mood: "感激",
    date: "2026-07-21",
    tag: "想法",
  },
];

const dateFormatter = new Intl.DateTimeFormat("zh-CN", {
  month: "long",
  day: "numeric",
  weekday: "short",
});

const fullDateFormatter = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "long",
  day: "numeric",
});

function today() {
  return new Date().toISOString().slice(0, 10);
}

function wordsOf(entries: Entry[]) {
  return entries.reduce((total, entry) => total + entry.body.trim().length, 0);
}

export default function Home() {
  const [entries, setEntries] = useState<Entry[]>(starterEntries);
  const [selectedId, setSelectedId] = useState(starterEntries[0].id);
  const [query, setQuery] = useState("");
  const [activeMood, setActiveMood] = useState<Mood | "全部">("全部");
  const [draft, setDraft] = useState<Entry>({
    id: crypto.randomUUID(),
    title: "",
    body: "",
    mood: "平静",
    date: today(),
    tag: "日常",
  });

  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    if (!saved) return;

    try {
      const parsed = JSON.parse(saved) as Entry[];
      if (Array.isArray(parsed) && parsed.length) {
        setEntries(parsed);
        setSelectedId(parsed[0].id);
      }
    } catch {
      window.localStorage.removeItem(storageKey);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(entries));
  }, [entries]);

  const selectedEntry = entries.find((entry) => entry.id === selectedId) ?? entries[0];

  const filteredEntries = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return entries.filter((entry) => {
      const matchesMood = activeMood === "全部" || entry.mood === activeMood;
      const matchesQuery =
        !normalizedQuery ||
        `${entry.title} ${entry.body} ${entry.tag}`
          .toLowerCase()
          .includes(normalizedQuery);
      return matchesMood && matchesQuery;
    });
  }, [activeMood, entries, query]);

  const streak = useMemo(() => {
    const days = new Set(entries.map((entry) => entry.date));
    let count = 0;
    const cursor = new Date(today());
    while (days.has(cursor.toISOString().slice(0, 10))) {
      count += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return count;
  }, [entries]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.title.trim() && !draft.body.trim()) return;

    const entry = {
      ...draft,
      id: crypto.randomUUID(),
      title: draft.title.trim() || "未命名的一天",
      body: draft.body.trim(),
      tag: draft.tag.trim() || "日常",
    };

    setEntries((current) => [entry, ...current]);
    setSelectedId(entry.id);
    setDraft({
      id: crypto.randomUUID(),
      title: "",
      body: "",
      mood: draft.mood,
      date: today(),
      tag: draft.tag || "日常",
    });
  }

  function removeEntry(id: string) {
    setEntries((current) => {
      const next = current.filter((entry) => entry.id !== id);
      if (selectedId === id) setSelectedId(next[0]?.id ?? "");
      return next;
    });
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#f8f4eb] text-[#201d1a]">
      <section className="relative grid min-h-screen grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="paper-grain pointer-events-none absolute inset-0 opacity-70" />
        <div className="relative flex flex-col gap-8 px-5 py-6 sm:px-8 lg:px-12">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#756958]">Quiet Diary</p>
              <h1 className="mt-2 text-4xl font-semibold tracking-normal text-[#221f1b] sm:text-6xl">
                慢慢写下今天
              </h1>
            </div>
            <div className="flex gap-2 rounded-full bg-white/70 p-1 shadow-sm shadow-[#9b8261]/10">
              {moods.slice(0, 3).map((mood) => (
                <button
                  className={`rounded-full px-4 py-2 text-sm transition ${
                    draft.mood === mood
                      ? "bg-[#2f5d50] text-white"
                      : "text-[#5d5448] hover:bg-[#efe5d4]"
                  }`}
                  key={mood}
                  onClick={() => setDraft((current) => ({ ...current, mood }))}
                  type="button"
                >
                  {mood}
                </button>
              ))}
            </div>
          </header>

          <div className="grid gap-5 sm:grid-cols-3">
            <StatCard label="连续记录" value={`${streak} 天`} />
            <StatCard label="日记数量" value={`${entries.length} 篇`} />
            <StatCard label="累计字数" value={`${wordsOf(entries)} 字`} />
          </div>

          <figure className="overflow-hidden rounded-[8px] border border-[#e1d3bf] bg-white/75 shadow-sm shadow-[#80694a]/10">
            <img
              alt="Quiet Diary 封面图，包含纸张、笔记本和钢笔"
              className="h-40 w-full object-cover sm:h-48"
              src="/og.png"
            />
          </figure>

          <form
            className="relative grid flex-1 gap-5 rounded-[8px] border border-[#e3d6c3] bg-[#fffaf1]/95 p-5 shadow-2xl shadow-[#80694a]/10 sm:p-7"
            onSubmit={handleSubmit}
          >
            <div className="absolute right-6 top-6 hidden h-24 w-24 rounded-full border border-[#d8c7ad] bg-[#f3dfbd] sm:block" />
            <div className="relative grid gap-4 sm:grid-cols-[1fr_150px]">
              <label className="grid gap-2">
                <span className="text-sm font-medium text-[#6c6256]">标题</span>
                <input
                  className="rounded-[8px] border border-[#dac9b1] bg-white px-4 py-3 text-lg outline-none transition focus:border-[#2f5d50] focus:ring-4 focus:ring-[#2f5d50]/10"
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, title: event.target.value }))
                  }
                  placeholder="今天发生了什么？"
                  value={draft.title}
                />
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-medium text-[#6c6256]">日期</span>
                <input
                  className="rounded-[8px] border border-[#dac9b1] bg-white px-4 py-3 outline-none transition focus:border-[#2f5d50] focus:ring-4 focus:ring-[#2f5d50]/10"
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, date: event.target.value }))
                  }
                  type="date"
                  value={draft.date}
                />
              </label>
            </div>

            <label className="relative grid gap-2">
              <span className="text-sm font-medium text-[#6c6256]">正文</span>
              <textarea
                className="min-h-[280px] resize-none rounded-[8px] border border-[#dac9b1] bg-white/95 px-4 py-4 leading-8 outline-none transition focus:border-[#2f5d50] focus:ring-4 focus:ring-[#2f5d50]/10"
                onChange={(event) =>
                  setDraft((current) => ({ ...current, body: event.target.value }))
                }
                placeholder="把今天的片段、情绪、念头，先放在这里。"
                value={draft.body}
              />
            </label>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="grid gap-2 sm:w-64">
                <span className="text-sm font-medium text-[#6c6256]">分类</span>
                <input
                  className="rounded-[8px] border border-[#dac9b1] bg-white px-4 py-3 outline-none transition focus:border-[#2f5d50] focus:ring-4 focus:ring-[#2f5d50]/10"
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, tag: event.target.value }))
                  }
                  value={draft.tag}
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm text-[#6c6256]">{draft.body.length} 字</span>
                <button
                  className="rounded-[8px] bg-[#2f5d50] px-6 py-3 font-medium text-white shadow-lg shadow-[#2f5d50]/20 transition hover:bg-[#254a40] focus:outline-none focus:ring-4 focus:ring-[#2f5d50]/20"
                  type="submit"
                >
                  保存日记
                </button>
              </div>
            </div>
          </form>
        </div>

        <aside className="relative border-l border-[#e5d9c6] bg-[#f0eadf]/90 px-5 py-6 sm:px-8 lg:max-h-screen lg:overflow-y-auto">
          <div className="sticky top-6 grid gap-6">
            <div className="rounded-[8px] border border-[#d9cbb7] bg-white/80 p-5">
              <p className="text-sm font-medium text-[#756958]">正在回看</p>
              {selectedEntry ? (
                <article className="mt-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-2xl font-semibold">{selectedEntry.title}</h2>
                      <p className="mt-2 text-sm text-[#73685b]">
                        {fullDateFormatter.format(new Date(selectedEntry.date))}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#e0efe2] px-3 py-1 text-sm text-[#245445]">
                      {selectedEntry.mood}
                    </span>
                  </div>
                  <p className="mt-5 whitespace-pre-wrap leading-7 text-[#403a33]">
                    {selectedEntry.body}
                  </p>
                  <div className="mt-5 flex items-center justify-between border-t border-[#eadfce] pt-4 text-sm text-[#756958]">
                    <span>{selectedEntry.tag}</span>
                    <button
                      className="text-[#9b4a3f] underline-offset-4 hover:underline"
                      onClick={() => removeEntry(selectedEntry.id)}
                      type="button"
                    >
                      删除
                    </button>
                  </div>
                </article>
              ) : (
                <p className="mt-4 text-[#756958]">写下第一篇后，这里会出现回看内容。</p>
              )}
            </div>

            <div className="grid gap-3">
              <input
                aria-label="搜索日记"
                className="rounded-[8px] border border-[#d6c8b4] bg-white px-4 py-3 outline-none transition focus:border-[#2f5d50] focus:ring-4 focus:ring-[#2f5d50]/10"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索标题、正文或分类"
                value={query}
              />
              <div className="flex flex-wrap gap-2">
                {(["全部", ...moods] as const).map((mood) => (
                  <button
                    className={`rounded-full px-3 py-2 text-sm transition ${
                      activeMood === mood
                        ? "bg-[#d66f45] text-white"
                        : "bg-white/80 text-[#665c50] hover:bg-[#f8decf]"
                    }`}
                    key={mood}
                    onClick={() => setActiveMood(mood)}
                    type="button"
                  >
                    {mood}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3">
              {filteredEntries.map((entry) => (
                <button
                  className={`rounded-[8px] border p-4 text-left transition ${
                    selectedId === entry.id
                      ? "border-[#2f5d50] bg-white shadow-md shadow-[#80694a]/10"
                      : "border-[#ded0bd] bg-white/60 hover:border-[#b9a68d] hover:bg-white"
                  }`}
                  key={entry.id}
                  onClick={() => setSelectedId(entry.id)}
                  type="button"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-[#73685b]">
                      {dateFormatter.format(new Date(entry.date))}
                    </span>
                    <span className="rounded-full bg-[#f4e0cf] px-2.5 py-1 text-xs text-[#7e482f]">
                      {entry.tag}
                    </span>
                  </div>
                  <h3 className="mt-3 line-clamp-1 font-semibold">{entry.title}</h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#5f5549]">
                    {entry.body || "还没有正文。"}
                  </p>
                </button>
              ))}
              {!filteredEntries.length && (
                <div className="rounded-[8px] border border-dashed border-[#cbbba4] p-6 text-center text-[#756958]">
                  没有找到匹配的日记
                </div>
              )}
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[8px] border border-[#e1d3bf] bg-white/70 p-4 shadow-sm shadow-[#80694a]/10">
      <p className="text-sm text-[#73685b]">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-[#2b2722]">{value}</p>
    </div>
  );
}
