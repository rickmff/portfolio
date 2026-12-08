import EditSite from "../[id]/edit/page";

export default function NewSite() {
  return EditSite({ params: Promise.resolve({ id: "new" }) });
}
