package VASL.build.module.vasltools;

/** Nations de VASL Tools : code, nom, couleur, marqueur de tour de VASL (images/MC). */
final class Nations {
  static final String[][] TABLE = {
    {"alminor", "Allied Minor Generic", "#82E3BD", ""},
    {"americans", "Americans", "#CDF000", "amTmkr"},
    {"americans82nd", "82nd Airborne", "#CDF000", "amTmkr"},
    {"anzac", "ANZAC", "#E5CEA0", "brTmrkr"},
    {"australians", "Australians", "#E5CEA0", "brTmrkr"},
    {"axminor", "Axis Minor Generic", "#1DE256", ""},
    {"belgium", "Belgians", "#82E3BD", "beTmkr"},
    {"british", "British", "#E5CEA0", "brTmrkr"},
    {"bulgaria", "Bulgarians", "#1DE256", "buTmrkr"},
    {"canadians", "Canadians", "#E5CEA0", "brTmrkr"},
    {"commchina", "Chinese Communist", "#D68D1A", "chTmrkr"},
    {"chinagmd", "Chinese GMD", "#D68D1A", "chTmrkr"},
    {"commonwealth", "Commonwealth", "#E5CEA0", "brTmrkr"},
    {"croatia", "Croatians", "#1DE256", "crTmrkr"},
    {"denmark", "Denmark", "#82E3BD", "daTmkr"},
    {"eritrean", "Eritreans", "#A6ADB2", "itTmrkr"},
    {"ethiopians", "Ethiopians", "#82E3BD", "ethTmkr"},
    {"philippines", "Filipinos", "#CDF000", "amTmkr"},
    {"finland", "Finns", "#CED3D3", "fiTmrkr"},
    {"free-french", "Free French", "#41A5FF", "ffTmrkr"},
    {"french", "French", "#41A5FF", "frTmrkr"},
    {"french-vichy", "French Vichy", "#41A5FF", "vfTmrkr"},
    {"ss", "German SS", "#333333", "ssTmkr"},
    {"germans", "Germans", "#91CDF5", "geTmkr"},
    {"greece", "Greek", "#82E3BD", "grTmkr"},
    {"hungary", "Hungarians", "#1DE256", "huTmrkr"},
    {"india", "India", "#E5CEA0", "brTmrkr"},
    {"italian", "Italians", "#A6ADB2", "itTmrkr"},
    {"japanese", "Japanese", "#FFDB00", "jaTmrkr"},
    {"netherlands", "Netherlands", "#82E3BD", "duTmkr"},
    {"newzealand", "New Zealanders", "#E5CEA0", "brTmrkr"},
    {"nk", "North Korea", "#8CCDF5", ""},
    {"norway", "Norwegians", "#82E3BD", "noTmkr"},
    {"partisans", "Partisans Generic", "#D68D1A", "ruTmrkr"},
    {"poland", "Polish", "#82E3BD", "poTmkr"},
    {"romania", "Romanians", "#1DE256", "roTmrkr"},
    {"russian", "Russians", "#D68D1A", "ruTmrkr"},
    {"slovakia", "Slovakians", "#1DE256", "slTmrkr"},
    {"slovenia", "Slovenians", "#1DE256", ""},
    {"southafrica", "South Africans", "#E5CEA0", "brTmrkr"},
    {"sk", "South Korea", "#E5CEA0", ""},
    {"spanishnat", "Spanish Nationalists", "#1DE256", ""},
    {"spanishrep", "Spanish Republicans", "#D68D1A", ""},
    {"swedes", "Swedes", "#8EA7DA", "svTmrkr"},
    {"thailand", "Thailand", "#1DE256", "th1Tmrkr"},
    {"usmc", "US Marine Corp", "#CDF000", "amMarTmkr"},
    {"un", "United Nations", "#CDF000", "amTmkr"},
    {"yugoslavia", "Yugoslavians", "#82E3BD", "yuTmkr"}
  };

  /**
   * Nation d'un niveau de la roue des phases (TurnMarkerLayerLevel1 et 2, à
   * partir de 0). Plusieurs nations partagent un niveau (British, ANZAC,
   * Canadians…) : la plus courante est prise.
   */
  private static final String[] ROUE = {
    "americans", "usmc", "belgium", "british", "bulgaria", "chinagmd", "croatia", "denmark", "netherlands",
    "finland", "french", "free-french", "french-vichy", "germans", null, null, "greece", "hungary", null,
    "italian", "japanese", null, "norway", "poland", "romania", "russian", "slovakia", "ss", "swedes", null,
    "yugoslavia", "partisans", "spanishrep", "spanishnat", null, "thailand", "ethiopians"
  };

  private Nations() {}

  static String[] de(String code) {
    for (String[] n : TABLE) if (n[0].equals(code)) return n;
    return TABLE[0];
  }

  /**
   * Code de la nation d'un camp, d'après la propriété globale de la roue
   * (niveau 1 = première image). Vide si elle n'en dit rien : les deux
   * « Spy » (33, 34) sont les valeurs d'une partie neuve.
   */
  static String deLaRoue(String niveau) {
    try {
      final int i = Integer.parseInt(niveau.trim()) - 1;
      if (i == 32 || i == 33) return "";
      return i >= 0 && i < ROUE.length && ROUE[i] != null ? ROUE[i] : "";
    }
    catch (RuntimeException e) {
      return "";
    }
  }
}
