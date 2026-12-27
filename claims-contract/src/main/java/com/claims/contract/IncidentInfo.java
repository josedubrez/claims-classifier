package com.claims.contract;

/** An active incident affecting a module. */
public record IncidentInfo(String id, String moduleCode, String title, Severity severity)
        implements java.io.Serializable {
}
