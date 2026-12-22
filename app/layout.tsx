import "./style.css";
import { Sprout } from "lucide-react";
export const metadata = { title: "GreenBox · Mon espace" };
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <header>
          <nav>
            <strong>
              <Sprout size={32} /> GreenBox
            </strong>
            <small>ESPACE CLIENT</small>
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}
