package VASL.build.module.vasltools;

import java.awt.Color;
import java.awt.Dimension;
import java.awt.Font;
import java.awt.Graphics2D;

/** Jeton blanc à un mot (« No LV » de VASL Tools). */
final class DessinJeton extends Dessin {
  private final String texte;

  DessinJeton(String texte) {
    this.texte = texte;
  }

  @Override
  Dimension taille() {
    return new Dimension(60, 60);
  }

  @Override
  void dessiner(Graphics2D g) {
    lisser(g);
    cadre(g, 0, 0, 60, 60, Color.WHITE);
    centrer(g, texte, 0, 0, 60, 60, Font.BOLD, 14, Color.BLACK);
  }
}
