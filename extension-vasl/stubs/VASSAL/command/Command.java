package VASSAL.command;
public abstract class Command { public void execute() { } public Command append(Command c) { return this; } public boolean isNull() { return false; } }
