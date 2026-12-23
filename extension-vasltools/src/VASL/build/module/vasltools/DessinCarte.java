package VASL.build.module.vasltools;

import java.awt.Color;
import java.awt.Dimension;
import java.awt.Font;
import java.awt.GradientPaint;
import java.awt.Graphics2D;
import java.awt.Polygon;
import java.awt.image.BufferedImage;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Carte de scénario de VASL Tools. Les cases sont à la place exacte où
 * l'extension les met (relevée sur la version 0.9961) : les compteurs qu'elle
 * y a posés tombent dedans. À trois joueurs, la place n'est qu'approchée.
 */
final class DessinCarte extends Dessin {
  private static final int CASE = 68, PAS = 70;
  private static final Color GRIS = new Color(0x33, 0x33, 0x33), LV = new Color(0xC0, 0xC0, 0xC0);
  private static final Color JETON = new Color(0x99, 0x99, 0x99), VC = new Color(0xFC, 0xF3, 0xCF);

  private final List<String> c;
  private final String disposition;
  private final boolean trois;
  private final int entiers;
  private final boolean demi;
  private final int nbCases;
  private final Dimension taille;

  DessinCarte(List<String> champs) {
    c = champs;
    trois = "3".equals(v(49, "2"));
    final String d = v(20, "horizontal");
    disposition = trois || !(d.equals("vertical") || d.equals("comphorizontal") || d.equals("compvertical")) ? "horizontal" : d;
    double t = 6;
    try {
      t = Double.parseDouble(v(4, "6").trim());
    }
    catch (NumberFormatException e) {
      // six tours, comme VASL Tools
    }
    if (!(t >= 0 && t <= 60)) t = 6;
    entiers = (int) Math.floor(t);
    demi = t - entiers >= 0.4999;
    int n = entiers + (demi ? 1 : 0) + 1;
    if (disposition.startsWith("comp")) n = Math.min(n, 9);
    nbCases = n;
    final int rangs = (n + 2) / 3;
    switch (disposition) {
    case "vertical":
      taille = new Dimension(208, 751 + PAS * rangs);
      break;
    case "compvertical":
      taille = new Dimension(208, 551 + PAS * rangs);
      break;
    case "comphorizontal":
      taille = new Dimension(838, 216);
      break;
    default:
      taille = new Dimension(795 + PAS * rangs, trois ? 290 : 216);
    }
  }

  private String v(int i, String d) {
    return i < c.size() && !c.get(i).isEmpty() ? c.get(i) : d;
  }

  @Override
  Dimension taille() {
    return taille;
  }

