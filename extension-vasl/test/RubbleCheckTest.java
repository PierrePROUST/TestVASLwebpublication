import VASL.build.module.rubble.Carte;
import VASL.build.module.rubble.RubbleCheck;
import VASL.build.module.rubble.RubbleCheck.Batiment;
import VASL.build.module.rubble.RubbleCheck.Etape;
import VASL.build.module.rubble.RubbleCheck.Pose;
import VASL.build.module.rubble.RubbleCheck.Resultat;
import VASL.build.module.rubble.RubbleCheck.Type;
import VASL.build.module.rubble.Textes;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Deque;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * Essais du Rubble Generation Check, hors VASL (repris de
 * outils/test-decombres.js) : java -cp build/classes:build/test RubbleCheckTest
 * Carte factice qui reproduit l'exemple de la feuille « TotR SSR » : bâtiment
 * 16E5 (E5, E6, E7, deux niveaux), D6 bâtiment voisin, routes et vergers.
 */
public class RubbleCheckTest {

    static int n = 0;

    static void ok(boolean c, String quoi) {
        if (!c) {
            throw new AssertionError(quoi);
        }
    }

    static void eq(Object a, Object b, String quoi) {
        if (!String.valueOf(a).equals(String.valueOf(b))) {
            throw new AssertionError(quoi + " : " + a + " ≠ " + b);
        }
    }

    static void essai(String nom, Runnable f) {
        f.run();
        n++;
        System.out.println("ok " + nom);
    }

    // ── Carte factice ──
    static final String L = "ABCDEFGHIJ";

    static final class Hx {
        final int c, r;
        String t = "Open Ground";
        Integer niv = null;

        Hx(int c, int r) {
            this.c = c;
            this.r = r;
        }

        String nom() {
            return L.charAt(c) + "" + r;
        }
    }

    static final class Factice implements Carte<Hx> {
        final Hx[][] g = new Hx[8][10];
        final List<List<String>> batiments;
        final String board;

        Factice(Map<String, Object[]> defs, List<List<String>> batiments, String board) {
            this.batiments = batiments;
            this.board = board;
            for (int c = 0; c < 8; c++) {
                for (int r = 0; r < 10; r++) {
                    final Hx h = new Hx(c, r);
                    final Object[] d = defs.get(h.nom());
                    if (d != null) {
                        h.t = (String) d[0];
                        h.niv = (Integer) d[1];
                    }
                    g[c][r] = h;
                }
            }
        }

        @Override
        public List<Hx> hexes() {
            final List<Hx> l = new ArrayList<>();
            for (Hx[] col : g) {
                l.addAll(Arrays.asList(col));
            }
            return l;
        }

        @Override
        public Hx voisin(Hx h, int s) {
            final boolean pair = h.c % 2 == 0;
            final int[][] d = {{0, -1}, pair ? new int[] {1, -1} : new int[] {1, 0}, pair ? new int[] {1, 0} : new int[] {1, 1},
                {0, 1}, pair ? new int[] {-1, 0} : new int[] {-1, 1}, pair ? new int[] {-1, -1} : new int[] {-1, 0}};
            final int c = h.c + d[s][0], r = h.r + d[s][1];
            return c >= 0 && c < 8 && r >= 0 && r < 10 ? g[c][r] : null;
        }

        @Override
        public String board(Hx h) {
            return board;
        }

        @Override
        public String nom(Hx h) {
            return h.nom();
        }

        @Override
        public int colonne(Hx h) {
            return h.c;
        }

        @Override
        public int rangee(Hx h) {
            return h.r;
        }

        @Override
        public Info info(Hx h) {
            if (!h.t.contains("Building")) {
                return null;
            }
            return new Info(h.t.toLowerCase().contains("wood"), h.niv == null ? 0 : h.niv, h.t);
        }

        @Override
        public boolean routeOuVerger(Hx h) {
            return h.t.matches("(?i).*(road|orchard).*");
        }

        @Override
        public boolean relies(Hx a, Hx b) {
            if (info(a) == null || info(b) == null) {
                return false;
            }
            for (List<String> g : batiments) {
                if (g.contains(a.nom()) && g.contains(b.nom())) {
                    return true;
                }
            }
            return false;
        }

        @Override
        public String terrain(Hx h) {
            return h.t;
        }
    }

    static final String B = "Stone Building, 2 Level";

