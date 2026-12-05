"use client";

import { Popover } from "@base-ui/react/popover";
import {
  Blocks,
  Bug,
  Braces,
  Briefcase,
  Building2,
  BookOpen,
  Calculator,
  Calendar,
  ChartBar,
  ChartLine,
  ChartPie,
  ClipboardList,
  Code2,
  Compass,
  Crosshair,
  Database,
  FileSpreadsheet,
  FolderKanban,
  GitBranch,
  GraduationCap,
  Handshake,
  ImagePlus,
  Kanban,
  KeyRound,
  Laptop,
  Layers,
  LayoutGrid,
  Lightbulb,
  ListChecks,
  Megaphone,
  Mic,
  MessageSquare,
  Network,
  Newspaper,
  Palette,
  PenTool,
  Podcast,
  Radio,
  Rocket,
  Search,
  Send,
  Server,
  Settings,
  Share2,
  ShieldCheck,
  Sigma,
  Target,
  Telescope,
  Terminal,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { ProjetType } from "@/lib/types";
import {
  COULEUR_PAR_DEFAUT,
  PROJET_COULEUR_LABELS,
  PROJET_COULEURS,
  couleurProjet,
  varCouleurProjet,
  type ProjetCouleur,
} from "@/lib/projet-couleur";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LOGO_TAILLE_MAX, LOGO_TYPES_ACCEPTES, extensionLogo, urlLogoProjet } from "@/lib/projet-logo";
import { cn } from "@/lib/utils";
import { useRef, useState } from "react";

/** Icône d'un projet : libellé affiché, mots-clés pour la recherche, composant lucide. */
export interface IconeProjet {
  label: string;
  mots: string;
  Icon: LucideIcon;
}

/**
 * Icônes proposées pour un projet. Clé stockée en base (projets.icone).
 * Les clés existantes (briefcase, building, target, code, laptop, rocket, megaphone, pen) sont conservées.
 */
