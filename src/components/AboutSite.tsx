/** Short, crawlable description of the service, folded away to keep the UI quiet. */
export function AboutSite() {
  return (
    <details className="group mx-auto w-full max-w-md border-t border-line pt-3 text-center">
      <summary className="tap-target mx-auto flex w-fit cursor-pointer list-none items-center justify-center font-sans text-xs tracking-wider text-ink-faint [&::-webkit-details-marker]:hidden">
        このサービスについて
      </summary>
      <p className="mt-2 px-2 text-left font-serif text-sm leading-relaxed tracking-wide text-ink-muted">
        ポケットメモリアルは、ログイン不要で使えるスマホ向けのお墓参り・追悼アプリです。お線香や花のお供え、お掃除などの所作を通じて、いつでも静かに故人を偲ぶことができます。データはすべてお使いの端末の中にだけ保存されます。
      </p>
    </details>
  );
}
