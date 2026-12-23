package VASL.build.module.vasltools;

import VASSAL.build.module.documentation.HelpFile;
import VASSAL.command.Command;
import VASSAL.counters.Decorator;
import VASSAL.counters.EditablePiece;
import VASSAL.counters.GamePiece;
import VASSAL.counters.KeyCommand;
import VASSAL.counters.PieceEditor;
import VASSAL.counters.Properties;
import VASSAL.counters.SimplePieceEditor;

import javax.swing.KeyStroke;
import java.awt.Component;
import java.awt.Dimension;
import java.awt.Graphics;
import java.awt.Graphics2D;
import java.awt.Rectangle;
import java.awt.Shape;

/**
 * Tient la place d'un trait de VASL Tools quand l'extension manque : son type
 * et son état sont rendus tels quels à l'enregistrement et à l'adversaire. La
 * carte de scénario et les panneaux de notes sont dessinés.
 */
public class Garde extends Decorator implements EditablePiece {
  private String type;
  private String etat = "";
  private Dessin dessin;

  public Garde(String type, GamePiece interieur) {
    mySetType(type);
    setInner(interieur);
  }

  @Override
  public void mySetType(String t) {
    type = t;
  }

  @Override
  public String myGetType() {
    return type;
  }

  @Override
  public void mySetState(String s) {
    etat = s;
    dessin = null;
  }

  @Override
  public String myGetState() {
    return etat;
  }

  private boolean estCarte() {
    return type.startsWith(Reparation.CARTE);
  }

  private boolean estDessine() {
    return estCarte() || type.startsWith(Reparation.NOTES) || type.startsWith("noLvMarker;");
  }

  private Dessin dessin() {
    if (dessin == null) {
      dessin = estCarte() ? new DessinCarte(Reparation.champs(etat))
        : type.startsWith(Reparation.NOTES) ? new DessinNotes(Reparation.champs(etat)) : new DessinJeton("Clear");
    }
    return dessin;
  }

  @Override
  public void draw(Graphics g, int x, int y, Component obs, double zoom) {
    if (estDessine()) {
      final Dimension d = dessin().taille();
      final Graphics2D g2 = (Graphics2D) g.create();
      g2.translate(x, y);
      g2.scale(zoom, zoom);
      g2.translate(-d.width / 2, -d.height / 2);
      dessin().dessiner(g2);
      g2.dispose();
    }
    piece.draw(g, x, y, obs, zoom);
  }

  @Override
  public Rectangle boundingBox() {
    if (!estDessine()) return piece.boundingBox();
    final Dimension d = dessin().taille();
    final Rectangle r = new Rectangle(-d.width / 2, -d.height / 2, d.width, d.height);
    final Rectangle dedans = piece.boundingBox();
    return dedans.isEmpty() ? r : r.union(dedans);
  }

  @Override
  public Shape getShape() {
    return estDessine() ? boundingBox() : piece.getShape();
  }

  /** Ni la carte, ni les panneaux ne s'empilent, comme avec VASL Tools. */
  private boolean seul() {
    return estCarte() || type.startsWith(Reparation.NOTES) || type.startsWith("vpTracker;")
      || type.startsWith("annotation") || type.contains("Drawing;") || type.startsWith("imageBlock;");
  }

  @Override
  public Object getProperty(Object cle) {
    if (seul() && (Properties.NO_STACK.equals(cle) || Properties.IGNORE_GRID.equals(cle))) return Boolean.TRUE;
    return super.getProperty(cle);
  }

  @Override
  protected KeyCommand[] myGetKeyCommands() {
    return KeyCommand.NONE;
  }

  @Override
  public Command myKeyEvent(KeyStroke touche) {
    return null;
  }

  @Override
  public String getName() {
    return piece.getName();
  }

  @Override
  public String getDescription() {
    return "VASL Tools: " + type;
  }

  @Override
  public HelpFile getHelpFile() {
    return null;
  }

  @Override
  public PieceEditor getEditor() {
    return new SimplePieceEditor(this);
  }

  @Override
  public boolean testEquals(Object o) {
    return o instanceof Garde && type.equals(((Garde) o).type) && etat.equals(((Garde) o).etat);
  }
}
