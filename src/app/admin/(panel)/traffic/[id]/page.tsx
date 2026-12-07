import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { deleteSite, saveSite } from "@/app/admin/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { TitleInput } from "@/components/admin/Controls";
import { ImageField, Prop, Props, Select, Text } from "@/components/admin/Fields";
import { db, schema } from "@/db";
import { publicOrigin, requireAdmin } from "@/lib/auth";
import { parseDomains } from "@/lib/traffic";

export default async function EditSite({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const isNew = id === "new";
  if (!isNew && !/^[1-9]\d*$/.test(id)) notFound();
  const [s] = isNew ? [undefined] : await db.select().from(schema.sites).where(eq(schema.sites.id, Number(id)));
  if (!isNew && !s) notFound();
  const projects = await db.select({ id: schema.projects.id, title: schema.projects.title }).from(schema.projects).orderBy(asc(schema.projects.title));
  const snippet = s ? `<script async src="${publicOrigin()}/t.js" data-site="${s.key}"></script>` : null;
  const domain = s ? parseDomains(s.domains)[0] : undefined;
  return (
    <AdminForm
      action={saveSite}
      crumb={{ href: "/admin/traffic", label: "Traffic" }}
      title={s?.name ?? "New site"}
      viewHref={domain ? `https://${domain}` : undefined}
      deleteAction={s ? deleteSite.bind(null, s.id) : undefined}
    >
      {s ? <input type="hidden" name="id" value={s.id} /> : null}
      <TitleInput name="name" defaultValue={s?.name} placeholder="Site name" required />
      <Props>
        <Text name="key" label="Key" icon="hash" defaultValue={s?.key} placeholder="lano" required hint="Lowercase, used in the snippet." />
        <Text name="domains" label="Domains" icon="globe" defaultValue={s?.domains} placeholder="uselano.ai, www.uselano.ai" required hint="Only pages on these hostnames (or their subdomains) count." />
        <Select
          name="projectId"
          label="Portfolio project"
          icon="grid"
          defaultValue={s?.projectId ? String(s.projectId) : ""}
          options={[{ value: "", label: "None" }, ...projects.map((p) => ({ value: String(p.id), label: p.title }))]}
          hint="The card uses this project's cover when the site has no image."
        />
        <ImageField label="Image" current={s?.coverUrl} />
        <Text name="sort" label="Order" type="number" icon="list" defaultValue={s?.sort ?? 0} />
        {snippet ? (
          <Prop label="Snippet" icon="link" hint="Paste it into the site's <head>. It sends one page view per page, with no cookies.">
            <code className="adm-pv mono adm-snippet">{snippet}</code>
          </Prop>
        ) : null}
      </Props>
    </AdminForm>
  );
}