    static Factice exemple() {
        final Map<String, Object[]> d = new HashMap<>();
        d.put("E5", new Object[] {B, 2});
        d.put("E6", new Object[] {B, 2});
        d.put("E7", new Object[] {B, 2});
        d.put("D6", new Object[] {B, 2});
        d.put("C2", new Object[] {"Wooden Building", 0});
        d.put("G8", new Object[] {"Wooden Building, 1 Level", 1});
        d.put("G9", new Object[] {"Wooden Building, 1 Level", 1});
        for (String r : new String[] {"D4", "E4", "F4"}) {
            d.put(r, new Object[] {"Dirt Road", null});
        }
        d.put("D5", new Object[] {"Orchard", null});
        d.put("F5", new Object[] {"Orchard", null});
        return new Factice(d, Arrays.asList(Arrays.asList("E5", "E6", "E7"), Arrays.asList("G8", "G9")), "16");
    }

    static RubbleCheck.Des<Hx> des(int[]... l) {
        final Deque<int[]> q = new ArrayDeque<>(Arrays.asList(l));
        return (cat, h) -> {
            if (q.isEmpty()) {
                throw new AssertionError("plus de dés");
            }
            return q.poll();
        };
    }

    static RubbleCheck.Portee portee(boolean multi, List<String> boards, List<String> hexes) {
        final RubbleCheck.Portee p = new RubbleCheck.Portee();
        p.multi = multi;
        p.boards.addAll(boards);
        p.hexes.addAll(hexes);
        return p;
    }

    static List<String> noms(List<Batiment<Hx>> l) {
        final List<String> out = new ArrayList<>();
        for (Batiment<Hx> b : l) {
            out.add(b.nom + "=" + b.coche);
        }
        return out;
    }