export const ICONES_PROJET: Record<string, IconeProjet> = {
  // Admin
  settings: { label: "Réglages", mots: "paramètres configuration admin", Icon: Settings },
  shield: { label: "Sécurité", mots: "protection sécurité admin", Icon: ShieldCheck },
  users: { label: "Équipe", mots: "équipe personnes clients groupe", Icon: Users },
  usercog: { label: "Gestion des accès", mots: "droits rôles admin utilisateur", Icon: UserCog },
  keyround: { label: "Accès", mots: "clé mot de passe connexion", Icon: KeyRound },
  server: { label: "Serveur", mots: "infrastructure hébergement hosting admin", Icon: Server },
  // Code
  code: { label: "Code", mots: "développement programmation dev", Icon: Code2 },
  terminal: { label: "Terminal", mots: "ligne de commande script shell dev", Icon: Terminal },
  braces: { label: "Développement", mots: "code api json dev", Icon: Braces },
  gitbranch: { label: "Versions", mots: "git branche version dépôt", Icon: GitBranch },
  bug: { label: "Correction", mots: "bug test qualité debug", Icon: Bug },
  blocks: { label: "Composants", mots: "composant module brique librairie", Icon: Blocks },
  laptop: { label: "Ordinateur", mots: "ordi poste machine dev", Icon: Laptop },
  // Data
  database: { label: "Base de données", mots: "sql données stockage bdd", Icon: Database },
  chartbar: { label: "Statistiques", mots: "stats graphique barre chiffres", Icon: ChartBar },
  chartline: { label: "Tendances", mots: "évolution courbe suivi", Icon: ChartLine },
  chartpie: { label: "Répartition", mots: "camembert part pourcentage", Icon: ChartPie },
  filespreadsheet: { label: "Tableur", mots: "excel csv tableau feuille", Icon: FileSpreadsheet },
  sigma: { label: "Calcul", mots: "formule math somme analyse", Icon: Sigma },
  calculator: { label: "Chiffrage", mots: "devis budget estimation calcul", Icon: Calculator },
  // Organisation
  calendar: { label: "Planning", mots: "agenda date calendrier planning", Icon: Calendar },
  listchecks: { label: "Tâches", mots: "todo liste checklist tâches", Icon: ListChecks },
  kanban: { label: "Kanban", mots: "colonnes trello board workflow", Icon: Kanban },
  folderkanban: { label: "Dossier", mots: "projet dossier classeur", Icon: FolderKanban },
  network: { label: "Réseau", mots: "connexion relations graphe", Icon: Network },
  layoutgrid: { label: "Grille", mots: "mise en page tableau de bord", Icon: LayoutGrid },
  layers: { label: "Couches", mots: "étapes niveaux empilement", Icon: Layers },
  clipboardlist: { label: "Suivi", mots: "rapport liste suivi notes", Icon: ClipboardList },
  // Prospection
  target: { label: "Cible", mots: "objectif prospect ciblage", Icon: Target },
  crosshair: { label: "Ciblage", mots: "viser précision cible", Icon: Crosshair },
  search: { label: "Recherche", mots: "chercher trouver veille", Icon: Search },
  handshake: { label: "Accord", mots: "partenariat contrat deal signature", Icon: Handshake },
  telescope: { label: "Veille", mots: "observer tendance marché", Icon: Telescope },
  compass: { label: "Stratégie", mots: "direction cap plan", Icon: Compass },
  send: { label: "Envoi", mots: "email envoyer relance", Icon: Send },
  // Communication
  megaphone: { label: "Communication", mots: "annonce promo lancement", Icon: Megaphone },
  radio: { label: "Diffusion", mots: "émission broadcast", Icon: Radio },
  mic: { label: "Voix", mots: "micro podcast intervention parole", Icon: Mic },
  newspaper: { label: "Article", mots: "presse blog journal écrit", Icon: Newspaper },
  messagesquare: { label: "Échanges", mots: "discussion message chat", Icon: MessageSquare },
  share2: { label: "Réseaux", mots: "partage social linkedin", Icon: Share2 },
  podcast: { label: "Podcast", mots: "audio émission son", Icon: Podcast },
  // Activité
  briefcase: { label: "Mallette", mots: "mission client pro travail", Icon: Briefcase },
  building: { label: "Bâtiment", mots: "entreprise société bureau", Icon: Building2 },
  rocket: { label: "Lancement", mots: "lancement launch démarrage", Icon: Rocket },
  pen: { label: "Création", mots: "écriture rédaction design", Icon: PenTool },
  lightbulb: { label: "Idée", mots: "innovation réflexion idée", Icon: Lightbulb },
  bookopen: { label: "Documentation", mots: "doc lecture formation", Icon: BookOpen },
  graduationcap: { label: "Formation", mots: "cours apprentissage école", Icon: GraduationCap },
  palette: { label: "Design", mots: "couleurs graphisme créatif", Icon: Palette },
};

/** Icône utilisée quand le projet n'en a pas choisi une. */
export const ICONE_PAR_DEFAUT: Record<ProjetType, string> = {
  client: "briefcase",
  prospect: "target",
  interne: "building",
};

/** Clé d'icône effective : celle choisie, sinon celle du type. */
export function cleIconeProjet(projet: { icone?: string | null; type: ProjetType }): string {
  return projet.icone && ICONES_PROJET[projet.icone] ? projet.icone : ICONE_PAR_DEFAUT[projet.type];
}

