"use client";
import { useActionState, useOptimistic } from "react";
import { Heart } from "lucide-react";
import { updateFrequency, favorite } from "./actions";
const options = {
  weekly: "Hebdomadaire",
  biweekly: "Toutes les deux semaines",
  monthly: "Mensuelle",
};
type Choice = keyof typeof options;
export function FrequencyForm({ current }: { current: Choice }) {
  const [state, dispatch, pending] = useActionState(updateFrequency, {
    success: false,
  });
  const [shown, setShown] = useOptimistic(current);
  return (
    <form
      action={(data) => {
        setShown(data.get("frequency") as Choice);
        dispatch(data);
      }}
    >
      <label htmlFor="frequency">
        Fréquence de livraison · <b>{options[shown]}</b>
      </label>
      <div className="controls">
        <select
          key={current}
          name="frequency"
          id="frequency"
          defaultValue={current}
          aria-invalid={!!state.errors?.frequency}
          aria-describedby="feedback"
        >
          {Object.entries(options).map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
        <button disabled={pending}>
          {pending ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>
      <div aria-live="polite" id="feedback">
        {!pending && (state.errors?.frequency?.[0] ?? state.message)}
      </div>
    </form>
  );
}
export function FavoriteButton({
  id,
  active,
  name,
}: {
  id: number;
  active: boolean;
  name: string;
}) {
  const [state, action, busy] = useActionState(favorite, { success: false });
  return (
    <form action={action}>
      <input type="hidden" name="productId" value={id} />
      <input type="hidden" name="intent" value={active ? "remove" : "add"} />
      <button
        aria-pressed={active}
        disabled={busy}
        aria-label={"Favori · " + name}
      >
        <Heart size={20} fill={active ? "currentColor" : "none"} />
      </button>
      <span role="alert">{state.message}</span>
    </form>
  );
}
