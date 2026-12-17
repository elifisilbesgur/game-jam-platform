// Yayınlanmış oyunun kalıcı sayfası. Adres ilk kayıtta belirlenir ve değişmez.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GamePlayer } from "@/components/game-player";
import { formatDate } from "@/lib/datetime";
import { fileUrl } from "@/lib/storage/files";
import { getPublishedGame } from "@/modules/games/service";

export const metadata: Metadata = { title: "Oyun" };

export default function GamePage({ params }: PageProps<"/oyunlar/[slug]">) {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-10">
      <Suspense fallback={<p className="text-sm text-zinc-500">Yükleniyor…</p>}>
        <Content params={params} />
      </Suspense>
    </main>
  );
}

async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await connection();
  const game = await getPublishedGame(slug);
  if (!game) notFound();
  const version = game.finalVersion;
  const youtube = game.videoUrl?.match(/^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/)?.[1];

  return (
    <>
      <div>
        <Link href="/oyunlar" className="text-sm text-zinc-500 hover:underline">
          ← Oyunlar
        </Link>
        <h1 className="mt-2 text-3xl font-bold">{game.title}</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {game.team.name} ·{" "}
          <Link href={`/etkinlik/${game.event.slug}`} className="underline">
            {game.event.name}
          </Link>
          {game.publishedAt ? ` · ${formatDate(game.publishedAt)}` : ""}
        </p>
      </div>

      {version?.kind === "HTML5" ? (
        <GamePlayer versionId={version.id} entryPath={version.entryPath ?? "index.html"} title={game.title} />
      ) : game.coverFileId ? (
        // eslint-disable-next-line @next/next/no-img-element -- herkese açık kapak görseli
        <img src={fileUrl(game.coverFileId)} alt={`${game.title} kapak görseli`} className="w-full rounded-md" />
      ) : null}

      <div className="flex flex-wrap gap-3 text-sm">
        {version?.kind === "LINK" && version.linkUrl && (
          <a href={version.linkUrl} target="_blank" rel="noopener noreferrer nofollow" className="rounded-md bg-zinc-900 px-4 py-2 font-medium text-white">
            Oyunu indir / oyna
          </a>
        )}
        {game.downloadUrl && (
          <a href={game.downloadUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline">
            İndirme bağlantısı
          </a>
        )}
        {game.githubUrl && (
          <a href={game.githubUrl} target="_blank" rel="noopener noreferrer nofollow" className="underline">
            Kaynak kodu (GitHub)
          </a>
        )}
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">Oyun hakkında</h2>
        <p className="whitespace-pre-line">{game.description}</p>
        <dl className="grid gap-2 text-sm sm:grid-cols-3">
          {game.genre && (
            <div>
              <dt className="text-xs text-zinc-500">Tür</dt>
              <dd>{game.genre}</dd>
            </div>
          )}
          {game.engine && (
            <div>
              <dt className="text-xs text-zinc-500">Motor</dt>
              <dd>{game.engine}</dd>
            </div>
          )}
          {game.technologies && (
            <div>
              <dt className="text-xs text-zinc-500">Teknolojiler</dt>
              <dd>{game.technologies}</dd>
            </div>
          )}
        </dl>
      </section>

      {game.howToPlay && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-medium">Nasıl oynanır?</h2>
          <p className="whitespace-pre-line text-sm">{game.howToPlay}</p>
        </section>
      )}

      {youtube && (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtube}`}
          title={`${game.title} tanıtım videosu`}
          className="aspect-video w-full rounded-md"
          allowFullScreen
        />
      )}
      {!youtube && game.videoUrl && (
        <a href={game.videoUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-sm underline">
          Tanıtım videosu
        </a>
      )}

      {game.screenshots.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-medium">Ekran görüntüleri</h2>
          <div className="grid gap-2 sm:grid-cols-3">
            {game.screenshots.map((s) => (
              // eslint-disable-next-line @next/next/no-img-element -- herkese açık görsel
              <img key={s.id} src={fileUrl(s.fileId)} alt={`${game.title} ekran görüntüsü`} className="rounded-md" />
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">Ekip</h2>
        <ul className="text-sm">
          {game.team.members.map((m) => (
            <li key={m.userId}>
              {m.user.name}
              {game.credits.find((c) => c.userId === m.userId)?.role ? ` — ${game.credits.find((c) => c.userId === m.userId)?.role}` : ""}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
