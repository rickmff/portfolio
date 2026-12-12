import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { deleteSite, saveSite } from "@/app/admin/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { TitleInput } from "@/components/admin/Controls";
import { ImageField, Props, Select, Text } from "@/components/admin/Fields";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";

export default async function EditSite({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const isNew = id === "new";
  if (!isNew && !/^[1-9]\d*$/.test(id)) notFound();
  const [s] = isNew ? [undefined] : await db.select().from(schema.sites).where(eq(schema.sites.id, Number(id)));
  if (!isNew && !s) notFound();
  const projects = await db.select({ id: schema.projects.id, title: schema.projects.title }).from(schema.projects).orderBy(asc(schema.projects.title));
  return (
    <AdminForm
      action={saveSite}
      crumb={{ href: "/admin/traffic", label: "Traffic" }}
      title={s?.name ?? "New site"}
      viewHref={s ? `https://${s.domain}` : undefined}
      deleteAction={s ? deleteSite.bind(null, s.id) : undefined}
    >
      {s ? <input type="hidden" name="id" value={s.id} /> : null}
      <TitleInput name="name" defaultValue={s?.name} placeholder="Site name" required />
      <Props>
        <Text name="domain" label="Domain" icon="globe" defaultValue={s?.domain} placeholder="uselano.ai" required />
        <Text
          name="siteTag"
          label="Cloudflare site tag"
          icon="hash"
          defaultValue={s?.siteTag}
          placeholder="32 hex characters"
          hint="In Cloudflare Web Analytics, open the site: the tag is the siteTag in the address bar. It is not the token in the JS snippet."
        />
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
      </Props>
    </AdminForm>
  );
}
