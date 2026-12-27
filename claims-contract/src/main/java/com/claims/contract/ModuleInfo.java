package com.claims.contract;

import java.util.List;

/** An entry of the live module/topic catalog. */
public record ModuleInfo(String code, String name, String description, List<String> keywords) implements java.io.Serializable {
}