/** Minuscules et sans accents, pour une recherche tolérante (« equipe » trouve « Équipe »). */
function normaliser(texte: string): string {
  return texte.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Pastille du projet : logo s'il existe (prioritaire), sinon couleur et icône. */
export function ProjetPastille({
  projet,
  taille = "md",
  className,
}: {
  projet: { couleur?: string | null; icone?: string | null; logo_path?: string | null; type: ProjetType };
  taille?: "sm" | "md";
  className?: string;
}) {
  const { Icon } = ICONES_PROJET[cleIconeProjet(projet)];
  const logo = urlLogoProjet(projet.logo_path);
  const dim = taille === "sm" ? "size-6" : "size-8";
  if (logo) {
    // Logo sur tuile neutre + point de couleur dans le coin : le logo garde ses couleurs
    return (
      <span className={cn("relative inline-flex shrink-0", dim, className)} aria-hidden>
        <span className="flex size-full items-center justify-center rounded-lg bg-secondary">
          {/* eslint-disable-next-line @next/next/no-img-element -- URL publique Supabase, pas d'optimisation nécessaire */}
          <img src={logo} alt="" className={cn("size-full object-contain", taille === "sm" ? "p-0.5" : "p-1")} />
        </span>
        <span
          className={cn("absolute -right-1 -bottom-1 rounded-full ring-2 ring-background", taille === "sm" ? "size-2.5" : "size-3")}
          style={{ background: varCouleurProjet(projet) }}
        />
      </span>
    );
  }
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-lg", dim, className)}
      style={{ background: varCouleurProjet(projet) }}
      aria-hidden
    >
      <Icon className={cn("text-background", taille === "sm" ? "size-3.5" : "size-4")} strokeWidth={2.25} />
    </span>
  );
}

/**
 * Sélecteur combiné couleur + icône. Le bouton (40 px, à gauche du nom) montre
 * l'aperçu tel qu'il apparaîtra sur le projet. Un clic ouvre un menu superposé
 * (ne décale pas le formulaire) avec trois onglets : Couleur, Icône et Logo.
 * Choisir une valeur ne ferme pas le menu. Choisir la valeur par défaut enregistre null.
 */
