/** Le client connecté, renvoyé par POST /auth/login.
 *  Prototype : les comptes de démo et de test sont en base (db/init/).
 *  En V1, la connexion passera par l'annuaire clients de Givaudan. */
export type User = {
  firstName: string;
  lastName: string;
  email: string;
  company: string;
};

/** Le compte de démo, pour pré-remplir l'écran de connexion (signalé « démo »). */
export const DEMO_EMAIL = "leonie.durand@company.com";
export const DEMO_PASSWORD = "umi2026";

/** Vérifie l'adresse et le mot de passe côté back. Rejette avec un message à afficher. */
export async function login(email: string, password: string): Promise<User> {
  let response: Response;
  try {
    response = await fetch("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    throw new Error("Connexion impossible. Vérifiez votre réseau.");
  }
  if (response.status === 401) {
    throw new Error("Adresse mail ou mot de passe incorrect.");
  }
  if (!response.ok) {
    throw new Error(
      "Connexion impossible pour le moment. Réessayez dans un instant.",
    );
  }
  const account = (await response.json()) as {
    email: string;
    first_name: string;
    last_name: string;
    company: string;
  };
  return {
    email: account.email,
    firstName: account.first_name,
    lastName: account.last_name,
    company: account.company,
  };
}
