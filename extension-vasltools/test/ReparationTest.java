import VASL.build.module.vasltools.Reparation;

import java.util.Arrays;
import java.util.List;

/** Essais de la remise en état, hors de VASSAL (états relevés dans de vraies parties). */
public class ReparationTest {
  private static int n;

  private static void egal(Object attendu, Object eu) {
    n++;
    if (attendu == null ? eu != null : !attendu.equals(eu)) throw new AssertionError("attendu " + attendu + ", eu " + eu);
  }

  private static void place(String disposition, int tours, Reparation.Place p) {
    egal(disposition, p.disposition);
    egal(tours, p.tours);
  }

  public static void main(String[] a) {
    egal(Arrays.asList("immob;g;N;R;", "scenarioCardEdit;", "piece;;;;Scenario Info Card"),
      Reparation.types(Arrays.asList("immob;g;N;R;", "mark;", "piece;;;;Scenario Info Card"), null));
    egal(Arrays.asList("settingSync;lv", "noLvMarker;", "piece;;;;No LV"),
      Reparation.types(Arrays.asList("mark;", "mark;", "piece;;;;No LV"), "LV"));
    egal(Arrays.asList("settingSync;ec", "mark;Hindrance", "piece;;;EC"),
      Reparation.types(Arrays.asList("mark;", "mark;Hindrance", "piece;;;EC"), "EC"));
    egal(null, Reparation.types(Arrays.asList("settingSync;ec", "piece;;;EC"), "EC"));
    egal(null, Reparation.types(Arrays.asList("mark;", "piece;;;2-4-7"), null));

    // Places relevées dans VASL Tools 0.9961 (8 tours et demi-tour : 3 rangées).
    place("vertical", 8, Reparation.place(70, -4, new int[] {-70, 213}));
    place("horizontal", 8, Reparation.place(-259, 73, new int[] {21, 73}));
    place("comphorizontal", 0, Reparation.place(385, -72, null));
    place("compvertical", 8, Reparation.place(70, 66, null));

    final Reparation.Place p = Reparation.place(70, -4, new int[] {-70, 213});
    List<String> c = Reparation.champs(Reparation.etatCarte("ASL 1;Fighting Withdrawal;August 21", p, "finland", "russian"));
    egal(21, c.size());
    egal("August 21", c.get(2));
    egal("8", c.get(4));
    egal("finland", c.get(7));
    egal("russian", c.get(11));
    egal("-", c.get(9));
    egal("vertical", c.get(20));
    c = Reparation.champs(Reparation.etatCarte("A\\;B;Nom;1944;Lieu;5.5", p, "", ""));
    egal("A;B", c.get(0));
    egal("5.5", c.get(4));
    egal("germans", c.get(7));
    egal(null, Reparation.etatCarte("a;b;c;d;6;;;germans;;3;3;russian;;3;3;;;;Verdana;;vertical;-1", p, "", ""));
    egal("russian", Reparation.nationDeLaRoue("26"));
    egal("", Reparation.nationDeLaRoue("33"));
    egal("", Reparation.nationDeLaRoue("x"));
    System.out.println(n + " essais réussis");
  }
}
