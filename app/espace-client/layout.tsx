import { signOut } from "@/auth";
import { LogOut } from "lucide-react";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <main>
      <div className="row">
        <h1>Mon abonnement</h1>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/connexion" });
          }}
        >
          <button className="exit">
            <LogOut size={16} />
            Déconnexion
          </button>
        </form>
      </div>
      {children}
    </main>
  );
}
