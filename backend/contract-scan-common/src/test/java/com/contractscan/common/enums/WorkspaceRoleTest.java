package com.contractscan.common.enums;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

@DisplayName("WorkspaceRole")
class WorkspaceRoleTest {

    @Nested
    @DisplayName("atLeast")
    class AtLeastTests {

        @Test
        @DisplayName("OWNER is at least ADMIN, MEMBER, VIEWER")
        void ownerIsHighest() {
            assertThat(WorkspaceRole.OWNER.atLeast(WorkspaceRole.ADMIN)).isTrue();
            assertThat(WorkspaceRole.OWNER.atLeast(WorkspaceRole.MEMBER)).isTrue();
            assertThat(WorkspaceRole.OWNER.atLeast(WorkspaceRole.VIEWER)).isTrue();
            assertThat(WorkspaceRole.OWNER.atLeast(WorkspaceRole.OWNER)).isTrue();
        }

        @Test
        @DisplayName("ADMIN can access ADMIN, MEMBER, VIEWER but not OWNER")
        void adminPermissions() {
            assertThat(WorkspaceRole.ADMIN.atLeast(WorkspaceRole.OWNER)).isFalse();
            assertThat(WorkspaceRole.ADMIN.atLeast(WorkspaceRole.ADMIN)).isTrue();
            assertThat(WorkspaceRole.ADMIN.atLeast(WorkspaceRole.MEMBER)).isTrue();
            assertThat(WorkspaceRole.ADMIN.atLeast(WorkspaceRole.VIEWER)).isTrue();
        }

        @Test
        @DisplayName("MEMBER can access MEMBER and VIEWER only")
        void memberPermissions() {
            assertThat(WorkspaceRole.MEMBER.atLeast(WorkspaceRole.OWNER)).isFalse();
            assertThat(WorkspaceRole.MEMBER.atLeast(WorkspaceRole.ADMIN)).isFalse();
            assertThat(WorkspaceRole.MEMBER.atLeast(WorkspaceRole.MEMBER)).isTrue();
            assertThat(WorkspaceRole.MEMBER.atLeast(WorkspaceRole.VIEWER)).isTrue();
        }

        @Test
        @DisplayName("VIEWER can only access VIEWER")
        void viewerPermissions() {
            assertThat(WorkspaceRole.VIEWER.atLeast(WorkspaceRole.OWNER)).isFalse();
            assertThat(WorkspaceRole.VIEWER.atLeast(WorkspaceRole.ADMIN)).isFalse();
            assertThat(WorkspaceRole.VIEWER.atLeast(WorkspaceRole.MEMBER)).isFalse();
            assertThat(WorkspaceRole.VIEWER.atLeast(WorkspaceRole.VIEWER)).isTrue();
        }
    }
}
