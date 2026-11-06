import Link from "next/link";
import { cookies } from "next/headers";
import { CheckIcon, MailIcon } from "@/components/icons";
import { Button } from "@/components/ui";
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
        <div className="card w-full p-8 text-center sm:p-12">
        <div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-success/10">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-success text-white shadow-[var(--shadow-cozy)]">
            <CheckIcon className="h-7 w-7" />
          </span>
        </div>

        <h1 className="mt-7 font-display text-3xl font-semibold tracking-tight text-espresso-900">
          {t.success.title}
        </h1>

        {order && (
          <div className="mt-5 inline-flex flex-col items-center gap-1 rounded-full border border-espresso-200 bg-cream-50 px-6 py-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t.success.orderNumber}
            </span>
            <span className="font-display text-xl font-semibold text-caramel-600">
              {order}
            </span>
          </div>
        )}

        <div className="mx-auto mt-8 flex max-w-md items-start gap-3 rounded-2xl bg-cream-100 px-5 py-4 text-left">
          <MailIcon className="mt-0.5 h-5 w-5 shrink-0 text-espresso-600" />
          <p className="text-sm leading-6 text-espresso-800">
            {t.success.simulationNote}
          </p>
        </div>

        <Link href="/" className="mt-8 inline-block">
          <Button size="lg">{t.success.orderAgain}</Button>
        </Link>
      </div>
    </main>
  );
}
