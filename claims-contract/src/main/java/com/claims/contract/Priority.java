package com.claims.contract;

/** Claim priority, P0 being the most urgent. */
public enum Priority {
    P0, P1, P2, P3;

    /** Returns the more urgent of the two priorities. */
    public static Priority mostUrgent(Priority a, Priority b) {
        return a.ordinal() <= b.ordinal() ? a : b;
    }

    /** One step more urgent, bounded at P0. */
    public Priority escalate() {
        return this == P0 ? P0 : values()[ordinal() - 1];
    }
}
