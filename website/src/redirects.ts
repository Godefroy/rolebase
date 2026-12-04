import type { AstroUserConfig } from 'astro'

type Redirects = NonNullable<AstroUserConfig['redirects']>

// Exact paths, shipped as 301 at the top of dist/_redirects; wildcards in public/_redirects
export const redirects: Redirects = {
  '/sitemap.xml': '/sitemap-index.xml',
  '/demande-demo': '/fr/contact',
  '/book-a-demo': '/en/contact',
  '/tarifs': '/fr/pricing',
  '/pricing': '/en/pricing',

  // The API reference moved under the Developers section: the `/:lang/api/*`
  // splat lives in `public/_redirects`.

  // Renamed developer pages
  '/en/developers/getting-started': '/en/developers/install-self-host',
  '/fr/developers/getting-started': '/fr/developers/install-self-host',
  '/en/developers/custom-integrations': '/en/developers/use-the-api',
  '/fr/developers/custom-integrations': '/fr/developers/use-the-api',

  // The guides have no index page: their section root is the documentation
  '/en/guides': '/en/docs',
  '/fr/guides': '/fr/docs',
  '/de/guides': '/de/docs',

  // Removed glossary entry "Topic/Sujet" → Discussions documentation
  '/en/glossary/sujet': '/en/docs/threads',
  '/fr/glossary/sujet': '/fr/docs/threads',

  // Platform feature pages (old site → new /features)
  '/plateforme/flowchart': '/en/features',
  '/plateforme/organigramme': '/fr/features',
  '/plateforme/roles': '/fr/features',
  '/plateforme/team-management': '/en/features',
  '/plateforme/gestion-equipe': '/fr/features',
  '/plateforme/tasks': '/en/features',
  '/plateforme/taches': '/fr/features',
  '/plateforme/subjects': '/en/features',
  '/plateforme/sujets': '/fr/features',
  '/plateforme/meetings': '/en/features',
  '/plateforme/reunions': '/fr/features',
  '/plateforme/knowledge-management': '/fr/features',
  '/plateforme/onboarding-offboarding': '/fr/features',
  '/plateforme/annuaire-intelligent': '/fr/features',
  '/plateforme/recherche-intelligente': '/fr/features',
  '/plateforme/capture-du-knowledge': '/fr/features',
  '/plateforme/registre-des-decisions': '/fr/features',
  '/plateforme/comptes-rendus-de-reunions': '/fr/features',
  '/plateforme/diffusion-de-linformation': '/fr/features',
  '/plateforme/reunions-dequipe': '/fr/features',
  '/plateforme/responsabilites-des-equipes': '/fr/features',
  '/plateforme/optimisation-des-temps-de-reunions': '/fr/features',
  '/plateforme/resumes-de-reunion-par-ia': '/fr/features',
  '/plateforme/fil-dactualites': '/fr/features',
  '/plateforme/next-step-de-reunion': '/fr/features',

  // Alternatives
  '/alternatives': '/fr/features',
  '/alternatives/holaspirit': '/fr/blog/alternative-holaspirit',
  '/alternatives/glassfrog': '/fr/blog/alternative-glassfrog',
  '/alternatives/notion': '/fr/features',
  '/alternatives/slite': '/fr/features',
  '/alternatives/lucidchart': '/fr/features',

  // Pour qui → homepage (no equivalent in new site)
  '/pour-qui/pme': '/fr',
  '/pour-qui/entreprise-liberee': '/fr',
  '/pour-qui/equipe-autonome': '/fr',

  // Main page redirects (old site → new localized site)
  '/contact': '/fr/contact',
  '/blog': '/fr/blog',
  '/cas-clients': '/fr/client-cases',
  '/cas-clients/scop-evea': '/fr/client-cases/scop-evea',
  '/cas-clients/lonestone': '/fr/client-cases/lonestone',
  '/glossaire-rbm': '/fr/glossary',
  '/privacy': '/fr/privacy',
  '/legal': '/fr/legal',
  '/conditions-generales-de-vente': '/fr/terms',
  '/conditions-dutilisation-de-lia-par-rolebase': '/fr/legal',
  '/faq': '/fr',
  '/integrations': '/fr/features',
  '/calculateur-deconomie-de-temps': '/fr',

  // Documentation redirects (old /documentation/* → new /fr/docs/*)
  '/documentation/pour-commencer': '/fr/docs/getting-started',
  '/documentation/onboarding-rolebase': '/fr/docs/getting-started',
  '/documentation/creer-organigramme': '/fr/docs/org-chart',
  '/documentation/partager-organigramme': '/fr/docs/org-chart',
  '/documentation/import-organisation': '/fr/docs/import',
  '/documentation/google-calendar': '/fr/docs/apps-integrations',
  '/documentation/inviter-des-collaborateurs': '/fr/docs/members',
  '/documentation/supprimer-un-collaborateur': '/fr/docs/members',
  '/documentation/creer-modele-reunion': '/fr/docs/meetings',
  '/documentation/reunion-recurrente': '/fr/docs/meetings',
  '/documentation/utilisation-des-reunions-dequipe-dans-rolebase':
    '/fr/docs/meetings',
  '/documentation/comment-generer-un-resume-de-reunion-par-ia-avec-rolebase':
    '/fr/docs/meetings',
  '/documentation/comment-utiliser-les-next-steps-de-reunion-dans-rolebase':
    '/fr/docs/meetings',
  '/documentation/utilisation-du-registre-des-decisions-sur-rolebase':
    '/fr/docs/decisions',
  '/documentation/comment-utiliser-le-fil-dactualites-rolebase':
    '/fr/docs/news-feed',
  '/documentation/page-blanche': '/fr/docs/threads',
  '/documentation/comment-capturer-votre-connaissance-interne-avec-rolebase':
    '/fr/docs/threads',
  '/documentation/comment-utiliser-la-recherche-intelligente-de-rolebase':
    '/fr/docs',

  // Blog redirects: pre-2026 posts (FR old slugs)
  '/blog/10-bonnes-pratiques-pour-la-gouvernance-collaborative':
    '/fr/blog/collaborative-governance',
  '/blog/10-conseils-pour-des-retours-constructifs-entre-pairs':
    '/fr/blog/peer-feedback',
  '/blog/3-solutions-pour-ameliorer-la-communication-dequipe':
    '/fr/blog/team-communication',
  '/blog/5-etapes-pour-optimiser-vos-reunions-dequipe':
    '/fr/blog/productive-meetings',
  '/blog/7-outils-essentiels-pour-la-gestion-dequipes-horizontales':
    '/fr/blog/horizontal-tools',
  '/blog/checklist-mise-en-place-dune-structure-horizontale':
    '/fr/blog/horizontal-checklist',
  '/blog/comment-attribuer-des-roles-en-reunion':
    '/fr/blog/governance-meeting',
  '/blog/comment-decider-en-collectif-avec-la-decision-par-consentement':
    '/fr/blog/consent-decision',
  '/blog/comment-definir-les-roles-dans-une-organisation-horizontale':
    '/fr/blog/define-roles',
  '/blog/comment-donner-un-feedback-constructif-avec-la-methode-oscar':
    '/fr/blog/oscar-feedback',
  '/blog/comment-faire-des-comptes-rendus-de-reunions-gagner-du-temps-nourrir-la-documentation-interne':
    '/fr/blog/meeting-minutes',
  '/blog/comment-integrer-lamelioration-continue-au-management-horizontal':
    '/fr/blog/horizontal-transition',
  '/blog/comment-integrer-le-feedback-dans-la-gestion-horizontale':
    '/fr/blog/peer-feedback',
  '/blog/comment-la-gestion-horizontale-renforce-la-confiance':
    '/fr/blog/horizontal-transition',
  '/blog/creer-un-organigramme-pour-votre-entreprise':
    '/fr/blog/create-org-chart',
  '/blog/differences-entre-structure-plate-et-hierarchique':
    '/fr/blog/flat-vs-hierarchical',
  '/blog/faq-management-horizontal-et-productivite-dequipe':
    '/fr/blog/horizontal-faq',
  '/blog/guide-complet-sur-lanalyse-de-sentiment-dequipe':
    '/fr/blog/team-communication',
  '/blog/guide-complet-transition-vers-un-management-horizontal':
    '/fr/blog/horizontal-transition',
  '/blog/guide-ultime-des-organigrammes-open-source':
    '/fr/blog/open-source-org-chart-tools',
  '/blog/holacratie-vs-sociocratie-quelles-differences':
    '/fr/blog/holacracy-vs-sociocracy',
  '/blog/introduction-a-la-sociocratie-une-approche-dynamique-de-la-gouvernance':
    '/fr/blog/sociocracy-intro',
  '/blog/introduction-a-lholacratie-repenser-la-gouvernance-organisationnelle':
    '/fr/blog/holacracy-intro',
  '/blog/introduction-au-role-based-management-votre-solution-contre-les-silos':
    '/fr/blog/role-based-management',
  '/blog/introduction-aux-methodes-agiles': '/fr/blog/management-movement',
  '/blog/la-reunion-de-gouvernance-pour-faire-evoluer-son-organisation':
    '/fr/blog/governance-meeting',
  '/blog/la-reunion-tactique-ou-reunion-de-triage': '/fr/blog/tactical-meeting',
  '/blog/la-reunionite-aigue-definition-en-entreprise-et-nos-solutions-pour-y-dire-stop':
    '/fr/blog/meeting-overload',
  '/blog/le-role-de-leader-en-holacratie': '/fr/blog/holacracy-leader',
  '/blog/leadership-horizontal-vs-leadership-traditionnel':
    '/fr/blog/horizontal-leadership',
  '/blog/les-meilleures-solutions-open-source-pour-creer-un-organigramme':
    '/fr/blog/open-source-org-chart-tools',
  '/blog/management-horizontal-vs-vertical-avantages-et-differences':
    '/fr/blog/horizontal-vs-vertical',
  '/blog/mieux-attribuer-les-roles-avec-lelection-sans-candidat':
    '/fr/blog/election-without-candidate',
  '/blog/pourquoi-remplacer-la-fiche-de-poste-par-des-roles':
    '/fr/blog/roles-vs-job-descriptions',
  '/blog/reunion-a-distance-efficaces-nos-secrets-pour-lentreprise-hybride-ou-full-remote':
    '/fr/blog/remote-meetings',
  '/blog/reunionite-le-pourquoi-selon-un-chercheur-et-nos-5-conseils-pour-la-combattre':
    '/fr/blog/meeting-overload',

  // Blog redirects: 2026 posts (EN old slugs)
  '/blog/the-dynamic-organisational-chart-or-the-org-chart-of-the-future':
    '/en/blog/dynamic-org-chart',
  '/blog/the-movement-that-has-been-questioning-management-for-over-50-years':
    '/en/blog/management-movement',
  '/blog/the-no-1-pitfall-of-business-owners-when-scaling-and-how-to-avoid-it':
    '/en/blog/scaling-pitfall',
  '/blog/the-subtle-but-constant-ways-your-team-is-losing-energy-and-focus':
    '/en/blog/team-energy-loss',
  '/blog/why-hierarchy-isnt-a-very-good-way-of-organising-work-today':
    '/en/blog/hierarchy-problems',
  '/blog/how-to-craft-incredibly-productive-meetings':
    '/en/blog/productive-meetings',
  '/blog/how-to-actually-make-project-handovers-between-teams-efficient':
    '/en/blog/project-handovers',

  // Blog posts merged into the page that now covers the topic
  '/fr/blog/agile-methods': '/fr/blog/management-movement',
  '/en/blog/agile-methods': '/en/blog/management-movement',
  '/fr/blog/assign-roles-meetings': '/fr/blog/governance-meeting',
  '/en/blog/assign-roles-meetings': '/en/blog/governance-meeting',
  '/fr/blog/continuous-improvement': '/fr/blog/horizontal-transition',
  '/en/blog/continuous-improvement': '/en/blog/horizontal-transition',
  '/fr/blog/feedback-horizontal': '/fr/blog/peer-feedback',
  '/en/blog/feedback-horizontal': '/en/blog/peer-feedback',
  '/fr/blog/horizontal-trust': '/fr/blog/horizontal-transition',
  '/en/blog/horizontal-trust': '/en/blog/horizontal-transition',
  '/fr/blog/meeting-overload-tips': '/fr/blog/meeting-overload',
  '/en/blog/meeting-overload-tips': '/en/blog/meeting-overload',
  '/fr/blog/open-source-org-charts': '/fr/blog/open-source-org-chart-tools',
  '/en/blog/open-source-org-charts': '/en/blog/open-source-org-chart-tools',
  '/fr/blog/optimize-meetings': '/fr/blog/productive-meetings',
  '/en/blog/optimize-meetings': '/en/blog/productive-meetings',
  '/fr/blog/sentiment-analysis': '/fr/blog/team-communication',
  '/en/blog/sentiment-analysis': '/en/blog/team-communication',
}
