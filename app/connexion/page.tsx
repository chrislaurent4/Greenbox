import { signIn } from "@/auth";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
async function login(form: FormData) {
  "use server";
  try {
    await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      redirectTo: "/espace-client/mon-abonnement",
    });
  } catch (e) {
    if (!(e instanceof AuthError)) throw e;
    redirect("/connexion?erreur=1");
  }
}
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string }>;
}) {
  return (
    <main className="login">
      <div className="hero">
        <img src="/basket.svg" alt="Panier de légumes bio" width="320" />
      </div>
      <form action={login}>
        <small>GREENBOX · DÉMONSTRATION</small>
        <h1>Bienvenue</h1>
        <label>
          Adresse e-mail
          <input
            required
            type="email"
            name="email"
            defaultValue="demo@example.test"
            autoComplete="email"
          />
        </label>
        <label>
          Mot de passe
          <input
            required
            type="password"
            name="password"
            autoComplete="current-password"
          />
        </label>
        {(await searchParams).erreur && (
          <p role="alert">Connexion impossible. Vérifiez vos identifiants.</p>
        )}
        <button>Se connecter</button>
        <p>
          Utilisez le mot de passe local affiché par <code>npm run setup</code>.
        </p>
      </form>
    </main>
  );
}
