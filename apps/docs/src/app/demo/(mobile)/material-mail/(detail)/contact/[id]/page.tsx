import { mail } from "@/demo/material-mail/api/mail";
import Contact from "@/demo/material-mail/page/contact";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await mail.find(id);
  return <Contact mail={data} />;
}
