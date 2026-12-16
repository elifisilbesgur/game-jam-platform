import Link from "next/link";

// Geçici ana sayfa. Faz 4'te etkinliğin temasına göre değişen herkese açık sayfa gelecek.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Game Jam Platformu</h1>
      <p className="max-w-prose text-zinc-600 dark:text-zinc-400">
        Oyun geliştirme kampına başvuru, eğitim süreci, takım kurulumu, oyun teslimi ve jüri
        değerlendirmesi tek yerden yönetilir.
      </p>
      <div className="flex gap-3">
        <Link
          href="/giris"
          className="rounded-md bg-zinc-900 px-4 py-2 font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          Giriş yap
        </Link>
        <Link
          href="/panel"
          className="rounded-md border border-zinc-300 px-4 py-2 font-medium dark:border-zinc-700"
        >
          Panelim
        </Link>
      </div>
    </main>
  );
}
