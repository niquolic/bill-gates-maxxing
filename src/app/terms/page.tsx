import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Conditions d’utilisation — Northstar",
  description: "Conditions d’utilisation de Northstar.",
  robots: { index: false, follow: false },
};

const sections = [
  {
    title: "1. Objet et accès",
    body: "Northstar est un outil personnel de visualisation et de suivi budgétaire. Cette instance est destinée à un usage privé par son propriétaire. Elle n’est pas proposée comme un service ouvert au public et aucune inscription publique n’est proposée.",
  },
  {
    title: "2. Fonctionnalités bancaires",
    body: "La connexion à un établissement bancaire est facultative et passe par Enable Banking et le parcours d’authentification de l’établissement. Vous devez vérifier l’établissement sélectionné et lire les autorisations demandées avant de les accorder. Vous pouvez retirer une autorisation auprès de votre banque ou du prestataire lorsque cette possibilité est proposée.",
  },
  {
    title: "3. Informations financières et limites",
    body: "Les soldes, opérations et catégories affichés dépendent des informations transmises par les établissements bancaires et les prestataires. Des retards, indisponibilités, erreurs de catégorisation ou données incomplètes peuvent survenir. Northstar est un outil d’aide au suivi personnel : il ne fournit aucun conseil financier, fiscal, juridique ou en investissement et ne remplace pas les relevés officiels de votre banque.",
  },
  {
    title: "4. Sécurité et utilisation",
    body: "L’accès à l’instance et aux comptes techniques doit rester strictement privé. Vous êtes responsable de la sécurité de vos appareils et de vos identifiants. Il est interdit de tenter d’accéder aux données d’autrui, de contourner les mesures de sécurité ou d’utiliser l’application à des fins illicites.",
  },
  {
    title: "5. Services tiers",
    body: "Certaines fonctions reposent sur des services tiers, notamment Enable Banking pour l’agrégation bancaire, Vercel pour l’hébergement et Neon pour la base de données lorsque ces services sont configurés. Leur disponibilité et leurs conditions propres s’appliquent indépendamment de Northstar.",
  },
  {
    title: "6. Disponibilité et évolution",
    body: "Northstar est un projet fourni en l’état, sans garantie de disponibilité continue, d’absence d’erreur ou de conservation permanente des données. Ses fonctionnalités peuvent être modifiées, suspendues ou arrêtées. Conservez vos relevés et documents bancaires officiels indépendamment de l’application.",
  },
  {
    title: "7. Contact et confidentialité",
    body: "Pour toute question relative à ces conditions ou aux données personnelles, vous pouvez écrire à nicolas.debruycker22@gmail.com. Les modalités de traitement des données sont détaillées dans la politique de confidentialité.",
  },
];

export default function TermsPage() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-6 py-16 text-foreground">
      <Link href="/" className="text-sm text-muted-foreground underline underline-offset-4">← Retour à Northstar</Link>
      <p className="mt-10 text-sm font-medium uppercase tracking-[0.18em] text-muted-foreground">Northstar</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">Conditions d’utilisation</h1>
      <p className="mt-3 text-sm text-muted-foreground">Dernière mise à jour : 20 décembre 2026</p>
      <p className="mt-8 leading-7 text-muted-foreground">
        En accédant à Northstar, vous prenez connaissance des conditions suivantes. Cette instance est un projet personnel et privé.
      </p>
      <div className="mt-10 space-y-8">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-lg font-semibold">{section.title}</h2>
            <p className="mt-3 leading-7 text-muted-foreground">{section.body}</p>
          </section>
        ))}
      </div>
      <p className="mt-12 border-t border-border pt-6 text-sm text-muted-foreground">
        Consultez également notre <Link className="underline underline-offset-4" href="/privacy">politique de confidentialité</Link>.
      </p>
    </main>
  );
}
