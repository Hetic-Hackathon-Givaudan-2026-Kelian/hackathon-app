/** Le client connecté, renvoyé par POST /auth/login.
 *  Prototype : les comptes de démo et de test sont en base (db/init/).
 *  En production, la connexion passerait par l'annuaire clients de Givaudan. */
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

export function initials(user: User): string {
  return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
}

/** Le contact Givaudan du compte de démo (fictif). */
export const DEMO_CONTACT = {
  name: "Camille Martin",
  role: "Chargée de clientèle arômes",
  email: "camille.martin@exemple.com",
  // Numéro fictif (plage réservée aux fictions par l'Arcep).
  phone: "01 99 00 12 34",
  phoneLink: "+33199001234",
  hours: "Du lundi au vendredi, de 9 h à 18 h",
};
