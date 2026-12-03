import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-start gap-3 py-16">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted-foreground">This page does not exist, or the member or ticker has no filings in the current data.</p>
      <Link href="/" className="text-primary underline-offset-4 hover:underline">Back to the live feed</Link>
    </div>
  );
}
