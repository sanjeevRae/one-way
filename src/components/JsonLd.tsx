/**
 * Renders one JSON-LD record as an inline script. Server component —
 * the records are built by the helpers in src/lib/seo.ts.
 */
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