  @Override
  void dessiner(Graphics2D g) {
    lisser(g);
    final int[][] camps = {{7, 8, 9, 10, 16}, {11, 12, 13, 14, 17}, {50, 51, 52, 53, 54}};
    if (disposition.endsWith("vertical")) {
      titre(g, 0, 0, 206);
      barre(g, camps[0], 0, 208, 23);
      infos(g, camps[0], 0, 233, 40);
      barre(g, camps[1], 0, 275, 23);
      infos(g, camps[1], 0, 300, 40);
      conditions(g, 0, 342, 68);
      int y = 412;
      if (disposition.equals("vertical")) {
        piste(g, "STATUS", 0, y, 208, 28);
        y += 30;
      }
      jeton(g, "Phase Wheel", 0, y, 138, 139);
      jeton(g, "Compass", 140, y, CASE, CASE);
      if (disposition.equals("vertical")) {
        jeton(g, "LV", 140, y + 71, CASE, CASE);
        jetons(g, new String[] {"NQ", "Weather", "Gusts"}, 0, y + 141);
        jetons(g, new String[] {"ECs", "Wind Dir", "Wind"}, 0, y + 211);
        piste(g, "TURN TRACK", 0, y + 281, 208, 28);
        y += 311;
      }
      else {
        jeton(g, "Status", 140, y + 71, CASE, CASE);
        y += 141;
      }
      for (int i = 0; i < nbCases; i++) tour(g, i, camps, i % 3 * PAS, y + i / 3 * PAS, CASE);
      return;
    }
    titre(g, 0, 0, 216);
    barre(g, camps[0], 210, 0, 28);
    infos(g, camps[0], 210, 30, 42);
    barre(g, camps[1], 210, 74, 26);
    infos(g, camps[1], 210, 102, 42);
    conditions(g, 420, 0, 144);
    jeton(g, "Phase Wheel", 630, 0, 138, 144);
    if (disposition.equals("comphorizontal")) {
      jeton(g, "Compass", 770, 0, CASE, 72);
      jeton(g, "Status", 770, 74, CASE, 70);
      for (int i = 0; i < nbCases; i++) tour(g, i, camps, 210 + i * PAS, 146, 70);
      return;
    }
    jetons(g, new String[] {"Compass", "Wind Dir", "Wind", "Gusts", "ECs", "Weather", "LV", "NQ"}, 210, 146);
    piste(g, "", 770, 0, 25, 216);
    final String mot = "TURN TRACK";
    for (int i = 0; i < mot.length(); i++) {
      centrer(g, mot.substring(i, i + 1).trim(), 770, 14 + i * 19, 25, 19, Font.PLAIN, 13, Color.WHITE);
    }
    final int colonnes = (nbCases + 2) / 3;
    final int[] ys = {0, 74, 146}, hs = {72, 70, 70};
    for (int i = 0; i < nbCases; i++) {
      tour(g, i, camps, 797 + i % colonnes * PAS, ys[i / colonnes], hs[i / colonnes]);
    }
    if (trois) {
      barre(g, camps[2], 210, 218, 26);
      infos(g, camps[2], 210, 246, 42);
    }
  }

  private void titre(Graphics2D g, int x, int y, int h) {
    cadre(g, x, y, 208, h, Color.BLACK);
    int by = y + 8;
    centrer(g, v(0, ""), x, by, 208, 30, Font.BOLD, 26, new Color(0xFF, 0xAD, 0x2D));
    by += 34;
    final Font f = police(Font.BOLD, 20);
    for (String l : lignes(v(1, ""), g.getFontMetrics(f), 196)) {
      if (by > y + h - 50) break;
      centrer(g, l, x, by, 208, 24, Font.BOLD, 20, Color.WHITE);
      by += 26;
    }
    centrer(g, v(2, ""), x, by, 208, 16, Font.BOLD, 12, Color.WHITE);
    centrer(g, v(3, ""), x, by + 17, 208, 16, Font.BOLD, 12, Color.WHITE);
  }

  private void barre(Graphics2D g, int[] k, int x, int y, int h) {
    final String nom = v(k[1], "");
    piste(g, (nom.isEmpty() ? "" : nom + ": ") + Nations.de(v(k[0], ""))[1], x, y, 208, h);
  }

  private void infos(Graphics2D g, int[] k, int x, int y, int h) {
    final String code = v(k[0], "");
    final Color fond = couleur(Nations.de(code)[2], Color.WHITE);
    final Color texte = "ss".equals(code) ? Color.WHITE : Color.BLACK;
    for (int i = 0; i < 3; i++) cadre(g, x + i * PAS, y, CASE, h, fond);
    final BufferedImage im = logo(code);
    if (im != null) {
      final int cote = h - 6;
      g.drawImage(im, x + (CASE - cote) / 2, y + 3, cote, cote, null);
    }
    centrer(g, "ELR: " + v(k[2], "-"), x + PAS, y, CASE, h, Font.BOLD, 13, texte);
    centrer(g, "SAN: " + v(k[3], "-"), x + 2 * PAS, y, CASE, h, Font.BOLD, 13, texte);
  }

