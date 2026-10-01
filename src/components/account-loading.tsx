import { Brand } from "./brand";
import { Skeleton } from "./ui/skeleton";

export function AccountLoading({ label = "Loading your account…" }: { label?: string }) {
  return (
    <main className="grid min-h-screen place-items-center bg-background p-5">
      <div className="w-full max-w-sm text-center">
        <div className="flex justify-center">
          <Brand />
        </div>
        <Skeleton className="mx-auto mt-10 h-2 w-44" />
        <p className="mt-4 text-sm text-muted-foreground" role="status">
          {label}
        </p>
      </div>
    </main>
  );
}
