import Link from "next/link";
import { cookies } from "next/headers";
import { CheckIcon, MailIcon } from "@/components/icons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmedOrderExpiry } from "@/components/confirmed-order-expiry";
import { getDictionary, resolveLocale } from "@/lib/i18n/dictionaries";

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order } = await searchParams;
  const locale = resolveLocale((await cookies()).get("kolshop.locale")?.value);
  const t = getDictionary(locale);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-16">
      <ConfirmedOrderExpiry />
      <Card className="w-full text-center">
        <CardContent className="flex flex-col items-center gap-5 py-4">
          <div className="grid size-24 place-items-center rounded-full bg-success/10">
            <span className="grid size-14 place-items-center rounded-full bg-success text-success-foreground shadow-cozy">
              <CheckIcon className="size-7" />
            </span>
          </div>

          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
            {t.success.title}
          </h1>

          {order && (
            <div className="inline-flex flex-col items-center gap-1 rounded-full border border-border bg-muted/50 px-6 py-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t.success.orderNumber}
              </span>
              <span className="font-display text-xl font-semibold text-primary">
                {order}
              </span>
            </div>
          )}

          <Alert className="mx-auto max-w-md text-left">
            <MailIcon />
            <AlertDescription>{t.success.simulationNote}</AlertDescription>
          </Alert>

          <Button size="lg" nativeButton={false} render={<Link href="/" />}>
            {t.success.orderAgain}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
