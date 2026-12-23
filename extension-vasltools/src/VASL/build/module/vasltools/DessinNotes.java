package VASL.build.module.vasltools;

import java.awt.Color;
import java.awt.Dimension;
import java.awt.Font;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.util.List;

/** Panneau de notes : bandeau aux couleurs du camp, texte dessous (NotePanel.draw). */
final class DessinNotes extends Dessin {
  private static final int ENTETE = 24;
  private final List<String> c;
  private final int largeur, hauteur;

  DessinNotes(List<String> champs) {
    c = champs;
    largeur = nombre(5, 200);
    hauteur = nombre(6, 200);
  }

  private String v(int i, String d) {
    return i < c.size() && !c.get(i).isEmpty() ? c.get(i) : d;
  }

  private int nombre(int i, int d) {
    try {
      return Math.max(20, Math.min(4000, Integer.parseInt(v(i, ""))));
    }
    catch (NumberFormatException e) {
      return d;
    }
  }

  @Override
  Dimension taille() {
    return new Dimension(largeur, hauteur);
  }

  @Override
  void dessiner(Graphics2D g) {
    lisser(g);
    final Color camp = couleur(v(2, ""), new Color(0x33, 0x33, 0x33));
    final Color clair = new Color((camp.getRed() + 255) / 2, (camp.getGreen() + 255) / 2, (camp.getBlue() + 255) / 2);
    g.setColor(couleur(v(8, ""), clair));
    g.fillRoundRect(0, 0, largeur, hauteur, 12, 12);
    g.setColor(camp);
    g.fillRoundRect(0, 0, largeur, ENTETE, 12, 12);
    g.fillRect(0, ENTETE / 2, largeur, ENTETE / 2);
    int x = 6;
    final BufferedImage im = v(3, "").isEmpty() ? null : logo(v(3, ""));
    if (im != null) {
      g.drawImage(im, 3, 3, 18, 18, null);
      x = 27;
    }
    final boolean sombre = camp.getRed() + camp.getGreen() + camp.getBlue() < 300;
    paragraphe(g, v(0, ""), x, 4, 4000, ENTETE - 4, police(Font.BOLD, 12), sombre ? Color.WHITE : Color.BLACK);
    paragraphe(g, v(1, ""), 6, ENTETE + 6, largeur - 12, hauteur - ENTETE - 8, police(Font.PLAIN, Math.max(6, Math.min(72, taillePolice()))), Color.BLACK);
  }

  private int taillePolice() {
    try {
      return Integer.parseInt(v(9, "14"));
    }
    catch (NumberFormatException e) {
      return 14;
    }
  }
}
