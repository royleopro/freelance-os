"use client";

import { useEffect, useState, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import type { PublicationLinkedIn, PublicationLinkedInAvecProjet } from "@/lib/types";
import { PublicationDialog } from "./publication-dialog";
import { MarkPublishedDialog } from "./mark-published-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, MoreHorizontal, Pencil, Trash2, ExternalLink, Calendar } from "lucide-react";
import { toast } from "sonner";

const THEMES = [
  "Design",
  "Développement",
  "Business",
  "Stratégie",
  "Personal branding",
  "Conseil",
  "Autre",
];

const STATUT_CONFIG: Record<
  string,
  { label: string; className: string; color: string }
> = {
  brouillon: {
    label: "Brouillon",
    className: "bg-gray-500/20 text-muted-foreground border-gray-500/30",
    color: "text-muted-foreground",
  },
  planifie: {
    label: "Planifiée",
    className: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    color: "text-blue-400",
  },
  publie: {
    label: "Publiée",
    className: "bg-green-500/20 text-green-400 border-green-500/30",
    color: "text-green-400",
  },
  archive: {
    label: "Archivée",
    className: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    color: "text-yellow-400",
  },
};

export default function LinkedInPage() {
  const supabase = createClient();
  const [publications, setPublications] = useState<PublicationLinkedInAvecProjet[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPublication, setEditingPublication] =
    useState<PublicationLinkedIn | null>(null);
  const [markPublishedDialogOpen, setMarkPublishedDialogOpen] = useState(false);
  const [selectedForPublish, setSelectedForPublish] = useState<PublicationLinkedIn | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PublicationLinkedIn | null>(null);
  const [selectedTheme, setSelectedTheme] = useState<string>("");
  const [selectedProjet, setSelectedProjet] = useState<string>("");

  const fetchPublications = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from("publications_linkedin")
        .select("*, projets:projet_id(nom)")
        .order("created_at", { ascending: false });

      setPublications((data as PublicationLinkedInAvecProjet[]) || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPublications();
  }, [supabase]);

  // Get unique themes
  const availableThemes = useMemo(() => {
    const themes = new Set(publications.map((p) => p.theme));
    return Array.from(themes).sort();
  }, [publications]);

  // Get unique projects
  const availableProjets = useMemo(() => {
    const projets = new Map<string, string>();
    publications.forEach((p) => {
      if (p.projet_id && p.projets?.nom) {
        projets.set(p.projet_id, p.projets.nom);
      }
    });
    return Array.from(projets.entries())
      .sort((a, b) => a[1].localeCompare(b[1]));
  }, [publications]);

  // Filter and group publications
  const filtered = useMemo(() => {
    return publications.filter((p) => {
      if (selectedTheme && p.theme !== selectedTheme) return false;
      if (selectedProjet && p.projet_id !== selectedProjet) return false;
      return true;
    });
  }, [publications, selectedTheme, selectedProjet]);

  const grouped = useMemo(() => {
    const groups: Record<string, PublicationLinkedInAvecProjet[]> = {
      brouillon: [],
      planifie: [],
      publie: [],
      archive: [],
    };
    filtered.forEach((p) => {
      groups[p.statut].push(p);
    });
    return groups;
  }, [filtered]);

  // Dashboard stats
  const stats = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const totalPubs = publications.length;
    const pubsThisMonth = publications.filter((p) => {
      if (p.statut !== "publie" || !p.date_publication) return false;
      const pubDate = new Date(p.date_publication);
      return pubDate.getMonth() === currentMonth && pubDate.getFullYear() === currentYear;
    }).length;

    const upcoming = publications.filter(
      (p) => p.statut === "planifie" && p.date_planifiee && new Date(p.date_planifiee) > now
    );

    const drafts = publications.filter((p) => p.statut === "brouillon").length;

    return { totalPubs, pubsThisMonth, upcoming, drafts };
  }, [publications]);

  const handleOpenDialog = () => {
    setEditingPublication(null);
    setDialogOpen(true);
  };

  const handleEditPublication = (pub: PublicationLinkedInAvecProjet) => {
    setEditingPublication(pub);
    setDialogOpen(true);
  };

  const handleMarkPublished = (pub: PublicationLinkedInAvecProjet) => {
    setSelectedForPublish(pub);
    setMarkPublishedDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    const { error } = await supabase
      .from("publications_linkedin")
      .delete()
      .eq("id", deleteTarget.id);

    if (error) {
      toast.error("Erreur", { description: "Impossible de supprimer la publication." });
    } else {
      toast.success("Publication supprimée");
      fetchPublications();
    }
    setDeleteTarget(null);
  };

  const handleArchive = async (pub: PublicationLinkedInAvecProjet) => {
    const { error } = await supabase
      .from("publications_linkedin")
      .update({ statut: "archive" })
      .eq("id", pub.id);

    if (error) {
      toast.error("Erreur", { description: error.message });
    } else {
      toast.success("Publication archivée");
      fetchPublications();
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">LinkedIn</h1>
          <p className="text-brand-muted text-sm">Gérez vos publications LinkedIn</p>
        </div>
        <Button
          onClick={handleOpenDialog}
          className="gap-2 bg-brand-accent text-[var(--background)] hover:bg-[emerald-500]"
        >
          <Plus className="w-4 h-4" />
          Nouvelle publication
        </Button>
      </div>

      {/* Dashboard Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-[var(--border)]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-brand-muted">
              Total publications
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalPubs}</div>
          </CardContent>
        </Card>

        <Card className="border-[var(--border)]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-brand-muted">
              Ce mois-ci
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pubsThisMonth}</div>
            <p className="text-xs text-brand-muted mt-1">Publiées</p>
          </CardContent>
        </Card>

        <Card className="border-[var(--border)]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-brand-muted">
              À venir
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.upcoming.length}</div>
            {stats.upcoming.length > 0 && (
              <div className="text-xs text-brand-muted mt-2 space-y-1">
                {stats.upcoming.slice(0, 3).map((p) => (
                  <div key={p.id} className="truncate">
                    {p.date_planifiee && formatDate(p.date_planifiee)}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-[var(--border)]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-brand-muted">
              Brouillons
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.drafts}</div>
            <p className="text-xs text-brand-muted mt-1">En attente</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      {!loading && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-3">
          <Select value={selectedTheme} onValueChange={(v) => setSelectedTheme(v ?? "")}>
            <SelectTrigger className="w-full sm:w-48 bg-[var(--card)] border-[var(--border)]">
              <SelectValue placeholder="Tous les thèmes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Tous les thèmes</SelectItem>
              {availableThemes.map((theme) => (
                <SelectItem key={theme} value={theme}>
                  {theme}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedProjet} onValueChange={(v) => setSelectedProjet(v ?? "")}>
            <SelectTrigger className="w-full sm:w-48 bg-[var(--card)] border-[var(--border)]">
              <SelectValue placeholder="Tous les projets" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Tous les projets</SelectItem>
              {availableProjets.map(([id, nom]) => (
                <SelectItem key={id} value={id}>
                  {nom}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Publications grouped by status */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-brand-muted">Chargement...</div>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([status, pubs]) => {
            const config = STATUT_CONFIG[status];
            if (pubs.length === 0) return null;

            return (
              <div key={status} className="space-y-3">
                <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full ${config.color}`} />
                  {config.label} ({pubs.length})
                </h2>

                <div className="space-y-2">
                  {pubs.map((pub) => (
                    <div
                      key={pub.id}
                      className="group flex items-start justify-between gap-4 rounded-lg border border-[var(--border)] bg-[var(--card)] p-4 hover:border-[white/10] transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start gap-3 mb-2">
                          <div className="flex-1">
                            <h3 className="font-medium text-foreground truncate">
                              {pub.titre}
                            </h3>
                            <p className="text-sm text-brand-muted line-clamp-2 mt-1">
                              {pub.contenu}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 mt-3">
                          <span className="inline-block px-2 py-1 rounded text-xs bg-[var(--background)] text-gray-300 border border-[var(--border)]">
                            {pub.theme}
                          </span>

                          {pub.projets?.nom && (
                            <span className="inline-block px-2 py-1 rounded text-xs bg-[var(--background)] text-gray-300 border border-[var(--border)]">
                              {pub.projets.nom}
                            </span>
                          )}

                          {pub.date_planifiee && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs bg-[var(--background)] text-gray-300 border border-[var(--border)]">
                              <Calendar className="w-3 h-3" />
                              {formatDate(pub.date_planifiee)}
                            </span>
                          )}

                          {pub.date_publication && (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs bg-[var(--background)] text-gray-300 border border-[var(--border)]">
                              <Calendar className="w-3 h-3" />
                              {formatDate(pub.date_publication)}
                            </span>
                          )}
                        </div>

                        {pub.lien_figma && (
                          <a
                            href={pub.lien_figma}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 mt-2 text-xs text-brand-accent hover:underline"
                          >
                            <ExternalLink className="w-3 h-3" />
                            Figma
                          </a>
                        )}
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger className="inline-flex h-8 w-8 items-center justify-center rounded-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-secondary cursor-pointer">
                          <MoreHorizontal className="h-4 w-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEditPublication(pub)}>
                            <Pencil className="w-4 h-4" />
                            Modifier
                          </DropdownMenuItem>

                          {pub.statut === "planifie" && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleMarkPublished(pub)}
                              >
                                <ExternalLink className="w-4 h-4" />
                                Marquer comme publié
                              </DropdownMenuItem>
                            </>
                          )}

                          {pub.statut !== "archive" && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleArchive(pub)}
                              >
                                <span>Archiver</span>
                              </DropdownMenuItem>
                            </>
                          )}

                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => setDeleteTarget(pub)}
                          >
                            <Trash2 className="w-4 h-4" />
                            Supprimer
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="text-brand-muted mb-2">
                {publications.length === 0
                  ? "Aucune publication pour l'instant"
                  : "Aucune publication pour ces filtres"}
              </div>
              {publications.length === 0 && (
                <Button
                  onClick={handleOpenDialog}
                  size="sm"
                  className="mt-4 bg-brand-accent text-[var(--background)] hover:bg-[emerald-500]"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Créer une publication
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Dialogs */}
      <PublicationDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        publication={editingPublication}
        onSaved={fetchPublications}
      />

      <MarkPublishedDialog
        open={markPublishedDialogOpen}
        onOpenChange={setMarkPublishedDialogOpen}
        publication={selectedForPublish}
        onSaved={fetchPublications}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cette publication ?</AlertDialogTitle>
            <AlertDialogDescription>
              Êtes-vous sûr de vouloir supprimer{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.titre}
              </span>{" "}
              ? Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 text-foreground hover:bg-red-700"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