  private void conditions(Graphics2D g, int x, int y, int h) {
    cadre(g, x, y, 208, h, VC);
    paragraphe(g, "Victory Conditions: " + v(15, ""), x + 6, y + 5, 196, h - 9, police(Font.PLAIN, 12), Color.BLACK);
  }

  private void piste(Graphics2D g, String t, int x, int y, int l, int h) {
    cadre(g, x, y, l, h, GRIS);
    centrer(g, t, x, y, l, h, Font.PLAIN, 13, Color.WHITE);
  }

  private void jeton(Graphics2D g, String t, int x, int y, int l, int h) {
    cadre(g, x, y, l, h, Color.WHITE);
    centrer(g, t, x, y, l, h, Font.BOLD, 10, JETON);
  }

  private void jetons(Graphics2D g, String[] noms, int x, int y) {
    for (int i = 0; i < noms.length; i++) jeton(g, noms[i], x + i * PAS, y, CASE, 70);
  }

  private void tour(Graphics2D g, int i, int[][] camps, int x, int y, int h) {
    if (i == nbCases - 1) {
      cadre(g, x, y, CASE, h, Color.WHITE);
      centrer(g, "END", x, y, CASE, h, Font.BOLD, 22, Color.BLACK);
      return;
    }
    final boolean moitie = demi && i == entiers;
    final int n = moitie ? entiers : i + 1;
    final boolean nuit = tours(v(6, "")).contains(n);
    final Color fond = nuit ? Color.BLACK : tours(v(5, "")).contains(n) ? LV : Color.WHITE;
    cadre(g, x, y, CASE, h, fond);
    if (moitie) {
      g.setColor(new Color(0xFF, 0x44, 0x44));
      g.fillPolygon(new Polygon(new int[] {x + CASE - 2, x + CASE - 2, x + 2}, new int[] {y + 2, y + h - 2, y + h - 2}, 3));
    }
    else {
      for (int j = 0; j < (trois ? 3 : 2); j++) {
        if (tours(v(camps[j][4], "")).contains(i + 1)) renfort(g, v(camps[j][0], ""), j, x + 2, y + 2, CASE - 4, h - 4);
      }
    }
    centrer(g, String.valueOf(i + 1), x, y, CASE, h, Font.BOLD, 24, nuit ? Color.WHITE : Color.BLACK);
  }

  /** Coin aux couleurs du camp : premier joueur en haut à gauche, deuxième en bas à droite. */
  private void renfort(Graphics2D g, String code, int rang, int x, int y, int l, int h) {
    final Color k = couleur(Nations.de(code)[2], Color.GRAY);
    final int cx = rang == 0 ? x : x + l, cy = rang == 1 ? y + h : y;
    final int sx = rang == 0 ? 1 : -1, sy = rang == 1 ? -1 : 1;
    g.setPaint(new GradientPaint(cx, cy, k, cx + sx * 24, cy + sy * 24, new Color(k.getRed(), k.getGreen(), k.getBlue(), 0)));
    g.fillPolygon(new Polygon(new int[] {cx, cx + sx * 46, cx}, new int[] {cy, cy, cy + sy * 46}, 3));
    final BufferedImage im = logo(code);
    if (im != null) g.drawImage(im, rang == 0 ? x + 2 : x + l - 18, rang == 1 ? y + h - 18 : y + 2, 16, 16, null);
  }

  /** « 2,4,7 » ou « 2-5, 8 ». */
  static Set<Integer> tours(String s) {
    final Set<Integer> out = new HashSet<>();
    for (String p : s.split(",")) {
      final String[] b = p.trim().split("\\s*-\\s*");
      try {
        final int a = Integer.parseInt(b[0]), z = b.length > 1 ? Integer.parseInt(b[1]) : a;
        for (int n = a; n <= z && n < a + 100; n++) out.add(n);
      }
      catch (NumberFormatException e) {
        // texte libre : ignoré
      }
    }
    return out;
  }
}
