package com.contractscan.common.enums;

/** Lower ordinal = higher privilege. owner(0) > admin(1) > member(2) > viewer(3). */
public enum WorkspaceRole {
    OWNER,
    ADMIN,
    MEMBER,
    VIEWER;

    public boolean atLeast(WorkspaceRole required) {
        return this.ordinal() <= required.ordinal();
    }
}
