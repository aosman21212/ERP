import SettingsNav from "@/components/SettingsNav";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-0px)]">
      <SettingsNav />
      {children}
    </div>
  );
}