export function IdentiteChoix({
  couleur,
  icone,
  type,
  logoSrc,
  onCouleurChange,
  onIconeChange,
  onLogoChange,
}: {
  couleur: string | null;
  icone: string | null;
  type: ProjetType;
  /** URL de l'aperçu du logo (fichier choisi ou logo enregistré), ou null. */
  logoSrc: string | null;
  onCouleurChange: (couleur: ProjetCouleur | null) => void;
  onIconeChange: (icone: string | null) => void;
  /** Fichier choisi, ou null pour retirer le logo. */
  onLogoChange: (fichier: File | null) => void;
}) {
  const [erreurLogo, setErreurLogo] = useState<string | null>(null);
  const [recherche, setRecherche] = useState("");
  const inputLogo = useRef<HTMLInputElement>(null);
  const projet = { couleur, icone, type };

  function choisirLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const fichier = e.target.files?.[0];
    e.target.value = "";
    if (!fichier) return;
    if (!extensionLogo(fichier)) {
      setErreurLogo("Format non accepté : PNG, JPG, WebP ou SVG.");
      return;
    }
    if (fichier.size > LOGO_TAILLE_MAX) {
      setErreurLogo("Fichier trop lourd : 1 Mo maximum.");
      return;
    }
    setErreurLogo(null);
    onLogoChange(fichier);
  }

  const effectiveCouleur = couleurProjet({ couleur, type });
  const effectiveIcone = cleIconeProjet({ icone, type });
  const { Icon } = ICONES_PROJET[effectiveIcone];
  const palette = type === "interne" ? PROJET_COULEURS.internes : PROJET_COULEURS.externes;

  const requete = normaliser(recherche.trim());
  const iconesFiltrees = Object.entries(ICONES_PROJET).filter(
    ([cle, { label, mots }]) => !requete || normaliser(`${label} ${mots} ${cle}`).includes(requete),
  );

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label="Modifier la couleur et l'icône du projet"
        style={logoSrc ? undefined : { background: varCouleurProjet(projet) }}
        className={cn(
          "relative inline-flex size-10 shrink-0 items-center justify-center rounded-lg outline-none transition-transform hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring/50",
          logoSrc && "bg-secondary",
        )}
      >
        {logoSrc ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- aperçu local ou URL publique Supabase */}
            <img src={logoSrc} alt="" className="size-full object-contain p-1" />
            <span
              className="absolute -right-1 -bottom-1 size-3 rounded-full ring-2 ring-background"
              style={{ background: varCouleurProjet(projet) }}
              aria-hidden
            />
          </>
        ) : (
          <Icon className="size-4 text-background" strokeWidth={2.25} aria-hidden />
        )}
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner sideOffset={6} align="start" className="z-50">
          <Popover.Popup className="w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-lg outline-none">
            <Tabs defaultValue="couleur" className="gap-3">
              <TabsList className="w-full">
                <TabsTrigger value="couleur" className="flex-1">Couleur</TabsTrigger>
                <TabsTrigger value="icone" className="flex-1">Icône</TabsTrigger>
                <TabsTrigger value="logo" className="flex-1">Logo</TabsTrigger>
              </TabsList>

              <TabsContent value="couleur">
                <div className={cn("grid gap-1.5", palette.length > 8 ? "grid-cols-7" : "grid-cols-4")}>
                  {palette.map((cle) => {
                    const actif = effectiveCouleur === cle;
                    return (
                      <button
                        key={cle}
                        type="button"
                        aria-label={PROJET_COULEUR_LABELS[cle]}
                        aria-pressed={actif}
                        title={PROJET_COULEUR_LABELS[cle]}
                        onClick={() => onCouleurChange(cle === COULEUR_PAR_DEFAUT[type] ? null : cle)}
                        style={{ background: `var(--project-${cle})` }}
                        className={cn(
                          "size-8 rounded-full transition-transform hover:scale-105 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                          actif && "ring-2 ring-foreground ring-offset-2 ring-offset-popover",
                        )}
                      />
                    );
                  })}
                </div>
              </TabsContent>

              <TabsContent value="icone" className="space-y-2">
                <Input
                  type="search"
                  value={recherche}
                  onChange={(e) => setRecherche(e.target.value)}
                  placeholder="Rechercher une icône"
                  aria-label="Rechercher une icône"
                />
                {iconesFiltrees.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">Aucune icône trouvée.</p>
                ) : (
                  <div className="grid max-h-56 grid-cols-6 gap-1.5 overflow-y-auto p-0.5">
                    {iconesFiltrees.map(([cle, { label, Icon: IconeChoisie }]) => {
                      const actif = effectiveIcone === cle;
                      return (
                        <button
                          key={cle}
                          type="button"
                          aria-label={label}
                          aria-pressed={actif}
                          title={label}
                          onClick={() => onIconeChange(cle === ICONE_PAR_DEFAUT[type] ? null : cle)}
                          className={cn(
                            "flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                            actif && "bg-secondary text-foreground ring-1 ring-foreground",
                          )}
                        >
                          <IconeChoisie className="size-4" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="logo" className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-secondary">
                    {logoSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element -- aperçu local ou URL publique Supabase
                      <img src={logoSrc} alt="" className="size-full object-contain" />
                    ) : (
                      <ImagePlus className="size-5 text-muted-foreground" aria-hidden />
                    )}
                  </span>
                  <div className="flex min-w-0 flex-col items-start gap-1">
                    <input
                      ref={inputLogo}
                      type="file"
                      accept={LOGO_TYPES_ACCEPTES.join(",")}
                      className="sr-only"
                      onChange={choisirLogo}
                      tabIndex={-1}
                    />
                    <Button type="button" variant="outline" size="sm" onClick={() => inputLogo.current?.click()}>
                      {logoSrc ? "Remplacer" : "Importer un logo"}
                    </Button>
                    {logoSrc && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setErreurLogo(null);
                          onLogoChange(null);
                        }}
                      >
                        Retirer le logo
                      </Button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  PNG, JPG, WebP ou SVG, 1 Mo maximum. Le logo remplace la couleur et l&apos;icône sur le projet.
                </p>
                {erreurLogo && (
                  <p role="alert" className="text-xs text-destructive">
                    {erreurLogo}
                  </p>
                )}
              </TabsContent>
            </Tabs>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
