import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Politique de confidentialité — Northstar",
  description: "Informations sur le traitement des données dans Northstar.",
  robots: { index: false, follow: false },
};

const sections = [
  {
    title: "1. Responsable et périmètre",
    body: (
      <>
        Northstar est un projet personnel de gestion et de visualisation des finances. Pour toute question relative aux données traitées par cette instance, vous pouvez contacter le responsable à l’adresse{" "}
        <a className="underline underline-offset-4" href="mailto:nicolas.debruycker22@gmail.com">nicolas.debruycker22@gmail.com</a>.
        Cette instance est destinée à un usage personnel et privé, et non à une mise à disposition du public.
      </>
    ),
  },
  {
    title: "2. Données susceptibles d’être traitées",
    body: (
      <>
        Selon les fonctionnalités utilisées, Northstar peut traiter les informations de comptes bancaires (établissement, intitulé et identifiants de compte), soldes, opérations, dates, montants, libellés, catégories et informations nécessaires à la connexion. Les données proviennent des établissements bancaires via Enable Banking, ou peuvent être saisies manuellement. Des données techniques nécessaires au fonctionnement et à la sécurité du service peuvent également être traitées par l’hébergeur.
      </>
    ),
  },
  {
    title: "3. Finalités",
    body: (
      <>
        Ces informations sont utilisées uniquement pour afficher les comptes, consolider les soldes, présenter et catégoriser les opérations, établir des budgets et assurer la synchronisation demandée. Elles ne sont pas utilisées pour de la publicité ciblée, du profilage commercial, ni vendues ou louées.
      </>
    ),
  },
  {
    title: "4. Services tiers et circulation des données",
    body: (
      <>
        La connexion bancaire s’appuie sur Enable Banking. L’application est hébergée sur Vercel et peut utiliser une base de données PostgreSQL hébergée par Neon. Ces prestataires traitent les informations nécessaires à leurs services, conformément à leurs propres conditions et politiques de confidentialité. Les données bancaires ne sont pas volontairement transmises à d’autres tiers. Les traitements et lieux d’hébergement effectifs dépendent de la configuration des comptes et services utilisés.
      </>
    ),
  },
  {
    title: "5. Sécurité",
    body: (
      <>
        L’application est conçue pour limiter l’accès aux données et protéger les secrets de connexion. Les secrets techniques doivent être conservés dans les variables d’environnement et ne doivent jamais être partagés. Aucun système informatique ne pouvant garantir une sécurité absolue, évitez d’utiliser cette instance depuis un appareil ou un réseau non sécurisé. N’utilisez pas cette instance pour gérer les finances d’autres personnes.
      </>
    ),
  },
  {
    title: "6. Conservation et suppression",
    body: (
      <>
        Les informations sont conservées tant qu’elles sont nécessaires au fonctionnement de l’instance et jusqu’à leur suppression par son responsable. La révocation du consentement bancaire auprès de la banque ou d’Enable Banking empêche les accès futurs autorisés par ce consentement, mais ne supprime pas automatiquement les données déjà enregistrées dans Northstar. Pour demander leur suppression ou poser une question, écrivez à l’adresse de contact ci-dessus.
      </>
    ),
  },
  {
    title: "7. Vos droits",
    body: (
      <>
        Lorsque la réglementation sur la protection des données s’applique, vous pouvez notamment demander l’accès, la rectification, l’effacement ou la limitation des données vous concernant, et vous opposer à certains traitements. Contactez le responsable à l’adresse indiquée plus haut. Vous pouvez également introduire une réclamation auprès de la CNIL (www.cnil.fr).
      </>
    ),
  },
  {
    title: "8. Mise à jour",
    body: <>Cette politique peut être mise à jour si les fonctionnalités, les prestataires ou les traitements évoluent. La date de mise à jour est indiquée ci-dessous.</>,
  },
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-6 py-16 text-foreground">
      <Link href="/" className="text-sm text-muted-foreground underline underline-offset-4">← Retour à Northstar</Link>
      <p className="mt-10 text-sm font-medium uppercase tracking-[0.18em] text-muted-foreground">Northstar</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight">Politique de confidentialité</h1>
      <p className="mt-3 text-sm text-muted-foreground">Dernière mise à jour : 20 décembre 2026</p>
      <p className="mt-8 leading-7 text-muted-foreground">
        Cette page explique quelles informations peuvent être traitées lorsque Northstar est utilisé et à quelles fins. Northstar est actuellement un projet personnel, non ouvert à l’inscription du public.
      </p>
      <div className="mt-10 space-y-8">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-lg font-semibold">{section.title}</h2>
            <p className="mt-3 leading-7 text-muted-foreground">{section.body}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
