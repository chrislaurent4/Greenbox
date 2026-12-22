import { Suspense } from "react";
import { redirect, unstable_rethrow } from "next/navigation";
import { CalendarDays, Check } from "lucide-react";
import { FavoriteButton, FrequencyForm } from "@/app/controls";
import { details, identity, historyFor, catalog, type Viewer } from "@/lib/api";
import { getFavorites } from "@/lib/favorites";
const date = (v: string) =>
  new Date(v).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
const amount = (v: number) =>
  v.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
function problem(e: unknown) {
  unstable_rethrow(e);
  return (
    <p role="alert">
      Données indisponibles. Actualisez la page pour réessayer.
    </p>
  );
}
async function Plan({ viewer }: { viewer: Viewer }) {
  try {
    const s = await details(viewer);
    return (
      <article>
        <div className="hero">
          <img width="340" src="/basket.svg" alt="" />
        </div>
        <div className="info">
          <small>
            ●{" "}
            {
              { active: "ACTIF", paused: "EN PAUSE", cancelled: "RÉSILIÉ" }[
                s.status
              ]
            }
          </small>
          <h2>{s.plan}</h2>
          <strong>{amount(s.monthlyPrice)}</strong> / mois
          <p>
            <CalendarDays size={18} />
            {s.pausedUntil
              ? "En pause jusqu’au " + date(s.pausedUntil)
              : "Prochaine livraison le " + date(s.nextDelivery)}
          </p>
          {s.status === "active" && <FrequencyForm current={s.frequency} />}
        </div>
      </article>
    );
  } catch (e) {
    return problem(e);
  }
}
async function Favorites({ viewer }: { viewer: Viewer }) {
  try {
    const [items, rows] = await Promise.all([
      catalog(),
      getFavorites(viewer.userId),
    ]);
    return (
      <div className="grid">
        {items.map((p) => (
          <div key={p.id} className="product">
            {p.id <= 4 && (
              <img src={"/product" + p.id + ".svg"} width="110" alt="" />
            )}
            <b>{p.name}</b>
            <FavoriteButton
              id={p.id}
              active={rows.some((f) => f.productId === p.id)}
              name={p.name}
            />
          </div>
        ))}
      </div>
    );
  } catch (e) {
    return problem(e);
  }
}
async function History({ viewer }: { viewer: Viewer }) {
  try {
    const items = await historyFor(viewer);
    return (
      <section>
        {items.length === 0 && <p>Aucune commande.</p>}
        {items.map((o) => (
          <div className="order" key={o.id}>
            <b>#{o.id}</b>
            <span>{date(o.date)}</span>
            <span>{o.items} articles</span>
            <strong>{amount(o.total)}</strong>
            <span>
              {o.status === "delivered" && <Check size={15} />}{" "}
              {
                {
                  delivered: "Livrée",
                  pending: "En cours",
                  cancelled: "Annulée",
                }[o.status]
              }
            </span>
          </div>
        ))}
      </section>
    );
  } catch (e) {
    return problem(e);
  }
}
function Skeleton() {
  return (
    <div role="status" className="skeleton">
      Chargement…
    </div>
  );
}
export default async function Page() {
  const viewer = await identity();
  if (!viewer) redirect("/connexion");
  return (
    <>
      <Suspense fallback={<Skeleton />}>
        <Plan viewer={viewer} />
      </Suspense>
      <h2>Mes produits préférés</h2>
      <Suspense fallback={<Skeleton />}>
        <Favorites viewer={viewer} />
      </Suspense>
      <h2>Mes dernières commandes</h2>
      <Suspense fallback={<Skeleton />}>
        <History viewer={viewer} />
      </Suspense>
    </>
  );
}