    public static void main(String[] a) {
        Textes.forcer(true);

        essai("bâtiments : multi-hex cochés, un seul hexagone proposé décoché", () -> {
            final List<Batiment<Hx>> l = RubbleCheck.batiments(exemple(), portee(true, List.of("16"), List.of()));
            eq(noms(l), "[16C2=false, 16D6=false, 16E5, 16E6, 16E7=true, 16G8, 16G9=true]", "liste");
            final Batiment<Hx> bois = l.get(3);
            ok(bois.bois, "bois");
            eq(bois.hexes.get(0).niveaux + "," + bois.hexes.get(1).niveaux, "1,1", "niveaux");
            eq(l.get(0).hexes.get(0).niveaux, 0, "plain-pied");
            ok(RubbleCheck.batiments(exemple(), portee(false, List.of("70"), List.of())).isEmpty(), "board 70");
        });

        essai("clic : le bâtiment entier", () -> {
            final Factice m = exemple();
            final Batiment<Hx> b = RubbleCheck.batimentDe(m, m.g[4][6]);
            eq(b.nom, "16E5, 16E6, 16E7", "bâtiment de E6");
            eq(b.texte, "E5 E6 E7", "texte");
            ok(RubbleCheck.batimentDe(m, m.g[0][0]) == null, "terrain nu");
        });

        essai("exemple de la feuille TotR : Debris, chute en chaîne, Debris remplacé", () -> {
            final Factice m = exemple();
            final List<Batiment<Hx>> l = RubbleCheck.batiments(m, portee(false, List.of(), List.of("16E5")));
            eq(noms(l), "[16E5, 16E6, 16E7=true]", "visé");
            // E5 : 11 ; chute 4+2 = 6 ; E6 : 6 ; E7 : 9 ; chute 5+2 = 7, blanc 6 → D6 ;
            // D6 : chute 6+2 = 8, blanc 1 → D5.
            final Resultat<Hx> r = RubbleCheck.derouler(m, l, des(new int[] {5, 6}, new int[] {4, 1}, new int[] {3, 3},
                new int[] {4, 5}, new int[] {5, 6}, new int[] {6, 1}), null);
            eq(r.drs, 6, "drs");
            final Map<String, Type> poses = new TreeMap<>();
            for (Pose<Hx> p : r.poses) {
                poses.put(p.nom, p.type);
            }
            eq(poses, "{16D4=DEBRIS, 16D5=PIERRE, 16D6=PIERRE, 16E4=DEBRIS, 16E5=PIERRE, 16E7=PIERRE, 16F4=DEBRIS, 16F5=DEBRIS}", "poses");
            ok(r.etapes.stream().anyMatch(e -> e.texte.contains("remplace le Debris")), "Debris remplacé");
            final List<String> jets = new ArrayList<>();
            for (Etape<Hx> e : r.etapes) {
                if (e.jet != null) {
                    jets.add((e.jet.cat.equals(RubbleCheck.CAT_CHUTE) ? "chute " : "DR ") + e.h.nom() + " " + e.jet.c + "," + e.jet.b);
                }
            }
            eq(jets, "[DR E5 5,6, chute E5 4,1, DR E6 3,3, DR E7 4,5, chute E7 5,6, chute D6 6,1]", "jets");
        });

        essai("bois : +1 au DR, une chute sans effet", () -> {
            final Factice m = exemple();
            final List<Batiment<Hx>> l = RubbleCheck.batiments(m, portee(false, List.of(), List.of("16G8")));
            final Resultat<Hx> r = RubbleCheck.derouler(m, l, des(new int[] {4, 4}, new int[] {3, 2}, new int[] {4, 3}), null);
            eq(r.poses.size() + " " + r.poses.get(0).nom + "=" + r.poses.get(0).type, "1 16G8=BOIS", "poses");
            eq(r.drs, 3, "drs");
        });

        essai("pions déjà posés : pas de DR, rien à reposer", () -> {
            final Factice m = exemple();
            final List<Batiment<Hx>> l = RubbleCheck.batiments(m, portee(false, List.of(), List.of("16E5")));
            final Resultat<Hx> r = RubbleCheck.derouler(m, l, des(new int[] {1, 1}, new int[] {1, 1}),
                k -> k.equals("16E5") ? Type.PIERRE : null);
            eq(r.drs, 2, "drs");
            ok(r.poses.isEmpty(), "rien à poser");
            final List<Boolean> j = new ArrayList<>();
            for (Etape<Hx> e : r.etapes) {
                j.add(e.jet != null);
            }
            eq(j, "[false, true, true]", "jets");
        });

        essai("jets affichés : DR des décombres, dr coloré de la chute", () -> {
            eq(RubbleCheck.texteSeuils(false, 0), "décombres sur DR ≥ 9", "0");
            eq(RubbleCheck.texteSeuils(true, 0), "décombres sur DR ≥ 8", "bois");
            eq(RubbleCheck.texteSeuils(false, 1), "décombres sur DR ≥ 9 ; chute : dr coloré 4-5 Debris, 6 Rubble", "1");
            eq(RubbleCheck.texteSeuils(false, 2), "décombres sur DR ≥ 9 ; chute : dr coloré 3-4 Debris, ≥ 5 Rubble", "2");
            eq(RubbleCheck.texteSeuils(true, 5), "décombres sur DR ≥ 8 ; chute : dr coloré 1 Debris, ≥ 2 Rubble", "5");
            eq(Arrays.toString(RubbleCheck.seuils(false, 4)), "[9, 1, 2, 3]", "seuils 4");
        });

        essai("saisie : hexagones avec ou sans board, erreurs signalées", () -> {
            final Factice m = exemple();
            final List<String> err = new ArrayList<>();
            final List<Hx> r = RubbleCheck.lireHexes(m, "E5, 16E6 e7 E5 Z9 99E5 E66 ?", "16", err);
            eq(r.size() + " " + r.get(0).nom() + r.get(1).nom() + r.get(2).nom(), "3 E5E6E7", "hexes");
            eq(err.size(), 4, "erreurs " + err);
            final List<String> err2 = new ArrayList<>();
            RubbleCheck.lireHexes(m, "E5", "", err2);
            eq(err2.size(), 1, "board à préciser");
        });

        essai("saisie : bâtiment non reconnu par la carte LOS, compté comme dit", () -> {
            final Factice m = exemple();
            final Batiment<Hx> b = RubbleCheck.batimentSaisi(m, "H3 H2", "16", true, 1);
            eq(b.nom + "|" + b.texte + "|" + b.coche + "|" + b.bois + "|" + b.multi, "16H2, 16H3|H2 H3|true|true|true", "saisi");
            eq(b.inconnus, "[16H2, 16H3]", "inconnus");
            // H2 : 5+3 +1 = 9 → bois ; chute 6+1 = 7, blanc 4 (sud) → H3, déclaré : décombres ; chute 1+1 → rien.
            final Resultat<Hx> r = RubbleCheck.derouler(m, List.of(b), des(new int[] {5, 3}, new int[] {6, 4}, new int[] {1, 1}), null);
            final List<String> p = new ArrayList<>();
            for (Pose<Hx> x : r.poses) {
                p.add(x.nom + "=" + x.type);
            }
            eq(p, "[16H2=BOIS, 16H3=BOIS]", "poses");
            eq(r.drs, 3, "drs");
            final Batiment<Hx> c = RubbleCheck.batimentSaisi(m, "E5 E6 E7 E8", "16", null, null);
            eq(c.inconnus + " " + c.bois + " " + c.hexes.get(3).niveaux, "[16E8] false 2", "repli");
            c.fait = true;
            eq(RubbleCheck.derouler(m, List.of(c), des(), null).drs, 0, "déjà contrôlé");
        });

        essai("récit en anglais", () -> {
            Textes.forcer(false);
            eq(RubbleCheck.texteSeuils(false, 1), "rubble on DR ≥ 9; fall: colored dr 4-5 Debris, 6 Rubble", "en");
            Textes.forcer(true);
        });

        System.out.println(n + " essais réussis");
    }
}
