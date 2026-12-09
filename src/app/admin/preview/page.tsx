import AdminPreview from "@/components/AdminPreview";
import { getSessionUser } from "@/lib/auth";

// Render per request so the auth cookie is always re-checked.
export const dynamic = "force-dynamic";

/**
 * The live-preview document for the admin visual editor. It renders
 * ONLY the draft the admin panel posts to it (see AdminPreview) —
 * never published content — and without an admin session it renders
 * nothing but a sign-in notice, so the route is useless logged out.
 */
export default async function AdminPreviewPage() {
  const user = await getSessionUser();

  if (!user) {
    return (
      <div className="admin-preview-blocked">
        <p>Sign in to the admin to use the live preview.</p>
      </div>
    );
  }

  return <AdminPreview />;
}
