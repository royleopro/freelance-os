"use client";

import { useState, useMemo } from "react";
import type { TacheAvecProjet, SousTache, TacheStatut } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { handleTacheStatusChange } from "@/lib/tache-service";
import { formatDoDate, isDatePassed } from "@/lib/recurrence";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Clock, ArrowUpDown, RotateCw } from "lucide-react";
import { toast } from "sonner";

interface ListViewProps {
  taches: TacheAvecProjet[];
  sousOuTaches: Record<string, SousTache[]>;
  onEdit: (tache: TacheAvecProjet) => void;
}

type SortField = "titre" | "projet" | "etiquette" | "statut" | "temps_estime" | "sous_taches" | "do_date";
type SortOrder = "asc" | "desc";

const statutLabels: Record<TacheStatut, string> = {
  backlog: "Backlog",
  a_faire: "À faire",
  en_cours: "En cours",
  review: "Review",
  termine: "Terminé",
};

const getStatutColor = (statut: TacheStatut) => {
  switch (statut) {
    case "backlog":
      return "bg-gray-500/10 text-gray-300";
    case "a_faire":
      return "bg-blue-500/10 text-blue-300";
    case "en_cours":
      return "bg-amber-500/10 text-amber-300";
    case "review":
      return "bg-purple-500/10 text-purple-300";
    case "termine":
      return "bg-green-500/10 text-green-300";
  }
};

export function ListView({
  taches,
  sousOuTaches,
  onEdit,
}: ListViewProps) {
  const supabase = createClient();
  const [sortField, setSortField] = useState<SortField>("titre");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");

  const sortedTaches = useMemo(() => {
    const sorted = [...taches].sort((a, b) => {
      let aVal: string | number | null | undefined, bVal: string | number | null | undefined;

      switch (sortField) {
        case "titre":
          aVal = a.titre.toLowerCase();
          bVal = b.titre.toLowerCase();
          break;
        case "projet":
          aVal = a.projets?.nom || "";
          bVal = b.projets?.nom || "";
          break;
        case "etiquette":
          aVal = a.etiquette || "";
          bVal = b.etiquette || "";
          break;
        case "statut":
          aVal = a.statut;
          bVal = b.statut;
          break;
        case "temps_estime":
          aVal = a.temps_estime || 0;
          bVal = b.temps_estime || 0;
          break;
        case "sous_taches":
          aVal = (sousOuTaches[a.id] || []).length;
          bVal = (sousOuTaches[b.id] || []).length;
          break;
        case "do_date":
          aVal = a.do_date || "9999-12-31";
          bVal = b.do_date || "9999-12-31";
          break;
      }

      if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
      if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [taches, sortField, sortOrder, sousOuTaches]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const handleStatutChange = async (tache: TacheAvecProjet, newStatut: string | null) => {
    if (!newStatut) return;
    try {
      const isRecurrenceApplied = await handleTacheStatusChange(tache, newStatut);

      if (isRecurrenceApplied) {
        toast.success("Tâche terminée, prochaine occurrence créée");
      } else {
        toast.success("Statut mis à jour");
      }
    } catch (error) {
      toast.error("Erreur lors de la mise à jour");
    }
  };

  const renderSortHeader = (field: SortField, label: string) => (
    <TableHead
      key={field}
      className="cursor-pointer hover:text-foreground transition-colors select-none"
      onClick={() => handleSort(field)}
    >
      <div className="flex items-center gap-1">
        {label}
        <ArrowUpDown className="w-3 h-3" />
      </div>
    </TableHead>
  );

  return (
    <div className="border border-[var(--border)] rounded-lg overflow-hidden">
      <Table>
        <TableHeader className="bg-[var(--card)]">
          <TableRow className="border-b border-[var(--border)]">
            {renderSortHeader("titre", "Titre")}
            {renderSortHeader("projet", "Projet")}
            {renderSortHeader("etiquette", "Étiquette")}
            {renderSortHeader("statut", "Statut")}
            {renderSortHeader("do_date", "Date")}
            {renderSortHeader("temps_estime", "Temps")}
            {renderSortHeader("sous_taches", "Sous-tâches")}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedTaches.map((tache) => {
            const completed = (sousOuTaches[tache.id] || []).filter(
              (s) => s.terminee
            ).length;
            const total = (sousOuTaches[tache.id] || []).length;

            return (
              <TableRow
                key={tache.id}
                className="border-b border-[var(--border)] hover:bg-secondary cursor-pointer"
                onClick={() => onEdit(tache)}
              >
                <TableCell className="font-medium">{tache.titre}</TableCell>
                <TableCell>
                  {tache.projets ? (
                    <span className="text-xs px-2 py-1 bg-blue-500/10 text-blue-300 rounded">
                      {tache.projets.nom}
                    </span>
                  ) : (
                    <span className="text-gray-500">—</span>
                  )}
                </TableCell>
                <TableCell>
                  {tache.etiquette ? (
                    <span className="text-xs px-2 py-1 bg-[var(--brand-accent)]/10 text-[var(--brand-accent)] rounded">
                      {tache.etiquette}
                    </span>
                  ) : (
                    <span className="text-gray-500">—</span>
                  )}
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Select
                    value={tache.statut}
                    onValueChange={(value) =>
                      handleStatutChange(tache, value)
                    }
                  >
                    <SelectTrigger className={`w-32 text-xs ${getStatutColor(tache.statut)} bg-transparent border-0 h-7 px-2`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(statutLabels).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  {tache.do_date ? (
                    <div
                      className={`text-xs px-2 py-1 rounded flex items-center gap-1 ${
                        isDatePassed(tache.do_date) && tache.statut !== "termine"
                          ? "bg-red-500/10 text-red-300"
                          : "bg-gray-500/10 text-gray-300"
                      }`}
                    >
                      {tache.recurrence !== "aucune" && <RotateCw className="w-3 h-3" />}
                      {formatDoDate(tache.do_date)}
                    </div>
                  ) : (
                    <span className="text-gray-500">—</span>
                  )}
                </TableCell>
                <TableCell>
                  {tache.temps_estime ? (
                    <div className="flex items-center gap-1 text-sm">
                      <Clock className="w-3 h-3" />
                      {tache.temps_estime}h
                    </div>
                  ) : (
                    <span className="text-gray-500">—</span>
                  )}
                </TableCell>
                <TableCell>
                  {total > 0 ? (
                    <span className="text-xs">
                      {completed}/{total}
                    </span>
                  ) : (
                    <span className="text-gray-500">—</span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
