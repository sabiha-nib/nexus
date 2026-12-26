import { Shell } from "@/components/shell";
import { StoreProvider } from "@/components/store";
import { loadDataset } from "@/lib/db/repository";
export const revalidate = 300;
export default async function ProductLayout({ children }: { children: React.ReactNode }) { const { data, mode } = await loadDataset(); return <StoreProvider base={data} mode={mode}><Shell>{children}</Shell></StoreProvider>; }
