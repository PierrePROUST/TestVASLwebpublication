package VASL.build.module;

import VASL.build.module.vasltools.Garde;
import VASL.build.module.vasltools.Reparation;
import VASSAL.build.AbstractConfigurable;
import VASSAL.build.Buildable;
import VASSAL.build.GameModule;
import VASSAL.build.module.BasicCommandEncoder;
import VASSAL.build.module.GameComponent;
import VASSAL.build.module.Map;
import VASSAL.build.module.documentation.HelpFile;
import VASSAL.command.Command;
import VASSAL.counters.Decorator;
import VASSAL.counters.GamePiece;
import VASSAL.counters.Stack;
import VASSAL.tools.SequenceEncoder;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import javax.swing.SwingUtilities;
import java.awt.Point;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;

/**
 * Compatibilité avec l'extension VASL Tools :
 * – sans elle, ses pièces gardent leurs données (Garde), et la carte de
 *   scénario et les notes sont dessinées ;
 * – avec ou sans elle, les pièces qu'un VASSAL sans l'extension a abîmées sont
 *   remises en état à l'ouverture de la partie.
 */
public class VaslToolsCompat extends AbstractConfigurable implements GameComponent {
  private static final Logger logger = LoggerFactory.getLogger(VaslToolsCompat.class);
  private static final String ROLE = "VASLTablesRole";
  private static final double PORTEE = 1200;

  private Gardien gardien;

  @Override
  public void addTo(Buildable parent) {
    final GameModule gm = GameModule.getGameModule();
    // Devant l'encodeur du module, qui remplacerait les traits inconnus.
    final List<BasicCommandEncoder> l = gm.getComponentsOf(BasicCommandEncoder.class);
    for (BasicCommandEncoder e : l) gm.removeCommandEncoder(e);
    gardien = new Gardien(l.isEmpty() ? new BasicCommandEncoder() : l.get(0));
    gm.addCommandEncoder(gardien);
    for (BasicCommandEncoder e : l) gm.addCommandEncoder(e);
    gm.getGameState().addGameComponent(this);
  }

  @Override
  public void removeFrom(Buildable parent) {
    final GameModule gm = GameModule.getGameModule();
    gm.removeCommandEncoder(gardien);
    gm.getGameState().removeGameComponent(this);
  }

  /** VASL Tools est-elle chargée ? Regardé à l'usage : l'ordre des extensions varie. */
  static boolean vaslToolsPresente() {
    for (Buildable b : GameModule.getGameModule().getBuildables()) {
      if (b.getClass().getName().equals("build.ScenarioCardButton")) return true;
    }
    return false;
  }

  /**
   * Ne crée que les pièces qui portent un trait de VASL Tools, et seulement si
   * l'extension manque. Pour le reste il répond null : VASSAL passe à
   * l'encodeur suivant.
   */
  private static final class Gardien extends BasicCommandEncoder {
    private final BasicCommandEncoder module;
    private boolean enCours;

    Gardien(BasicCommandEncoder module) {
      this.module = module;
    }

    @Override
    public Command decode(String commande) {
      return commande.startsWith(ADD) && Reparation.parleDeVaslTools(commande) && !vaslToolsPresente()
        ? super.decode(commande) : null;
    }

    @Override
    public String encode(Command c) {
      return null;
    }

    @Override
    public GamePiece createPiece(String type) {
      if (enCours) return super.createPiece(type);
      if (!Reparation.parleDeVaslTools(type) || vaslToolsPresente()) return null;
      enCours = true;
      try {
        return super.createPiece(type);
      }
      finally {
        enCours = false;
      }
    }

    @Override
    public Decorator createDecorator(String type, GamePiece interieur) {
      if (Reparation.estTraitVaslTools(type)) return vaslToolsPresente() ? null : new Garde(type, interieur);
      return enCours ? module.createDecorator(type, interieur) : null;
    }
  }

  // ── Remise en état ───────────────────────────────────────────────────

  @Override
  public void setup(boolean debut) {
    // Après les autres composants : cartes et piles sont alors en place.
    if (debut) SwingUtilities.invokeLater(this::reparer);
  }

  @Override
  public Command getRestoreCommand() {
    return null;
  }

  void reparer() {
    try {
      reparerPartie();
    }
    catch (RuntimeException e) {
      logger.error("VASL Tools: repair failed", e);
    }
  }

