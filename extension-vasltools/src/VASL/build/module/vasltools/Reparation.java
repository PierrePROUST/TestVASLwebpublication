package VASL.build.module.vasltools;

import VASSAL.tools.SequenceEncoder;

import java.util.ArrayList;
import java.util.List;

/**
 * Remise en état des pièces de VASL Tools, sur leurs seuls textes (type et
 * état des traits) : rien ici ne dépend d'une partie ouverte. Même règle que
 * _vtReparer (js/pieces.js de VASLweb).
 *
 * VASSAL sans l'extension change un trait qu'il ne connaît pas en Marker sans
 * clé (« mark; »), et ne garde de son état que ce qui précède la première
 * virgule. Le rôle (VASLTablesRole) et le nom du BasicPiece disent quel trait
 * c'était.
 */
public final class Reparation {
  /** Trait laissé par VASSAL à la place d'un trait inconnu. */
  static final String PERDU = "mark;";
  public static final String CARTE = "scenarioCardEdit;";
  public static final String NOTES = "notePanel;";
  static final String GPID = "VASLTablesPiece";

  /** Traits propres à VASL Tools (ScenarioCardCommandEncoder.createDecorator). */
  static final String[] TRAITS = {
    CARTE, NOTES, "phaseWheelTurnTrackLink;", "noLvMarker;", "deleteConfirmWrapper;", "vpTracker;",
    "settingSync;", "annotationCard;", "scenarioNotes;", "scenarioNotesStore;", "diceStatsStore;",
    "overrunCalc;", "ccOdds;", "turnTimerStore;", "turnTimer;", "imageBlock;", "charts;", "diceStats;",
    "annotationArrow;", "lineDrawing;", "boxDrawing;", "circleDrawing;", "hexDrawing;", "hexSideDrawing;",
    "triangleDrawing;", "perimeterDrawing;", "vehicleStrip;"
  };

  /** Pièces dessinées par l'extension : nom du BasicPiece et trait. */
  private static final String[][] PAR_NOM = {
    {"Scenario Info Card", CARTE}, {"Note Panel", NOTES}, {"VP Tracker", "vpTracker;"},
    {"Annotation", "annotationCard;"}, {"Annotation Arrow", "annotationArrow;"}, {"No LV", "noLvMarker;"},
    {"Image Block", "imageBlock;"}, {"Line", "lineDrawing;"}, {"Box", "boxDrawing;"},
    {"Circle", "circleDrawing;"}, {"Hexagon", "hexDrawing;"}, {"Hexagon (Side)", "hexSideDrawing;"},
    {"Triangle", "triangleDrawing;"}, {"Perimeter", "perimeterDrawing;"},
    {"Scenario Notes Store", "scenarioNotesStore;"}, {"Dice Stats Store", "diceStatsStore;"}
  };

  /** Compteurs de VASL posés dans la carte : rôle et trait qui les y relie. */
  private static final String[][] PAR_ROLE = {
    {"EC", "settingSync;ec"}, {"WindForce", "settingSync;windForce"}, {"Gusts", "settingSync;gusts"},
    {"Weather", "settingSync;weather"}, {"LV", "settingSync;lv"}, {"Compass", "settingSync;compass"},
    {"WindDir", "settingSync;windDir"}, {"NoQuarter", "settingSync;nq"}, {"Turn", "settingSync;turn"},
    {"ForceTurnP1", "settingSync;forceTurn"}, {"ForceTurnP2", "settingSync;forceTurn"},
    {"ForceTurnP3", "settingSync;forceTurn"}, {"SniperP1", "settingSync;sniperP1"},
    {"SniperP2", "settingSync;sniperP2"}, {"SniperP3", "settingSync;sniperP3"},
    {"PhaseWheel", "phaseWheelTurnTrackLink;"}
  };

  private Reparation() {}

  public static boolean estTraitVaslTools(String type) {
    for (String t : TRAITS) if (type.startsWith(t)) return true;
    return false;
  }

  /** Vrai si le texte d'une commande peut porter un trait de VASL Tools. */
  public static boolean parleDeVaslTools(String commande) {
    for (String t : TRAITS) if (commande.contains(t)) return true;
    return false;
  }

