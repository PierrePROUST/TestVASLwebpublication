package VASL.LOS.Map;
public class Terrain { public enum LOSCategories { HEXSIDE, BUILDING, MARKETPLACE, FACTORY, OPEN, ENTRENCHMENT, BRIDGE, TUNNEL, DEPRESSION, ROAD, WOODS, STREAM, WATER, OTHER }
  public String getName() { return null; } public boolean isBuilding() { return false; } public boolean isRoad() { return false; } public boolean isRooftop() { return false; }
  public LOSCategories getLOSCategory() { return null; } }
