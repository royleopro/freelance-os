# Maquettes

Pages HTML autonomes (aucun serveur nécessaire) : ouvrir `dashboard.html` dans le navigateur, la sidebar permet de passer d'une page à l'autre.

- Données d'exemple, comportements simulés (synchro Qonto, sauvegarde, import CSV, export, connexion : mot de passe `demo`, Google Agenda).
- Mode sombre par défaut. Les tokens de couleur sont dans le `<style>` de chaque page (variables CSS `--primary`, `--background`, `--card`…).
- À lire pour la structure, les interactions et les textes. À ne pas recopier telle quelle : l'app utilise Tailwind et shadcn.

| Page | Fichier | Lot |
|---|---|---|
| Dashboard (+ carte « Cette semaine ») | `dashboard.html` | 2 (carte semaine : 10) |
| Projets (liste + détail) | `projets.html` | 3 |
| Devis | `devis.html` | 4 |
| Heures | `heures.html` | 5 |
| Trésorerie | `tresorerie.html` | 6 |
| Objectifs | `objectifs.html` | 7 |
| Statistiques + export | `statistiques.html` | 8 |
| Paramètres | `parametres.html` | 9 |
| **Calendrier** | `calendrier.html` | **10** |
| Connexion | `connexion.html` | 11 |
| États (chargement, vide, erreur, notifications) | `etats.html` | 1 et 11 |

`calendrier.html` : ouvrir `calendrier.html#client=gid` pour voir la page client publique (lien actif simulé).
