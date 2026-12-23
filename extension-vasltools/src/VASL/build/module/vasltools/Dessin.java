package VASL.build.module.vasltools;

import VASSAL.build.GameModule;

import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.Font;
import java.awt.FontMetrics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.Shape;
import java.awt.image.BufferedImage;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Dessin d'une pièce de VASL Tools, coin en haut à gauche à l'origine, au zoom 1. */
abstract class Dessin {
  private static final Map<String, BufferedImage> LOGOS = new HashMap<>();
  static final Color CADRE = new Color(0x66, 0x66, 0x66);

  abstract Dimension taille();

  abstract void dessiner(Graphics2D g);

  static void lisser(Graphics2D g) {
    g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
    g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
    g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
  }

  static Color couleur(String s, Color defaut) {
    try {
      return Color.decode(s);
    }
    catch (NumberFormatException e) {
      return defaut;
    }
  }

  static void cadre(Graphics2D g, int x, int y, int l, int h, Color fond) {
    g.setColor(fond);
    g.fillRoundRect(x, y, l, h, 7, 7);
    g.setColor(CADRE);
    g.setStroke(new BasicStroke(2f));
    g.drawRoundRect(x + 1, y + 1, l - 2, h - 2, 7, 7);
  }

  static Font police(int style, float taille) {
    return new Font("Verdana", style, 12).deriveFont(taille);
  }

  /** Texte centré, réduit s'il dépasse. */
  static void centrer(Graphics2D g, String t, int x, int y, int l, int h, int style, float taille, Color c) {
    if (t.isEmpty()) return;
    Font f = police(style, taille);
    FontMetrics m = g.getFontMetrics(f);
    if (m.stringWidth(t) > l - 6) {
      f = f.deriveFont(Math.max(6f, taille * (l - 6) / m.stringWidth(t)));
      m = g.getFontMetrics(f);
    }
    g.setFont(f);
    g.setColor(c);
    g.drawString(t, x + (l - m.stringWidth(t)) / 2, y + (h + m.getAscent() - m.getDescent()) / 2);
  }

  /** Lignes d'un texte coupé aux mots. */
  static List<String> lignes(String t, FontMetrics m, int l) {
    final List<String> out = new ArrayList<>();
    for (String par : t.split("\r?\n", -1)) {
      StringBuilder s = new StringBuilder();
      for (String mot : par.split(" +")) {
        if (s.length() > 0 && m.stringWidth(s + " " + mot) > l) {
          out.add(s.toString());
          s = new StringBuilder();
        }
        if (s.length() > 0) s.append(' ');
        s.append(mot);
      }
      out.add(s.toString());
    }
    return out;
  }

  static void paragraphe(Graphics2D g, String t, int x, int y, int l, int h, Font f, Color c) {
    final Shape clip = g.getClip();
    g.clipRect(x, y, l, h);
    g.setFont(f);
    g.setColor(c);
    final FontMetrics m = g.getFontMetrics();
    int by = y + m.getAscent();
    for (String s : lignes(t, m, l)) {
      if (by - m.getAscent() > y + h) break;
      g.drawString(s, x, by);
      by += m.getHeight();
    }
    g.setClip(clip);
  }

  /** Marqueur de tour de la nation, pris dans le module ; null s'il manque. */
  static BufferedImage logo(String code) {
    final String nom = Nations.de(code)[3];
    if (nom.isEmpty()) return null;
    if (LOGOS.containsKey(nom)) return LOGOS.get(nom);
    BufferedImage im = null;
    try (InputStream in = GameModule.getGameModule().getDataArchive().getInputStream("images/MC/" + nom + ".png")) {
      im = javax.imageio.ImageIO.read(in);
    }
    catch (java.io.IOException | RuntimeException e) {
      // Sans marqueur, la couleur de la nation suffit.
    }
    LOGOS.put(nom, im);
    return im;
  }
}
