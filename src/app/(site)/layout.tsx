import { SiteFooter, SiteHeader } from "@/components/site";
export const revalidate = 300;
export default function SiteLayout({ children }: { children: React.ReactNode }) { return <><SiteHeader />{children}<SiteFooter /></>; }
