import PrintConsole from "@/components/PrintConsole";

export default function Home() {
  const defaultSn = process.env.ZEBRA_DEFAULT_SN ?? "";
  const hasKey = Boolean(process.env.ZEBRA_API_KEY);
  return <PrintConsole defaultSn={defaultSn} hasKey={hasKey} />;
}