  private void reparerPartie() {
    final GameModule gm = GameModule.getGameModule();
    if (!gm.getGameState().isGameStarted()) return;
    final List<GamePiece> pieces = new ArrayList<>();
    for (GamePiece p : gm.getGameState().getAllPieces()) if (!(p instanceof Stack)) pieces.add(p);
    // Lues avant toute réparation : VASL Tools les récrit d'après la carte.
    final String n1 = nation("TurnMarkerLayerLevel1"), n2 = nation("TurnMarkerLayerLevel2");
    final java.util.Map<GamePiece, List<String>> casses = new HashMap<>();
    final List<GamePiece> cartes = new ArrayList<>();
    for (GamePiece p : pieces) {
      final List<String> types = Reparation.types(types(p), role(p));
      if (types == null) continue;
      if (types.contains(Reparation.CARTE)) cartes.add(p);
      else casses.put(p, types);
    }
    if (casses.isEmpty() && cartes.isEmpty()) return;

    // La carte en dernier : VASL Tools y range alors des compteurs déjà reliés.
    for (java.util.Map.Entry<GamePiece, List<String>> e : casses.entrySet()) {
      remplacer(e.getKey(), e.getValue(), etats(e.getKey()));
    }
    boolean incomplete = false;
    for (GamePiece p : cartes) {
      final List<String> types = Reparation.types(types(p), role(p)), etats = etats(p);
      final int i = types.indexOf(Reparation.CARTE);
      final String complet = Reparation.etatCarte(etats.get(i), place(p, pieces), n1, n2);
      if (complet != null) {
        etats.set(i, complet);
        incomplete = true;
      }
      final GamePiece q = remplacer(p, types, etats);
      if (q.getMap() != null && !vaslToolsPresente()) q.getMap().getPieceCollection().moveToBack(q);
    }
    for (Map m : Map.getMapList()) m.repaint();
    final boolean fr = Locale.getDefault().getLanguage().equals("fr");
    if (incomplete) {
      gm.warn(fr
        ? "VASL Tools : carte de scénario remise en place. Joueurs, ELR, SAN, tours et conditions de victoire manquent au fichier : à vérifier par « Edit Table… » (avec VASL Tools)."
        : "VASL Tools: scenario card restored. Players, ELR, SAN, turns and Victory Conditions are missing from the file: please check them with \"Edit Table...\" (needs VASL Tools).");
    }
    else {
      gm.warn(fr ? "VASL Tools : pièces remises en état." : "VASL Tools: pieces restored.");
    }
  }

  private static String role(GamePiece p) {
    final Object r = p.getProperty(ROLE);
    return r == null ? null : r.toString();
  }

  private static String nation(String propriete) {
    final Object v = GameModule.getGameModule().getProperty(propriete);
    return v == null ? "" : Reparation.nationDeLaRoue(v.toString());
  }

  /** Traits de la pièce, de l'extérieur vers le BasicPiece. */
  private static List<GamePiece> traits(GamePiece p) {
    final List<GamePiece> l = new ArrayList<>();
    GamePiece q = p;
    while (q instanceof Decorator) {
      l.add(q);
      q = ((Decorator) q).getInner();
    }
    l.add(q);
    return l;
  }

  private static List<String> types(GamePiece p) {
    final List<String> l = new ArrayList<>();
    for (GamePiece t : traits(p)) l.add(t instanceof Decorator ? ((Decorator) t).myGetType() : t.getType());
    return l;
  }

  private static List<String> etats(GamePiece p) {
    final List<String> l = new ArrayList<>();
    for (GamePiece t : traits(p)) l.add(t instanceof Decorator ? ((Decorator) t).myGetState() : t.getState());
    return l;
  }

  /** Comme Decorator.getType et getState : chaque trait contient, échappé, le suivant. */
  private static String emboiter(List<String> l) {
    String s = l.get(l.size() - 1);
    for (int i = l.size() - 2; i >= 0; i--) s = new SequenceEncoder(l.get(i), '\t').append(s).getValue();
    return s;
  }

  /** Remplace la pièce, au même identifiant et à la même place dans sa pile. */
  private static GamePiece remplacer(GamePiece vieux, List<String> types, List<String> etats) {
    final GameModule gm = GameModule.getGameModule();
    final GamePiece neuf = gm.createPiece(emboiter(types));
    if (neuf == null) return vieux;
    final Map carte = vieux.getMap();
    final Stack pile = vieux.getParent();
    final int rang = pile == null ? -1 : pile.indexOf(vieux);
    final Point ou = vieux.getPosition();
    final String etat = emboiter(etats);

    gm.getGameState().removePiece(vieux.getId());
    if (pile != null) pile.remove(vieux);
    else if (carte != null) carte.removePiece(vieux);

    neuf.setId(vieux.getId());
    gm.getGameState().addPiece(neuf);
    neuf.setState(etat);
    if (pile != null) {
      if (carte != null) carte.removePiece(neuf);
      pile.insert(neuf, rang);
      neuf.setMap(carte);
    }
    neuf.setPosition(ou);
    return neuf;
  }

  private static Reparation.Place place(GamePiece carte, List<GamePiece> pieces) {
    final Point b = ecart(carte, "Compass", pieces), ec = ecart(carte, "EC", pieces);
    return b == null ? null : Reparation.place(b.x, b.y, ec == null ? null : new int[] {ec.x, ec.y});
  }

  /** Écart entre la carte et son compteur de ce rôle, le plus proche. */
  private static Point ecart(GamePiece carte, String role, List<GamePiece> pieces) {
    final Point c = carte.getPosition();
    Point mieux = null;
    double min = PORTEE;
    for (GamePiece p : pieces) {
      if (!role.equals(role(p)) || p.getMap() != carte.getMap()) continue;
      final Point q = p.getPosition();
      if (c.distance(q) < min) {
        min = c.distance(q);
        mieux = new Point(q.x - c.x, q.y - c.y);
      }
    }
    return mieux;
  }

  // ── Configuration : rien à régler ────────────────────────────────────

  public static String getConfigureTypeName() {
    return "VASL Tools compatibility";
  }

  @Override
  public String[] getAttributeNames() {
    return new String[0];
  }

  @Override
  public String[] getAttributeDescriptions() {
    return new String[0];
  }

  @Override
  public Class<?>[] getAttributeTypes() {
    return new Class<?>[0];
  }

  @Override
  public void setAttribute(String cle, Object valeur) {
    // aucun attribut
  }

  @Override
  public String getAttributeValueString(String cle) {
    return null;
  }

  @Override
  public Class<?>[] getAllowableConfigureComponents() {
    return new Class<?>[0];
  }

  @Override
  public HelpFile getHelpFile() {
    return null;
  }
}
