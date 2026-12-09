import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="text-[11px] uppercase tracking-[0.2em] text-stone">404</p>
      <h1 className="mt-3 font-serif text-5xl">This page is not in the archive.</h1>
      <p className="mt-4 text-sm text-stone">The work or the page may have moved.</p>
      <Link href="/works" className="mt-6 inline-block text-teal">Browse the works</Link>
    </div>
  );
}