  /**
   * Types des traits remis en place, de l'extérieur vers le BasicPiece ; null
   * si la pièce n'a rien perdu, ou n'est pas de VASL Tools.
   *
   * @param types types des traits, le BasicPiece en dernier
   * @param role  VASLTablesRole, ou null
   */
  public static List<String> types(List<String> types, String role) {
    final String nom = nomDePiece(types.get(types.size() - 1));
    final List<Integer> perdus = new ArrayList<>();
    for (int i = 0; i < types.size() - 1; i++) if (PERDU.equals(types.get(i))) perdus.add(i);
    if (perdus.isEmpty()) return null;
    final String propre = cherche(PAR_NOM, nom);
    final String lien = cherche(PAR_ROLE, role);
    if (propre == null && lien == null) return null;
    final List<String> out = new ArrayList<>(types);
    // Le trait de la pièce elle-même est sur le BasicPiece, le lien avec la
    // carte tout à l'extérieur (« No LV » a les deux).
    int fin = perdus.size() - 1;
    if (propre != null) out.set(perdus.get(fin--), propre);
    if (lien != null && fin >= 0 && perdus.get(0) == 0) out.set(0, lien);
    return out;
  }

  private static String cherche(String[][] table, String cle) {
    for (String[] l : table) if (l[0].equals(cle)) return l[1];
    return null;
  }

  /** Nom d'une pièce sans image (« piece;;;;Nom »), sinon vide. */
  static String nomDePiece(String basic) {
    return basic.startsWith("piece;;;;") ? basic.substring(9).split(";", 2)[0] : "";
  }

  /** Champs d'un état « ; ». */
  public static List<String> champs(String etat) {
    final List<String> l = new ArrayList<>();
    final SequenceEncoder.Decoder d = new SequenceEncoder.Decoder(etat, ';');
    while (d.hasMoreTokens()) l.add(d.nextToken());
    return l;
  }

  /** Nation d'un niveau de la roue des phases, vide s'il n'en dit rien. */
  public static String nationDeLaRoue(String niveau) {
    return Nations.deLaRoue(niveau);
  }

  static final int TOURS = 4, NATION1 = 7, NATION2 = 11, DISPOSITION = 20;

  /** Champs de la carte quand le fichier ne les a plus. « - » : non renseigné, comme VASL Tools. */
  private static final String[] DEFAUTS = {
    "", "", "", "", "6", "", "", "germans", "", "-", "-", "americans", "", "-", "-", "",
    "", "", "Verdana", "", "horizontal"
  };

  /**
   * État de la carte complété. Les champs qui restent ne changent pas ; la
   * disposition et le nombre de rangées de tours viennent de la place des
   * compteurs, les nations de la roue des phases.
   *
   * @return l'état, ou null s'il était déjà complet
   */
  public static String etatCarte(String etat, Place place, String nation1, String nation2) {
    final List<String> c = champs(etat);
    if (c.size() > DISPOSITION) return null;
    final SequenceEncoder se = new SequenceEncoder(';');
    for (int i = 0; i <= DISPOSITION; i++) {
      String v = i < c.size() ? c.get(i) : DEFAUTS[i];
      if (i >= c.size()) {
        if (i == TOURS && place != null && place.tours > 0) v = String.valueOf(place.tours);
        if (i == DISPOSITION && place != null) v = place.disposition;
        if (i == NATION1 && !nation1.isEmpty()) v = nation1;
        if (i == NATION2 && !nation2.isEmpty()) v = nation2;
      }
      se.append(v);
    }
    return se.getValue();
  }

  /** Disposition et nombre de tours lus sur la place des compteurs. */
  public static final class Place {
    public final String disposition;
    public final int tours;

    Place(String disposition, int tours) {
      this.disposition = disposition;
      this.tours = tours;
    }
  }

  /**
   * La carte est posée par son centre, qui recule de 35 px par rangée (ou
   * colonne) de tours : l'écart entre la boussole et ce centre dit donc la
   * disposition et le nombre de rangées. Dernière case : « END ».
   *
   * @param dx boussole − centre de la carte
   * @param ec compteur EC − centre de la carte, ou null (dispositions compactes : pas de case EC)
   */
  public static Place place(int dx, int dy, int[] ec) {
    if (ec != null && Math.abs(ec[1] - dy) <= 20) return new Place("horizontal", tours((-153.5 - dx) / 35));
    if (ec != null) return new Place("vertical", tours((100.5 - dy) / 35));
    if (dx > 200) return new Place("comphorizontal", 0);
    return new Place("compvertical", tours((171.5 - dy) / 35));
  }

  private static int tours(double rangees) {
    final long r = Math.round(rangees);
    // Compteurs déplacés à la main : ils ne disent rien.
    return Math.abs(rangees - r) > 0.35 || r < 1 || r > 10 ? 0 : (int) (3 * r - 1);
  }
}
