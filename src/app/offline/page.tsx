import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="offline-page">
      <span className="brand-mark">n</span>
      <p className="eyebrow">YOUR LITTLE SALON BOOK</p>
      <h1>A little offline moment.</h1>
      <p>Reconnect to discover live availability or make changes to an appointment.</p>
      <Link className="button button-dark" href="/">Back to Naie</Link>
    </main>
  );
}
